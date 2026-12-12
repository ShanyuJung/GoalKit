const {readFileSync} = require('node:fs');
const {test, before, beforeEach, after} = require('node:test');
const {deepStrictEqual} = require('node:assert/strict');
const {initializeTestEnvironment, assertSucceeds, assertFails} = require('@firebase/rules-unit-testing');
const {doc, collection, setDoc, getDoc, getDocs, updateDoc, deleteDoc, query, where, orderBy, limit, startAfter, arrayUnion, arrayRemove, serverTimestamp, runTransaction} = require('firebase/firestore');
let env;
before(async () => {
  env = await initializeTestEnvironment({projectId:'demo-goalkit-security', firestore:{host:'127.0.0.1', port:8088, rules:readFileSync('../../firestore.rules','utf8')}});
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db,'workspaces/a'),{id:'a',owner:'owner',members:['owner','member'],projects:[{id:'pa',title:'Project'}],title:'A'});
    await setDoc(doc(db,'workspaces/b'),{id:'b',owner:'outsider',members:['outsider'],projects:[],title:'B'});
    await setDoc(doc(db,'projects/pa'),{id:'pa',workspaceID:'a',title:'Project',lists:[]});
    await setDoc(doc(db,'users/owner'),{uid:'owner',email:'private@example.test',displayName:'Owner'});
    await setDoc(doc(db,'chatRooms/a/messages/old'),{id:'old',userID:'owner',message:'History',time:new Date()});
  });
});
after(async () => {if(env) await env.cleanup();});
const dbFor = uid => env.authenticatedContext(uid, {email: `${uid}@example.test`}).firestore();
test('unauthenticated users cannot read or write project data', async () => {
  const db=env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db,'workspaces/a')));
  await assertFails(updateDoc(doc(db,'projects/pa'),{lists:[]}));
});
test('both original dashboard queries work; unfiltered workspace scans fail', async () => {
  const db=dbFor('owner');
  await assertSucceeds(getDocs(query(collection(db,'workspaces'),where('owner','==','owner'))));
  await assertSucceeds(getDocs(query(collection(db,'workspaces'),where('members','array-contains-any',['owner']))));
  await assertFails(getDocs(collection(db,'workspaces')));
});
test('members can read project; outsiders cannot read or mutate it', async () => {
  await assertSucceeds(getDoc(doc(dbFor('member'),'projects/pa')));
  await assertFails(getDoc(doc(dbFor('outsider'),'projects/pa')));
  await assertFails(updateDoc(doc(dbFor('outsider'),'projects/pa'),{lists:[]}));
});
test('member card editing and both drag start/end payloads succeed', async () => {
  const member=dbFor('member');
  const ref=doc(member,'projects/pa');
  await assertSucceeds(updateDoc(ref,{lists:[{id:'l1',title:'List',cards:[{id:'c1',title:'Card',description:'Edited'}]}]}));
  await assertSucceeds(updateDoc(ref,{tags:[{id:'tag',title:'Tag',colorCode:'#fff'}]}));
  const reorderedLists = [
    {id:'l1',title:'List',cards:[]},
    {id:'l2',title:'Done',cards:[{id:'c1',title:'Card',description:'Edited'}]},
  ];
  const drops = [
    ['draggingCards',{cardID:'c1',displayName:'Member'},reorderedLists],
    ['draggingLists',{listID:'l1',displayName:'Member'},[...reorderedLists].reverse()],
  ];
  for(const [key,marker,lists] of drops) {
    await assertSucceeds(updateDoc(ref,{[key]:arrayUnion(marker)}));
    await assertSucceeds(runTransaction(member,async transaction => {
      await transaction.get(ref);
      transaction.update(ref,{lists,[key]:arrayRemove(marker)});
    }));
    const result = await assertSucceeds(getDoc(doc(dbFor('member'),'projects/pa')));
    deepStrictEqual(result.data().lists,lists);
    deepStrictEqual(result.data()[key],[]);
  }
});
test('owner and member can save different card edits in concurrent transactions', async () => {
  const owner = dbFor('owner');
  const member = dbFor('member');
  await updateDoc(doc(owner,'projects/pa'), {lists:[
    {id:'list',title:'List',cards:[{id:'a',title:'A'},{id:'b',title:'B'}]},
  ]});

  const editTitle = (db, id, title) => runTransaction(db, async transaction => {
    const ref = doc(db,'projects/pa');
    const {lists} = (await transaction.get(ref)).data();
    transaction.update(ref, {lists:lists.map(list => ({
      ...list,
      cards:list.cards.map(card => card.id === id ? {...card,title} : card),
    }))});
  });

  await assertSucceeds(Promise.all([editTitle(owner,'a','A edited'),editTitle(member,'b','B edited')]));
  const result = await getDoc(doc(dbFor('member'),'projects/pa'));
  deepStrictEqual(result.data().lists[0].cards,[{id:'a',title:'A edited'},{id:'b',title:'B edited'}]);
});
test('member cannot move project to another workspace, spoof id or delete it', async () => {
  const ref=doc(dbFor('member'),'projects/pa');
  await assertFails(updateDoc(ref,{workspaceID:'b'}));
  await assertFails(updateDoc(ref,{id:'other'}));
  await assertFails(updateDoc(ref,{unexpected:true}));
  await assertFails(deleteDoc(ref));
});
test('only owner manages members and cannot remove owner or transfer ownership', async () => {
  await assertFails(updateDoc(doc(dbFor('member'),'workspaces/a'),{members:arrayUnion('outsider')}));
  const ref=doc(dbFor('owner'),'workspaces/a');
  await assertSucceeds(updateDoc(ref,{members:arrayUnion('new-member')}));
  await assertFails(updateDoc(ref,{owner:'member'}));
  await assertFails(updateDoc(ref,{members:['member']}));
});
test('owner can grant and revoke workspace, project and chat access', async () => {
  const workspace = doc(dbFor('owner'),'workspaces/a');
  const newMemberDb = dbFor('new-member');
  const newMemberWorkspace = doc(newMemberDb,'workspaces/a');
  const project = doc(newMemberDb,'projects/pa');
  const chat = query(collection(newMemberDb,'chatRooms/a/messages'),orderBy('time','desc'),limit(50));
  await assertFails(getDoc(newMemberWorkspace));
  await assertSucceeds(updateDoc(workspace,{members:arrayUnion('new-member')}));
  await assertSucceeds(getDoc(newMemberWorkspace));
  await assertSucceeds(getDoc(project));
  await assertSucceeds(getDocs(chat));
  await assertSucceeds(updateDoc(workspace,{members:arrayRemove('new-member')}));
  await assertFails(getDoc(newMemberWorkspace));
  await assertFails(getDoc(project));
  await assertFails(updateDoc(project,{lists:[]}));
  await assertFails(getDocs(chat));
});
test('workspace and chat room creation match original client sequence', async () => {
  const db=dbFor('member');
  await assertSucceeds(setDoc(doc(db,'workspaces/new'),{id:'new',owner:'member',members:['member'],title:'New',projects:[]}));
  await assertSucceeds(setDoc(doc(db,'chatRooms/new'),{message:'create room succeed.'}));
  await assertFails(setDoc(doc(db,'workspaces/spoof'),{id:'spoof',owner:'owner',members:['member'],title:'Bad',projects:[]}));
});
test('only workspace owner creates projects and updates workspace project list', async () => {
  const payload={id:'newp',workspaceID:'a',title:'New',lists:[]};
  await assertFails(setDoc(doc(dbFor('member'),'projects/newp'),payload));
  await assertSucceeds(setDoc(doc(dbFor('owner'),'projects/newp'),payload));
  await assertSucceeds(updateDoc(doc(dbFor('owner'),'workspaces/a'),{projects:arrayUnion({id:'newp',title:'New'})}));
});
test('bounded chat query and authentic message creation succeed', async () => {
  const db=dbFor('member');
  await assertSucceeds(getDocs(query(collection(db,'chatRooms/a/messages'),orderBy('time','desc'),limit(50))));
  await assertSucceeds(setDoc(doc(db,'chatRooms/a/messages/new'),{id:'new',userID:'member',time:serverTimestamp(),message:'Hello'}));
  await assertFails(getDocs(collection(dbFor('outsider'),'chatRooms/a/messages')));
});
test('forged author, client time, oversized message and edits are denied', async () => {
  const db=dbFor('member');
  const ref=doc(db,'chatRooms/a/messages/new');
  const payload={id:'new',userID:'member',time:serverTimestamp(),message:'Hello'};
  await assertFails(setDoc(ref,{...payload,userID:'owner'}));
  await assertFails(setDoc(ref,{...payload,time:new Date(0)}));
  await assertFails(setDoc(ref,{...payload,message:'x'.repeat(5001)}));
  await assertFails(updateDoc(doc(db,'chatRooms/a/messages/old'),{message:'forged'}));
});
test('private user documents and arbitrary collections remain closed', async () => {
  const db=dbFor('member');
  await assertFails(getDocs(query(collection(db,'users'),where('uid','in',['owner','member']))));
  await assertFails(getDoc(doc(db,'users/owner')));
  await assertFails(setDoc(doc(db,'unrelated/secret'),{value:true}));
});


