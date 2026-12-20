import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import styled from "styled-components";
import { ActionButton, PrimaryButton, TextField } from "../../../components/Controls";
import { Avatar, Feedback, MemberPanel } from "../../../components/MemberStyles";
import AuthInput from "../../../components/input/AuthInput";
import { CardIcon } from "../../../components/CardIcon";
import Landscape from "../../../components/layout/Landscape";
import { useAuth } from "../../../contexts/AuthContext";

const Page = styled.main`
  display: grid;
  grid-template-columns: minmax(0, 680px);
  justify-content: center;
  gap: 18px;
  padding: clamp(16px, 5vw, 60px);
  h1 { font-size: var(--page-title); margin: 0; letter-spacing: -0.04em; }
  button { min-height: 42px; }
  form { display: grid; gap: 16px; }
`;

const Identity = styled(MemberPanel)`
  padding: 0;
  overflow: hidden;
  > header {
    position: relative;
    background: var(--tint);
    height: 94px;
    overflow: hidden;
    svg { display: block; width: min(100%, 440px); top: auto; bottom: 0; }
    html:not([data-style="pixel"]) & .steps { display: none; }
  }
  > div {
    position: relative;
    margin-top: -36px;
    padding: 0 clamp(16px, 3vw, 30px) 24px;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  ${Avatar} {
    width: 72px;
    height: 72px;
    background: var(--accent);
    color: var(--on-accent);
    font-size: 28px;
    border: 4px solid var(--surface);
  }
  h2 { font-size: 24px; }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  > div { min-width: 0; }
  button { display: inline-flex; gap: 8px; align-items: center; justify-content: center; }
  @media (max-width: 510px) { button { flex: 1 0 100%; } }
`;

const Share = styled(MemberPanel)`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  input { flex: 1; font: var(--text-body) var(--mono); height: 42px; }
  @media (max-width: 510px) { input { flex-basis: 100%; } }
`;

export default function Profile() {
  const { currentUser, updateUserDisplayName } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [copy, setCopy] = useState<"done" | "manual">();
  const idRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef(false);

  useLayoutEffect(() => {
    if (editing) nameRef.current?.focus();
    else if (restoreRef.current) editRef.current?.focus();
    restoreRef.current = editing;
  }, [editing]);

  if (!currentUser) return null;
  const { displayName, uid, email } = currentUser;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const name = nameRef.current?.value.trim();
    if (!name || name === displayName) {
      setError(name ? "Enter a different name." : "Enter a name.");
      nameRef.current?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateUserDisplayName(name);
      setSaved(true);
      setEditing(false);
    } catch {
      setError("Could not finish updating your profile. Check your connection and retry.");
      nameRef.current?.focus();
    } finally {
      setSaving(false);
    }
  };

  const copyID = async () => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopy("done");
    } catch {
      idRef.current?.focus();
      idRef.current?.select();
      setCopy("manual");
    }
  };

  return (
    <Page>
      <h1>Profile</h1>
      <Identity>
        <header aria-hidden="true"><Landscape /></header>
        <div>
          <Avatar>{Array.from(displayName)[0] || "?"}</Avatar>
          {editing ? (
            <form onSubmit={submit} noValidate aria-busy={saving} onKeyDown={event => {
              if (event.key === "Escape" && !saving) setEditing(false);
            }}>
              <AuthInput labelText="Name" type="text" autoComplete="name" maxLength={80} ref={nameRef}
                defaultValue={displayName} error={error} readOnly={saving} onChange={() => setError("")} />
              <Row>
                <PrimaryButton aria-disabled={saving}>{saving ? "Saving…" : "Update Profile"}</PrimaryButton>
                <ActionButton type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</ActionButton>
              </Row>
            </form>
          ) : (
            <Row>
              <div><h2>{displayName}</h2><p>{email}</p></div>
              <ActionButton ref={editRef} onClick={() => { setSaved(false); setError(""); setEditing(true); }}>
                <CardIcon name="edit" />Edit Profile
              </ActionButton>
            </Row>
          )}
          {saved && <Feedback role="status">Profile updated.</Feedback>}
        </div>
      </Identity>
      <Share>
        <h2>Member ID</h2>
        <p>Share this ID with a workspace owner so they can invite you.</p>
        <Row>
          <TextField ref={idRef} aria-label="Member ID" readOnly value={uid} onFocus={event => event.target.select()} />
          <PrimaryButton onClick={copyID}>Copy ID</PrimaryButton>
        </Row>
        {copy && <Feedback role="status">{copy === "done" ? "Member ID copied." : "Select Copy to copy the highlighted ID."}</Feedback>}
      </Share>
    </Page>
  );
}
