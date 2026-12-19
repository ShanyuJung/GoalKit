const {readFileSync} = require('node:fs');
const {test, before, beforeEach, after} = require('node:test');
const {deepStrictEqual} = require('node:assert/strict');
const {initializeTestEnvironment, assertSucceeds, assertFails: assertPermissionDenied} = require('@firebase/rules-unit-testing');
const {doc, collection, setDoc, getDoc, getDocs, updateDoc, deleteDoc, query, or, where, orderBy, limit, startAfter, arrayUnion, arrayRemove, serverTimestamp, runTransaction, writeBatch} = require('firebase/firestore');
let env;
let expectedDenials = 0;

async function assertFails(operation) {
  const warn = console.warn;
  const denialLogs = [];
  console.warn = (...args) => {
    const message = args.join(' ');
    if (message.includes('@firebase/firestore: Firestore (') &&
        message.includes("GrpcConnection RPC 'Write' stream") &&
        message.includes('Code: 7 Message: 7 PERMISSION_DENIED')) {
      denialLogs.push(args);
    } else {
      warn(...args);
    }
  };
  try {
    const denial = await assertPermissionDenied(operation);
    expectedDenials++;
    return denial;
  } catch (error) {
    denialLogs.forEach(args => warn(...args));
    throw error;
  } finally {
    console.warn = warn;
  }
}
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
after(async () => {
  if (env) await env.cleanup();
  console.info(`Confirmed ${expectedDenials} expected Firestore permission denials.`);
});
const dbFor = uid => env.authenticatedContext(uid, {email: `${uid}@example.test`}).firestore();

test('card documents validate main fields, date ranges and every encoded list entry', async () => {
  const owner = dbFor('owner');
  const member = dbFor('member');
  const board = doc(owner, 'projects/validated');
  await assertSucceeds(setDoc(board, {id:'validated', workspaceID:'a', title:'Board', lists:[], boardLists:[], cardIds:[]}));
  const card = doc(member, 'projects/validated/cards/card');
  const add = writeBatch(member);
  add.update(doc(member, 'projects/validated'), {boardLists:['todo:To do'], cardIds:['card']});
  add.set(card, {
    id:'card', listId:'todo', position:0, title:'Task', description:'Work', complete:false,
    time:{start:1000, deadline:2000}, owner:['member','owner'], tagsIDs:['first','second'],
    todo:['step1:0:設計%7C測試','step2:1:Review'],
  });
  await assertSucceeds(add.commit());

  for (const patch of [
    {title:' '}, {title:'a'.repeat(51)}, {description:'a'.repeat(501)}, {complete:'yes'},
    {time:{start:2,deadline:1}}, {time:{start:0,deadline:1,extra:true}}, {time:{start:0.5,deadline:1}},
    {owner:['member',4]}, {tagsIDs:['first','second|third']}, {todo:['step1:0:OK','step2:2:Wrong']},
    {todo:['step1:0:OK','step2:1:  ']}, {todo:['step1:0:OK',{title:'wrong'}]},
    {position:-1}, {listId:'outside/board'}, {extra:true},
  ]) await assertFails(updateDoc(card, patch));

  await assertFails(updateDoc(doc(member, 'projects/validated'), {lists:[{id:'todo',title:'Shadow',cards:[]}]}));
  await assertFails(updateDoc(doc(member, 'projects/validated'), {cardIds:['card','card']}));
  await assertFails(getDoc(doc(dbFor('outsider'), 'projects/validated/cards/card')));
  await assertSucceeds(updateDoc(card, {title:'Revised'}));
  await assertFails(deleteDoc(card));
  const remove = writeBatch(member);
  remove.update(doc(member, 'projects/validated'), {cardIds:[]});
  remove.delete(card);
  await assertSucceeds(remove.commit());
});

test('priority is optional, limited to four values and editable only by workspace members', async () => {
  const owner = dbFor('owner');
  const board = doc(owner, 'projects/priority');
  await setDoc(board, {id:'priority', workspaceID:'a', title:'Board', lists:[], boardLists:[], cardIds:[]});
  const path = 'projects/priority/cards/task';
  const add = writeBatch(owner);
  add.update(board, {boardLists:['todo:To do'], cardIds:['task']});
  add.set(doc(owner, path), {id:'task', listId:'todo', position:0, title:'Task'});
  await assertSucceeds(add.commit());
  const card = doc(dbFor('member'), path);
  for (const priority of ['low', 'medium', 'high', 'none']) {
    await assertSucceeds(updateDoc(card, {priority}));
  }
  for (const priority of ['urgent', '', 3, null, ['low']]) {
    await assertFails(updateDoc(card, {priority}));
  }
  await assertFails(updateDoc(doc(dbFor('outsider'), path), {priority:'high'}));
  await updateDoc(doc(owner, 'workspaces/a'), {members:['owner']});
  await assertFails(updateDoc(card, {priority:'low'}));
});

