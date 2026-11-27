import type { User } from "firebase/auth";
import { createContext, useContext } from "react";
import type { UserProfile } from "../lib/profile";

export interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  profileError: string | null;
  setProfile: (p: UserProfile) => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
