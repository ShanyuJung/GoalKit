import { useId, useLayoutEffect, useRef, useState } from "react";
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
  @media (max-width: 720px) {
    padding: 4px 0;
    border-top: 0;
    border-bottom: 1px solid var(--line);
    h3 { margin: 0; flex: 1; }
    h3 button {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      padding: 0;
      border: none;
      background: none;
      color: var(--ink);
      font: inherit;
      cursor: pointer;
    }
    h3 button[aria-expanded="true"] svg:last-child { transform: rotate(180deg); }
    form { padding: 6px 0 10px; }
    textarea { font-size: 16px; }
  }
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
  compact?: boolean;
  projectID: string;
  cardID: string;
  userID: string;
  members: MemberInterface[];
  comments: BoardComments;
}

export default function Comments({ projectID, cardID, userID, members, comments, compact }: Props) {
  const [expanded, setExpanded] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const contentId = useId();
  const focusOnOpenRef = useRef(false);
  useLayoutEffect(() => {
    if (expanded && focusOnOpenRef.current) textRef.current?.focus();
    focusOnOpenRef.current = false;
  }, [expanded]);
  const [draft, setDraft] = useState("");
  const [confirmID, setConfirmID] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const entries = comments.threads?.get(cardID) ?? [];
  const full = entries.length >= maxComments;
  const heading = <>
    <CardIcon name="comment" /> Comments{" "}
    {comments.threads && <span aria-live="polite">{entries.length}</span>}
  </>;

  function collapse() {
    setExpanded(false);
    setConfirmID(undefined);
    toggleRef.current?.focus();
  }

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
    <Panel aria-labelledby="comments-heading" onKeyDown={event => {
      if (compact && expanded && event.key === "Escape" && !event.nativeEvent.isComposing) {
        event.stopPropagation();
        collapse();
      }
    }}>
      {compact && comments.threads ? (
        <Row>
          <SectionTitle as="h3" id="comments-heading">
            <button ref={toggleRef} type="button" aria-expanded={expanded} aria-controls={contentId}
              onClick={() => expanded ? collapse() : setExpanded(true)}>
              {heading}<CardIcon name="down" />
            </button>
          </SectionTitle>
          {!expanded && !full && (
            <ActionButton type="button" onClick={() => {
              focusOnOpenRef.current = true;
              setExpanded(true);
            }}>{draft ? "Resume draft" : "Write"}</ActionButton>
          )}
        </Row>
      ) : <SectionTitle as="h3" id="comments-heading">{heading}</SectionTitle>}
      {comments.error ? <Row>
        <p role="alert">{comments.error}</p>
        <ActionButton onClick={comments.retry}>Retry</ActionButton>
      </Row> : !comments.threads ? <small role="status">Loading comments…</small> :
        <div id={contentId} hidden={compact && !expanded}>
          {full ? <p role="status">This card has reached the limit of {maxComments} comments.</p> :
            <form onSubmit={event => { event.preventDefault(); void submit(); }}>
              <TextBox ref={textRef} aria-label="Add a comment" placeholder="Add a comment…" rows={2} maxLength={maxCommentLength}
                value={draft} disabled={busy} onChange={event => setDraft(event.target.value)} />
              <Row>
                <small>{draft.length} / {maxCommentLength}</small>
                <PrimaryButton type="submit" disabled={busy || !draft.trim()}>Post comment</PrimaryButton>
              </Row>
            </form>}
          {error && <p role="alert">{error}</p>}
          {(!compact || expanded) && <ol>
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
          </ol>}
        </div>}
    </Panel>
  );
}