test('only the owner can atomically upgrade an existing board and failed validation preserves its cards', async () => {
  const owner = dbFor('owner');
  const board = doc(owner, 'projects/pa');
  const original = [{id:'todo',title:'To do',cards:[{id:'card',title:'Original'}]}];
  await assertSucceeds(updateDoc(board, {lists:original}));
  const upgrade = {lists:[], boardLists:['todo:To do'], cardIds:['card']};
  await assertFails(updateDoc(doc(dbFor('member'), 'projects/pa'), upgrade));

  const bad = writeBatch(owner);
  bad.update(board, upgrade);
  bad.set(doc(owner, 'projects/pa/cards/card'), {id:'card', title:'', listId:'todo', position:0});
  await assertFails(bad.commit());
  deepStrictEqual((await getDoc(board)).data().lists, original);

  const ok = writeBatch(owner);
  ok.update(board, upgrade);
  ok.set(doc(owner, 'projects/pa/cards/card'), {id:'card', title:'Original', listId:'todo', position:0});
  await assertSucceeds(ok.commit());
  await assertSucceeds(getDoc(doc(dbFor('member'), 'projects/pa/cards/card')));
  await assertFails(updateDoc(board, {lists:original}));
});

test('an owner can upgrade a board at the supported card limit in one batch', async () => {
  const owner = dbFor('owner');
  const board = doc(owner, 'projects/pa');
  const cards = Array.from({length:400}, (_, position) => ({id:`card-${position}`,title:'Card'}));
  await assertSucceeds(updateDoc(board, {lists:[{id:'todo',title:'To do',cards}]}));
  const upgrade = writeBatch(owner);
  upgrade.update(board, {lists:[], boardLists:['todo:To do'], cardIds:cards.map(card => card.id)});
  cards.forEach((card, position) => {
    upgrade.set(doc(board, 'cards', card.id), {...card,listId:'todo',position});
  });
  await assertSucceeds(upgrade.commit());
  deepStrictEqual((await getDoc(doc(board, 'cards', 'card-399'))).data().position, 399);
});
test('unauthenticated users cannot read or write project data', async () => {
  const db=env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db,'workspaces/a')));
  await assertFails(updateDoc(doc(db,'projects/pa'),{lists:[]}));
});
test('personal task query reads matching assignments and stops working after removal', async () => {
  const owner = dbFor('owner');
  const board = doc(owner, 'projects/assigned');
  await setDoc(board, {id:'assigned', workspaceID:'a', title:'Board', lists:[], boardLists:[], cardIds:[]});
  const batch = writeBatch(owner);
  batch.update(board, {boardLists:['work:Work'], cardIds:['mine','other']});
  batch.set(doc(board, 'cards/mine'), {id:'mine', listId:'work', title:'Mine', position:0, owner:['owner','member']});
  batch.set(doc(board, 'cards/other'), {id:'other', listId:'work', title:'Other', position:1, owner:['owner']});
  await batch.commit();
  const mine = query(collection(dbFor('member'), 'projects/assigned/cards'), where('owner','array-contains','member'));
  const result = await assertSucceeds(getDocs(mine));
  deepStrictEqual(result.docs.map(item => item.id), ['mine']);
  await updateDoc(doc(owner,'workspaces/a'), {members:['owner']});
  await assertFails(getDocs(mine));
});
test('Dashboard only returns owned or shared workspaces and excludes revoked membership', async () => {
  const rooms = async uid => {
    const snapshot = await assertSucceeds(getDocs(query(collection(dbFor(uid),'workspaces'),
      or(where('owner','==',uid), where('members','array-contains',uid)))));
    return snapshot.docs.map(item => item.id);
  };
  deepStrictEqual(await rooms('owner'), ['a']);
  deepStrictEqual(await rooms('member'), ['a']);
  deepStrictEqual(await rooms('outsider'), ['b']);
  await updateDoc(doc(dbFor('owner'),'workspaces/a'), {members: ['owner']});
  deepStrictEqual(await rooms('member'), []);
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
