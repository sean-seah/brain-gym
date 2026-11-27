import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState, type ReactNode } from "react";
import { auth } from "../lib/firebase";
import { ensureUserProfile, type UserProfile } from "../lib/profile";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setProfileError(null);
      if (!u) {
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        setProfile(await ensureUserProfile(u));
      } catch (err) {
        console.error("Could not load profile", err);
        setProfileError("Couldn't load your profile from Firestore.");
        setProfile({
          displayName: u.displayName ?? "Player",
          photoURL: u.photoURL,
        });
      } finally {
        setLoading(false);
      }
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, profileError, setProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}
