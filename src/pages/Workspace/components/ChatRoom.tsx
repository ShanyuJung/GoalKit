import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import styled from "styled-components";
import { db } from "../../../firebase";
import { firestoreErrorMessage } from "../../../utils/firestoreErrorMessage";
import { ActionButton, PrimaryButton, TextField } from "../../../components/Controls";
import { Feedback } from "../../../components/MemberStyles";
import { CardIcon } from "../../../components/CardIcon";
import type { MemberInterface } from "../../../types";
import type { useWorkspaceChat } from "../useChatMessages";
import Message from "./Message";
import SendIcon from "../../../assets/send-svgrepo-com.svg?react";
import assistant from "../../../assets/assistant.svg";

const Window = styled.aside`
  position: fixed;
  z-index: 12;
  bottom: 14px;
  right: 14px;
  width: min(390px, calc(100vw - 28px));
  height: min(560px, calc(100dvh - 98px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--panel-radius);
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow), 0 14px 44px #12152c24;
  > header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--line);
    h2 { font-size: 18px; margin: 0; }
    @media (max-width: 808px) { button { min-width: 44px; min-height: 44px; } }
    div { min-width: 0; }
    small { display: block; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    button { display: grid; place-items: center; }
  }
  form { padding: 12px; border-top: 1px solid var(--line); }
  form > div:last-child { display: flex; gap: 8px; }
  input { flex: 1; font-size: 16px; }
  form button { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; }
  form svg { width: 22px; height: 22px; fill: currentColor; }
  @media (max-width: 500px), (max-height: 520px) and (max-width: 808px) {
    bottom: 0; right: 0;
    height: calc(100dvh - 70px);
    width: 100%;
    border-radius: 0;
    > header { padding: 8px 12px; }
    form { padding: 8px; }
  }
`;

const History = styled.div`
  flex: 1;
  padding: 0 14px;
  overflow: auto;
  overscroll-behavior: contain;
  background: var(--panel);
  overflow-anchor: none;
  &:focus-visible { outline-offset: -3px; }
  > button { display: block; margin: 10px auto; }
`;

const Empty = styled.div`
  min-height: 100%;
  padding: 18px 0;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 10px;
  font-size: var(--text-body);
  color: var(--muted);
  text-align: center;
  strong { color: var(--ink); font-size: 17px; }
  img { width: 56px; image-rendering: pixelated; }
  @media (max-height: 500px) { img { display: none; } }
`;

interface Props {
  workspaceID: string;
  title: string;
  userID: string;
  members: MemberInterface[];
  chat: ReturnType<typeof useWorkspaceChat>;
}

export default function ChatRoom({ workspaceID, title, userID, members, chat }: Props) {
  const { messages, chatError, ready, loadingOlder, hasOlder } = chat;
  const historyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<number | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState("");
  const newest = messages.at(-1)?.id;

  useLayoutEffect(() => {
    if (chatError) retryRef.current?.focus();
    else inputRef.current?.focus();
  }, [chatError]);

  useLayoutEffect(() => {
    const area = historyRef.current;
    if (area && newest) area.scrollTop = area.scrollHeight;
  }, [newest]);

  useLayoutEffect(() => {
    if (loadingOlder || anchorRef.current === undefined || !historyRef.current) return;
    const area = historyRef.current;
    area.scrollTop = area.scrollHeight - anchorRef.current;
    anchorRef.current = undefined;
    if (!hasOlder) area.focus({ preventScroll: true });
  }, [loadingOlder, hasOlder]);

  const close = () => {
    chat.closeChat();
    const trigger = document.querySelector<HTMLElement>("#sidebar [data-icon=chat]");
    if (trigger?.getClientRects().length) trigger.focus();
    else document.getElementById("drawer-toggle")?.focus();
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const input = inputRef.current;
    const message = input?.value.trim();
    if (!input || sending || chatError) return;
    input.focus();
    if (!message) {
      setFailed("Enter a message first.");
      return;
    }
    setSending(true);
    setFailed("");
    const id = uuidv4();
    try {
      await setDoc(doc(db, "chatRooms", workspaceID, "messages", id), {
        message, userID, time: serverTimestamp(), id,
      });
      if (input.value.trim() === message) input.value = "";
    } catch (error) {
      if (!chat.handleAccessError(error)) {
        setFailed(firestoreErrorMessage(error, "Could not send. Check your connection and try again."));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Window aria-label="Workspace chat" onKeyDown={event => {
      if (event.key === "Escape" && !event.nativeEvent.isComposing) close();
    }}>
      <header>
        <div><h2>Chat Room</h2><small>{title}</small></div>
        <ActionButton aria-label="Close chat" onClick={close}><CardIcon name="close" /></ActionButton>
      </header>
      <History ref={historyRef} tabIndex={0} aria-label="Message history" role="region">
        {chatError ? (
          <Empty>
            <Feedback role="alert">{chat.errorMessage}</Feedback>
            <ActionButton ref={retryRef} onClick={chat.retryChat}>Retry</ActionButton>
          </Empty>
        ) : !ready ? <Empty role="status">Loading messages…</Empty> : messages.length === 0 ? (
          <Empty role="status"><img src={assistant} alt="" /><strong>No messages yet</strong>Start the conversation with your team.</Empty>
        ) : (
          <>
            {chat.historyError && <Feedback role="alert">{chat.historyError}</Feedback>}
            {hasOlder && <ActionButton aria-disabled={loadingOlder} onClick={() => {
              const area = historyRef.current;
              if (!area || loadingOlder) return;
              anchorRef.current = area.scrollHeight - area.scrollTop;
              void chat.loadOlder();
            }}>{loadingOlder ? "Loading…" : "Load older messages"}</ActionButton>}
            <div role="log" aria-label="Messages">
              {messages.map(item => <Message key={item.id} item={item} mine={item.userID === userID}
                name={members.find(member => member.uid === item.userID)?.displayName || "Member"} />)}
            </div>
          </>
        )}
      </History>
      <form onSubmit={send} aria-busy={sending}>
        {failed && <Feedback id="send-error" role="alert">{failed}</Feedback>}
        <div>
          <TextField ref={inputRef} maxLength={5000} aria-label="Message" placeholder="Type a message…"
            aria-describedby={failed ? "send-error" : undefined} disabled={chatError} onChange={() => setFailed("")} />
          <PrimaryButton disabled={sending || chatError} aria-label={sending ? "Sending message" : "Send message"}>
            {sending ? "…" : <SendIcon aria-hidden="true" />}
          </PrimaryButton>
        </div>
      </form>
    </Window>
  );
}
