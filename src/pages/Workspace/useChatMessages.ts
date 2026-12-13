import { useEffect, useMemo, useRef, useState } from "react";
import {
  collection, getDocs, limit, onSnapshot, orderBy, query, startAfter,
  QueryDocumentSnapshot, DocumentData, Timestamp,
} from "firebase/firestore";
import { db } from "../../firebase";

export interface ChatMessage {
  id: string;
  userID: string;
  message: string;
  time: Timestamp;
}
const PAGE_SIZE = 50;
const readMessage = (snapshot: QueryDocumentSnapshot<DocumentData>) =>
  ({ ...snapshot.data({ serverTimestamps: "estimate" }), id: snapshot.id } as ChatMessage);

type MessageSnapshot = QueryDocumentSnapshot<DocumentData>;
type ChatScope = { workspaceID: string | undefined; enabled: boolean };
type ChatSession = {
  scope: ChatScope;
  active: boolean;
  cursor?: MessageSnapshot;
  loadPending: boolean;
  history: Map<string, ChatMessage>;
  live: MessageSnapshot[];
};
const emptyChat = { messages: [] as ChatMessage[], hasOlder: false, loadingOlder: false, chatError: false };
type ChatView = typeof emptyChat;

const readMessages = ({ history, live }: ChatSession) => {
  const combined = new Map(history);
  live.forEach(snapshot => combined.set(snapshot.id, readMessage(snapshot)));
  return Array.from(combined.values()).sort((a, b) =>
    (a.time?.toMillis() || 0) - (b.time?.toMillis() || 0) || a.id.localeCompare(b.id)
  );
};

export const useChatMessages = (workspaceID: string | undefined, enabled: boolean) => {
  const scope = useMemo(() => ({ workspaceID, enabled }), [workspaceID, enabled]);
  const [view, setView] = useState<ChatView & { scope: ChatScope }>();
  const currentView = view?.scope === scope ? view : emptyChat;
  const chatSessionRef = useRef<ChatSession>();

  const publish = (changes: Partial<ChatView>) => setView(previous => ({
    ...(previous?.scope === scope ? previous : emptyChat), ...changes, scope,
  }));

  useEffect(() => {
    if (!scope.workspaceID || !scope.enabled) return;
    const session: ChatSession = { scope, active: true, loadPending: false, history: new Map(), live: [] };
    chatSessionRef.current = session;
    let initialized = false;
    const unsubscribe = onSnapshot(query(
      collection(db, "chatRooms", scope.workspaceID, "messages"),
      orderBy("time", "desc"), limit(PAGE_SIZE)
    ), { includeMetadataChanges: true }, snapshot => {
      if (!session.active) return;
      // Preserve committed messages that slide out of the live window.
      // Pending writes stay only in the live window, so rejected sends disappear.
      session.live.filter(item => !item.metadata.hasPendingWrites).forEach(item =>
        session.history.set(item.id, readMessage(item))
      );
      session.live = snapshot.docs;
      const messages = readMessages(session);
      let hasOlder: boolean | undefined;
      if (!initialized && !snapshot.metadata.fromCache) {
        session.cursor = snapshot.docs[snapshot.docs.length - 1];
        hasOlder = snapshot.size === PAGE_SIZE;
        initialized = true;
      }
      setView(previous => ({
        ...(previous?.scope === scope ? previous : emptyChat),
        ...(hasOlder !== undefined && { hasOlder }),
        scope, messages, chatError: false,
      }));
    }, () => {
      if (!session.active) return;
      session.active = false;
      session.history.clear();
      session.live = [];
      setView({ ...emptyChat, scope, chatError: true });
    });
    return () => {
      session.active = false;
      unsubscribe();
    };
  }, [scope]);

  const loadOlder = async () => {
    const session = chatSessionRef.current;
    if (!session?.active || session.scope !== scope || !workspaceID || !session.cursor ||
      !currentView.hasOlder || session.loadPending) return;
    session.loadPending = true;
    publish({ loadingOlder: true });
    try {
      const snapshot = await getDocs(query(
        collection(db, "chatRooms", workspaceID, "messages"),
        orderBy("time", "desc"), startAfter(session.cursor), limit(PAGE_SIZE)
      ));
      if (!session.active) return;
      snapshot.docs.forEach(item => session.history.set(item.id, readMessage(item)));
      if (snapshot.size) session.cursor = snapshot.docs[snapshot.size - 1];
      publish({ messages: readMessages(session), hasOlder: snapshot.size === PAGE_SIZE, chatError: false });
    } catch {
      if (session.active) publish({ chatError: true });
    } finally {
      if (session.active) {
        session.loadPending = false;
        publish({ loadingOlder: false });
      }
    }
  };
  const { messages, hasOlder, loadingOlder, chatError } = currentView;
  return { messages, hasOlder, loadingOlder, loadOlder, chatError };
};

export const useWorkspaceChat = (workspaceID: string | undefined, canAccess: boolean) => {
  const scope = useMemo(() => ({ workspaceID }), [workspaceID]);
  const [chat, setChat] = useState<{ scope: typeof scope; visible: boolean }>();
  const enabled = canAccess && chat?.scope === scope;
  const data = useChatMessages(workspaceID, enabled);

  const toggleChat = () => {
    if (!workspaceID || !canAccess) return;
    setChat(previous => ({
      scope,
      visible: previous?.scope === scope ? !previous.visible : true,
    }));
  };

  const closeChat = () => {
    setChat(previous => previous?.scope === scope ? { ...previous, visible: false } : previous);
  };

  return { ...data, isOpen: enabled && Boolean(chat?.visible), toggleChat, closeChat };
};
