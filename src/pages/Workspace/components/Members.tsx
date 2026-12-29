import { useRef, useState, type FormEvent } from "react";
import styled from "styled-components";
import { arrayRemove, arrayUnion, doc, updateDoc } from "firebase/firestore";
import { db } from "../../../firebase";
import { ActionButton, PrimaryButton, TextField } from "../../../components/Controls";
import { Avatar, Feedback, MemberPanel } from "../../../components/MemberStyles";
import { CardIcon } from "../../../components/CardIcon";
import { getMemberProfile } from "../../../utils/memberProfiles";
import { firestoreErrorMessage } from "../../../utils/firestoreErrorMessage";
import { showAlert } from "../../../utils/showAlert";
import type { MemberInterface } from "../../../types";

const Layout = styled.main`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  padding: 0 clamp(16px, 4vw, 60px) 36px;
  max-width: 990px;
  h2 { display: flex; align-items: center; gap: 10px; }
  h2 span { font: bold 14px var(--mono); padding: 4px 8px; border-radius: var(--control-radius); background: var(--panel); }
  section { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
  form { display: flex; gap: 10px; }
  form input { flex: 1; min-height: 42px; font-size: 16px; }
  form button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; }
  ul { padding: 0; list-style: none; margin: 0; }
  li + li { border-top: 1px solid var(--line); }
  @media (max-width: 600px) { form { flex-direction: column; } }
`;

const Person = styled.li`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 15px 0;
  h3 { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 16px; margin: 0 0 5px; }
  small { color: var(--accent); background: var(--tint); padding: 3px 8px; border-radius: var(--control-radius); font-size: 12px; }
  code { font: 13px/1.5 var(--mono); color: var(--muted); user-select: all; }
  button { color: var(--error); }
  button:enabled:hover { border-color: var(--error); background: var(--surface); }
  @media (max-width: 520px) {
    grid-template-columns: auto minmax(0, 1fr);
    button { grid-column: 2; justify-self: start; }
  }
`;

interface Props {
  ownerID: string;
  workspaceID: string;
  userID: string;
  members?: MemberInterface[];
  error?: string;
  retry(): void;
}

export default function Members({ ownerID, workspaceID, userID, members, error, retry }: Props) {
  const owner = ownerID === userID;
  const inputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const ordered = members?.slice().sort((a, b) => Number(b.uid === ownerID) - Number(a.uid === ownerID));

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!owner || busy || !members || !inputRef.current) return;
    const id = inputRef.current.value.trim();
    setNotice("");
    setProblem("");
    setBusy("add");
    try {
      if (!id || id.includes("/")) {
        setProblem("Enter a valid Member ID.");
      } else if (members.some(member => member.uid === id)) {
        setProblem("This person is already a member.");
      } else {
        const profile = await getMemberProfile(id);
        if (!profile) {
          setProblem("Member not found. Ask them to sign in and share the ID from Profile.");
        } else {
          await updateDoc(doc(db, "workspaces", workspaceID), { members: arrayUnion(profile.uid) });
          if (inputRef.current) inputRef.current.value = "";
          setNotice(`${profile.displayName} joined this workspace.`);
          retry();
        }
      }
    } catch (err) {
      setProblem(firestoreErrorMessage(err, "Could not add this member. Check the ID and retry."));
    } finally {
      setBusy("");
      inputRef.current?.focus();
    }
  };

  const remove = async (member: MemberInterface) => {
    if (!owner || busy || member.uid === ownerID) return;
    const result = await showAlert({
      titleText: `Remove ${member.displayName} from this workspace?`,
      text: "They will lose access to this workspace’s boards and chat.",
      icon: "warning", showCancelButton: true, confirmButtonText: "Remove member",
    });
    if (!result.isConfirmed) return;
    setBusy(member.uid);
    setNotice("");
    setProblem("");
    try {
      await updateDoc(doc(db, "workspaces", workspaceID), { members: arrayRemove(member.uid) });
      setNotice(`${member.displayName} was removed.`);
      retry();
    } catch (err) {
      setProblem(firestoreErrorMessage(err, "Could not remove this member. Please retry."));
    } finally {
      setBusy("");
      titleRef.current?.focus();
    }
  };

  return (
    <Layout>
      {owner && <MemberPanel>
        <h2>Add a member</h2>
        <p id="member-help">Ask your teammate to copy their Member ID from Profile.</p>
        <form onSubmit={add} noValidate>
          <TextField aria-label="Member ID" aria-describedby={problem ? "member-problem" : "member-help"}
            placeholder="Enter Member ID" required ref={inputRef} readOnly={!!busy || !members}
            onChange={() => { setProblem(""); setNotice(""); }} />
          <PrimaryButton aria-disabled={!!busy || !members}>
            <CardIcon name="plus" />{busy === "add" ? "Adding…" : "Add member"}
          </PrimaryButton>
        </form>
        {problem && <Feedback id="member-problem" role="alert">{problem}</Feedback>}
        {notice && <Feedback role="status">{notice}</Feedback>}
      </MemberPanel>}
      <MemberPanel>
        <h2 ref={titleRef} tabIndex={-1}>Members {members && <span>{members.length}</span>}</h2>
        {error ? <div>
          <Feedback role="alert">{error}</Feedback>
          <ActionButton onClick={() => { titleRef.current?.focus(); retry(); }}>Retry</ActionButton>
        </div> : !ordered ? <p role="status">Loading members…</p> : ordered.length === 0 ? <p>No members to display.</p> : (
          <ul>{ordered.map(member => (
            <Person key={member.uid}>
              <Avatar>{Array.from(member.displayName)[0] || "?"}</Avatar>
              <div>
                <h3>{member.displayName}<small>{member.uid === ownerID ? "Owner" : "Member"}</small>
                  {member.uid === userID && <small>You</small>}</h3>
                <code>{member.uid}</code>
              </div>
              {owner && member.uid !== ownerID &&
                <ActionButton aria-label={`Remove ${member.displayName}`} aria-disabled={!!busy}
                  onClick={() => remove(member)}>{busy === member.uid ? "Removing…" : "Remove"}</ActionButton>}
            </Person>
          ))}</ul>
        )}
      </MemberPanel>
    </Layout>
  );
}
