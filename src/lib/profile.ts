// User profile documents: users/{uid}
// Fields: displayName, photoURL, createdAt, updatedAt (see firestore.rules)
import type { User } from "firebase/auth";
import { updateProfile } from "firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export interface UserProfile {
  displayName: string;
  photoURL: string | null;
}

export const MAX_NAME_LENGTH = 50;

export function cleanName(name: string): string {
  const trimmed = name.trim().slice(0, MAX_NAME_LENGTH);
  return trimmed || "Player";
}

// Name typed on the sign-up form, used when the profile doc is first created.
let pendingDisplayName: string | null = null;
export function setPendingDisplayName(name: string | null) {
  pendingDisplayName = name;
}

const inflight = new Map<string, Promise<UserProfile>>();

/** Loads the signed-in user's profile, creating it on first sign-in. */
export function ensureUserProfile(user: User): Promise<UserProfile> {
  let p = inflight.get(user.uid);
  if (!p) {
    p = loadOrCreate(user).finally(() => inflight.delete(user.uid));
    inflight.set(user.uid, p);
  }
  return p;
}

async function loadOrCreate(user: User): Promise<UserProfile> {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    return { displayName: data.displayName, photoURL: data.photoURL ?? null };
  }

  const profile: UserProfile = {
    displayName: cleanName(
      pendingDisplayName ??
        user.displayName ??
        user.email?.split("@")[0] ??
        "Player",
    ),
    photoURL:
      user.photoURL?.startsWith("https://") && user.photoURL.length <= 2048
        ? user.photoURL
        : null,
  };
  pendingDisplayName = null;
  await setDoc(ref, {
    ...profile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return profile;
}

export async function updateDisplayName(
  user: User,
  name: string,
): Promise<string> {
  const displayName = cleanName(name);
  await updateDoc(doc(db, "users", user.uid), {
    displayName,
    updatedAt: serverTimestamp(),
  });
  await updateProfile(user, { displayName });
  return displayName;
}
