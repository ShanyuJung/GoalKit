import { useState } from "react";
import styled from "styled-components";
import { CardIcon, IconButton } from "../../../../components/CardIcon";
import { ActionButton, PrimaryButton, TextBox } from "../../../../components/Controls";
import type { MemberInterface } from "../../../../types";
import { firestoreErrorMessage } from "../../../../utils/firestoreErrorMessage";
import { changeComment, CommentError, maxCommentLength, maxComments } from "../../cardComments";
import type { BoardComments } from "../../useBoardComments";
import { SectionTitle } from "./SectionTitle";

const Panel = styled.section`
  min-width: 0;
  padding-top: 18px;
  border-top: 1px solid var(--line);
  h3 { margin: 0 0 12px; }
  h3 span {
    font: 600 var(--text-small) var(--mono);
    background: var(--tint);
    color: var(--accent);
    border-radius: var(--control-radius);
    padding: 2px 7px;
  }
  form { display: grid; gap: 8px; min-width: 0; }
  textarea { width: 100%; resize: vertical; min-height: 64px; }
  small, time { font-size: var(--text-small); color: var(--muted); }
  ol { margin: 0; padding: 0; list-style: none; }
  li { padding: 14px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
  li:last-child { border: none; padding-bottom: 0; }
  p { margin: 4px 0; white-space: pre-wrap; }
  [role=alert] { color: var(--error); }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 6px 10px;
  flex-wrap: wrap;
  > button:first-of-type { margin-left: auto; }
  strong { overflow-wrap: anywhere; }
`;

interface Props {
  projectID: string;
  cardID: string;
  userID: string;
  members: MemberInterface[];
  comments: BoardComments;
}

export default function Comments({ projectID, cardID, userID, members, comments }: Props) {
  const [draft, setDraft] = useState("");
  const [confirmID, setConfirmID] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const entries = comments.threads?.get(cardID) ?? [];
  const full = entries.length >= maxComments;

  async function submit(id?: string) {
    if (busy || (!id && !draft.trim())) return;
    setBusy(true);
    setError("");
    try {
      await changeComment(projectID, cardID, userID, id ? { type: "delete", id } : { type: "post", text: draft });
      if (!id) setDraft("");
      setConfirmID(undefined);
    } catch (cause) {
      if (cause && typeof cause === "object" && "code" in cause && cause.code === "permission-denied") {
        comments.retry();
      }
      setError(cause instanceof CommentError ? cause.message : firestoreErrorMessage(cause, "Could not save. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel aria-labelledby="comments-heading">
      <SectionTitle as="h3" id="comments-heading">
        <CardIcon name="comment" /> Comments
        {comments.threads && <span aria-live="polite">{entries.length}</span>}
      </SectionTitle>
      {comments.error ? <Row>
        <p role="alert">{comments.error}</p>
        <ActionButton onClick={comments.retry}>Retry</ActionButton>
      </Row> : !comments.threads ? <small role="status">Loading comments…</small> : <>
        {full ? <p role="status">This card has reached the limit of {maxComments} comments.</p> :
          <form onSubmit={event => { event.preventDefault(); void submit(); }}>
            <TextBox aria-label="Add a comment" placeholder="Add a comment…" rows={2} maxLength={maxCommentLength}
              value={draft} disabled={busy} onChange={event => setDraft(event.target.value)} />
            <Row>
              <small>{draft.length} / {maxCommentLength}</small>
              <PrimaryButton type="submit" disabled={busy || !draft.trim()}>Post comment</PrimaryButton>
            </Row>
          </form>}
        {error && <p role="alert">{error}</p>}
        <ol>
          {entries.map(({ id, text, author, time }) => {
            const date = time.toDate();
            const mine = author === userID;
            const name = members.find(member => member.uid === author)?.displayName;
            return (
              <li key={id}>
                <Row>
                  <strong>{mine ? "You" : name || `Member ${author.slice(0, 6)}`}</strong>
                  <time dateTime={date.toISOString()}>{date.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}</time>
                  {mine && confirmID !== id && <IconButton aria-label="Delete comment" disabled={busy}
                    onClick={() => setConfirmID(id)}><CardIcon name="trash" /></IconButton>}
                </Row>
                <p>{text}</p>
                {mine && confirmID === id && <Row>
                  Delete this comment?
                  <ActionButton disabled={busy} onClick={() => setConfirmID(undefined)}>Cancel</ActionButton>
                  <ActionButton disabled={busy} onClick={() => void submit(id)}>Delete</ActionButton>
                </Row>}
              </li>
            );
          })}
        </ol>
      </>}
    </Panel>
  );
}
