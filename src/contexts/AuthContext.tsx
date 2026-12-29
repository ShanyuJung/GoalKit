import { ActionButton } from "../components/Controls";
import styled from "styled-components";
import React, { useContext, useEffect, useRef, useState } from "react";
import { auth } from "../firebaseAuth";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  onAuthStateChanged, updateProfile, sendPasswordResetEmail, User,
} from "firebase/auth";
import { MemberInterface } from "../types";
import { memberName } from "../utils/memberName";

async function syncMemberProfile(user: User) {
  const profiles = await import("../utils/memberProfiles");
  return profiles.syncMemberProfile(user);
}

const ProfileAlert = styled.div.attrs({ role: "alert" })`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 16px;
  background: var(--panel);
  color: var(--ink);
  border-bottom: 1px solid var(--line);
  font-size: 14px;
  @media (min-width: 809px) { margin-left: 260px; }
`;

interface AuthContextInterface {
  currentUser: MemberInterface | null;
  signup(email: string, password: string, displayName: string): Promise<void>;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updateUserDisplayName(newName: string): Promise<void>;
}
const AuthContext = React.createContext<AuthContextInterface>({} as AuthContextInterface);
export const useAuth = () => useContext(AuthContext);
const accountView = (user: User): MemberInterface => ({
  uid: user.uid, email: user.email || "",
  displayName: memberName(user.uid, user.displayName),
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<MemberInterface | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const signingUpRef = useRef(false);
  const signup = async (email: string, password: string, displayName: string) => {
    const name = displayName.trim();
    if (!name || name.length > 80) throw new Error("Name must be 1–80 characters.");
    signingUpRef.current = true;
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(user, { displayName: name });
      await syncMemberProfile(user);
      setCurrentUser(accountView(user));
      setProfileError(false);
    } catch (error) {
      if (auth.currentUser) setProfileError(true);
      throw error;
    } finally {
      signingUpRef.current = false;
    }
  };
  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };
  const logout = () => signOut(auth);
  const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
  const updateUserDisplayName = async (newName: string) => {
    const user = auth.currentUser;
    if (!user) return;
    const name = newName.trim();
    if (!name || name.length > 80) throw new Error("Name must be 1–80 characters.");
    await updateProfile(user, { displayName: name });
    setCurrentUser(accountView(user));
    try {
      await syncMemberProfile(user);
      setProfileError(false);
    } catch (error) {
      setProfileError(true);
      throw error;
    }
  };
  useEffect(() => {
    let active = true;
    let revision = 0;
    const unsubscribe = onAuthStateChanged(auth, async user => {
      const currentRevision = ++revision;
      if (active) {
        setCurrentUser(user ? accountView(user) : null);
        setProfileError(false);
        setIsLoading(!!user);
      }
      try {
        if (user && !signingUpRef.current) await syncMemberProfile(user);
      } catch {
        if (active && currentRevision === revision) setProfileError(true);
      } finally {
        if (active && currentRevision === revision) setIsLoading(false);
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);
  const retryProfile = async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await syncMemberProfile(user);
      if (auth.currentUser?.uid === user.uid) {
        setCurrentUser(accountView(user));
        setProfileError(false);
      }
    } catch { setProfileError(true); }
  };
  return (
    <AuthContext.Provider value={{ currentUser, signup, login, logout, resetPassword, updateUserDisplayName }}>
      {profileError && <ProfileAlert>
        <span>Member profile could not be synchronized. Please try again.</span>
        <ActionButton onClick={retryProfile}>Retry</ActionButton>
      </ProfileAlert>}
      {!isLoading && children}
    </AuthContext.Provider>
  );
};
