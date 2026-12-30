import { useEffect, useMemo, useRef, useState } from "react";
import {
  collection, doc, getDocs, limit, onSnapshot, orderBy, query, startAfter,
  QueryDocumentSnapshot, DocumentData, Timestamp,
} from "firebase/firestore";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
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
type ChatScope = { workspaceID: string | undefined; userID?: string; enabled: boolean; attempt: number };
type ChatSession = {
  scope: ChatScope;
  active: boolean;
  cursor?: MessageSnapshot;
  loadPending: boolean;
  history: Map<string, ChatMessage>;
  live: MessageSnapshot[];
  stopMessages?: () => void;
  stopMembership?: () => void;
};
const stopSession = (session: ChatSession) => {
  if (!session.active) return;
  session.active = false;
  session.stopMembership?.();
  session.stopMessages?.();
  session.history.clear();
  session.live = [];
  session.cursor = undefined;
};
const emptyChat = {
  messages: [] as ChatMessage[], hasOlder: false, loadingOlder: false, chatError: false,
  ready: false, errorMessage: "", historyError: "", accessLost: false,
};
const lostAccess = (error: unknown) => typeof error === "object" && error !== null &&
  "code" in error && (error.code === "permission-denied" || error.code === "unauthenticated");
type ChatView = typeof emptyChat;

const readMessages = ({ history, live }: ChatSession) => {
  const combined = new Map(history);
  live.forEach(snapshot => combined.set(snapshot.id, readMessage(snapshot)));
  return Array.from(combined.values()).sort((a, b) =>
    (a.time?.toMillis() || 0) - (b.time?.toMillis() || 0) || a.id.localeCompare(b.id)
  );
};

export const useChatMessages = (workspaceID: string | undefined, enabled: boolean, userID?: string) => {
  const [attempt, setAttempt] = useState(0);
  const scope = useMemo(() => ({ workspaceID, enabled, attempt, userID }), [workspaceID, enabled, attempt, userID]);
  const [view, setView] = useState<ChatView & { scope: ChatScope }>();
  const currentView = view?.scope === scope ? view : emptyChat;
  const chatSessionRef = useRef<ChatSession | undefined>(undefined);

  const publish = (changes: Partial<ChatView>) => setView(previous => ({
    ...(previous?.scope === scope ? previous : emptyChat), ...changes, scope,
  }));

  useEffect(() => {
    if (!scope.workspaceID || !scope.enabled) return;
    const session: ChatSession = { scope, active: true, loadPending: false, history: new Map(), live: [] };
    chatSessionRef.current = session;
    let initialized = false;
    const fail = (error: unknown) => {
      if (!session.active) return;
      stopSession(session);
      setView({ ...emptyChat, scope, chatError: true, accessLost: lostAccess(error),
        errorMessage: firestoreErrorMessage(error, "Could not load chat. Check your connection.") });
    };
    // An idle messages query may not change when the workspace removes a member.
    // Observe the document that actually changes, without polling or reloading profiles.
    session.stopMembership = onSnapshot(doc(db, "workspaces", scope.workspaceID),
      { includeMetadataChanges: true }, snapshot => {
        if (!session.active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
        const members = snapshot.data()?.members;
        if (!snapshot.exists() || (scope.userID && (!Array.isArray(members) || !members.includes(scope.userID)))) {
          fail({ code: "permission-denied" });
        }
      }, fail);
    session.stopMessages = onSnapshot(query(
      collection(db, "chatRooms", scope.workspaceID, "messages"),
      orderBy("time", "desc"), limit(PAGE_SIZE)
    ), { includeMetadataChanges: true }, snapshot => {
      if (!session.active || (!initialized && snapshot.metadata.fromCache)) return;
      // Preserve committed messages that slide out of the live window.
      // Pending writes stay only in the live window, so rejected sends disappear.
      session.live.filter(item => !item.metadata.hasPendingWrites).forEach(item =>
        session.history.set(item.id, readMessage(item))
      );
      session.live = snapshot.docs;
      const messages = readMessages(session);
      let hasOlder: boolean | undefined;
      if (!initialized) {
        session.cursor = snapshot.docs[snapshot.docs.length - 1];
        hasOlder = snapshot.size === PAGE_SIZE;
        initialized = true;
      }
      setView(previous => ({
        ...(previous?.scope === scope ? previous : emptyChat),
        ...(hasOlder !== undefined && { hasOlder }),
        scope, messages, ready: true, chatError: false,
      }));
    }, fail);
    return () => stopSession(session);
  }, [scope]);

  const handleAccessError = (error: unknown) => {
    const session = chatSessionRef.current;
    if (!lostAccess(error) || !session?.active || session.scope !== scope) return false;
    stopSession(session);
    publish({ ...emptyChat, chatError: true, accessLost: true, errorMessage: firestoreErrorMessage(error) });
    return true;
  };

  const loadOlder = async () => {
    const session = chatSessionRef.current;
    if (!session?.active || session.scope !== scope || !workspaceID || !session.cursor ||
      !currentView.hasOlder || session.loadPending) return;
    session.loadPending = true;
    publish({ loadingOlder: true, historyError: "" });
    try {
      const snapshot = await getDocs(query(
        collection(db, "chatRooms", workspaceID, "messages"),
        orderBy("time", "desc"), startAfter(session.cursor), limit(PAGE_SIZE)
      ));
      if (!session.active) return;
      snapshot.docs.forEach(item => session.history.set(item.id, readMessage(item)));
      if (snapshot.size) session.cursor = snapshot.docs[snapshot.size - 1];
      publish({ messages: readMessages(session), hasOlder: snapshot.size === PAGE_SIZE, chatError: false });
    } catch (error) {
      if (session.active && !handleAccessError(error)) {
        publish({ historyError: firestoreErrorMessage(error, "Could not load older messages. Please retry.") });
      }
    } finally {
      if (session.active) {
        session.loadPending = false;
        publish({ loadingOlder: false });
      }
    }
  };
  return { ...currentView, loadOlder, handleAccessError, retryChat: () => setAttempt(previous => previous + 1) };
};

export const useWorkspaceChat = (workspaceID: string | undefined, canAccess: boolean, userID?: string) => {
  const scope = useMemo(() => ({ workspaceID, userID }), [workspaceID, userID]);
  const [chat, setChat] = useState<{ scope: typeof scope; visible: boolean }>();
  const enabled = canAccess && chat?.scope === scope;
  const data = useChatMessages(workspaceID, enabled, userID);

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