test('private profile belongs to its owner and preserves legacy fields', async () => {
  const db=dbFor('owner');
  await assertSucceeds(getDoc(doc(db,'users/owner')));
  await assertSucceeds(updateDoc(doc(db,'users/owner'),{uid:'owner',email:'owner@example.test',displayName:'Updated'}));
  await assertFails(updateDoc(doc(db,'users/owner'),{email:'stolen@example.test'}));
  await assertFails(updateDoc(doc(db,'users/owner'),{role:'admin'}));
  await assertFails(setDoc(doc(db,'users/member'),{uid:'member',email:'owner@example.test',displayName:'Spoof'}));
  await assertFails(deleteDoc(doc(db,'users/owner')));
  const fresh=dbFor('fresh');
  await assertSucceeds(setDoc(doc(fresh,'users/fresh'),{uid:'fresh',email:'fresh@example.test',displayName:'Fresh'}));
  await assertFails(getDocs(collection(fresh,'users')));
});

test('name cards allow individual signed-in reads but deny scans and private fields', async () => {
  const db=dbFor('owner');
  const ref=doc(db,'memberProfiles/owner');
  await assertSucceeds(setDoc(ref,{uid:'owner',displayName:'Owner'}));
  await assertSucceeds(getDoc(doc(dbFor('outsider'),'memberProfiles/owner')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'memberProfiles/owner')));
  await assertFails(getDocs(collection(db,'memberProfiles')));
  await assertFails(setDoc(ref,{uid:'owner',displayName:'Owner',email:'secret@example.test'}));
  await assertFails(updateDoc(ref,{uid:'member'}));
  await assertFails(updateDoc(ref,{displayName:''}));
  await assertFails(updateDoc(ref,{displayName:'x'.repeat(81)}));
  await assertFails(updateDoc(doc(dbFor('member'),'memberProfiles/owner'),{displayName:'Forged'}));
});

test('chat rejects unbounded reads; cursor pagination preserves older messages', async () => {
  const db=dbFor('member');
  const messages=collection(db,'chatRooms/a/messages');
  await assertFails(getDocs(query(messages,orderBy('time','desc'))));
  await assertFails(getDocs(query(messages,orderBy('time','desc'),limit(51))));
  const first=await assertSucceeds(getDocs(query(messages,orderBy('time','desc'),limit(50))));
  await assertSucceeds(getDocs(query(messages,orderBy('time','desc'),startAfter(first.docs[0]),limit(50))));
  await assertFails(getDocs(query(collection(dbFor('outsider'),'chatRooms/a/messages'),limit(50))));
});
