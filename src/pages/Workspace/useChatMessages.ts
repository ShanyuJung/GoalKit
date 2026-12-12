import { useEffect, useRef, useState } from "react";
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

export const useChatMessages = (workspaceID: string | undefined, enabled: boolean) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [chatError, setChatError] = useState(false);
  const generation = useRef(0);
  const cursor = useRef<QueryDocumentSnapshot<DocumentData>>();
  const loadPending = useRef(false);
  const history = useRef(new Map<string, ChatMessage>());
  const live = useRef<QueryDocumentSnapshot<DocumentData>[]>([]);
  const publish = () => {
    const combined = new Map(history.current);
    live.current.forEach(snapshot => combined.set(snapshot.id, readMessage(snapshot)));
    setMessages(Array.from(combined.values()).sort((a, b) =>
      (a.time?.toMillis() || 0) - (b.time?.toMillis() || 0) || a.id.localeCompare(b.id)
    ));
  };
  useEffect(() => {
    ++generation.current;
    cursor.current = undefined;
    loadPending.current = false;
    history.current.clear();
    live.current = [];
    setMessages([]);
    setHasOlder(false);
    setLoadingOlder(false);
    setChatError(false);
    if (!workspaceID || !enabled) return;
    let initialized = false;
    const unsubscribe = onSnapshot(query(
      collection(db, "chatRooms", workspaceID, "messages"),
      orderBy("time", "desc"), limit(PAGE_SIZE)
    ), { includeMetadataChanges: true }, snapshot => {
      // Preserve committed messages that slide out of the live window.
      // Pending writes stay only in the live window, so rejected sends disappear.
      live.current.filter(item => !item.metadata.hasPendingWrites).forEach(item =>
        history.current.set(item.id, readMessage(item))
      );
      live.current = snapshot.docs;
      if (!initialized && !snapshot.metadata.fromCache) {
        cursor.current = snapshot.docs[snapshot.docs.length - 1];
        setHasOlder(snapshot.size === PAGE_SIZE);
        initialized = true;
      }
      setChatError(false);
      publish();
    }, () => {
      ++generation.current;
      history.current.clear();
      live.current = [];
      setMessages([]);
      setHasOlder(false);
      setChatError(true);
      setLoadingOlder(false);
    });
    return () => { ++generation.current; unsubscribe(); };
  }, [workspaceID, enabled]);

  const loadOlder = async () => {
    if (!workspaceID || !cursor.current || !hasOlder || loadPending.current) return;
    const currentGeneration = generation.current;
    loadPending.current = true;
    setLoadingOlder(true);
    try {
      const snapshot = await getDocs(query(
        collection(db, "chatRooms", workspaceID, "messages"),
        orderBy("time", "desc"), startAfter(cursor.current), limit(PAGE_SIZE)
      ));
      if (generation.current !== currentGeneration) return;
      snapshot.docs.forEach(item => history.current.set(item.id, readMessage(item)));
      if (snapshot.size) cursor.current = snapshot.docs[snapshot.size - 1];
      setHasOlder(snapshot.size === PAGE_SIZE);
      setChatError(false);
      publish();
    } catch {
      if (generation.current === currentGeneration) setChatError(true);
    } finally {
      if (generation.current === currentGeneration) {
        loadPending.current = false;
        setLoadingOlder(false);
      }
    }
  };
  return { messages, hasOlder, loadingOlder, loadOlder, chatError };
};

export const useWorkspaceChat = (workspaceID: string | undefined, canAccess: boolean) => {
  const [chat, setChat] = useState<{ workspaceID: string; visible: boolean }>();
  const enabled = canAccess && chat !== undefined && chat.workspaceID === workspaceID;
  const data = useChatMessages(workspaceID, enabled);

  useEffect(() => {
    setChat(previous => previous?.workspaceID === workspaceID ? previous : undefined);
  }, [workspaceID]);

  const toggleChat = () => {
    if (!workspaceID || !canAccess) return;
    setChat(previous => ({
      workspaceID,
      visible: previous?.workspaceID === workspaceID ? !previous.visible : true,
    }));
  };

  const closeChat = () => {
    setChat(previous => previous ? { ...previous, visible: false } : previous);
  };

  return { ...data, isOpen: enabled && chat.visible, toggleChat, closeChat };
};
