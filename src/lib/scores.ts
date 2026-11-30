// Finished-game results: scores/{autoId}
// Used for the shared leaderboard and each player's own history.
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "./firebase";
import type { GameId } from "../games/catalog";

export interface ScoreInput {
  game: GameId;
  level: string;
  score: number;
  moves: number;
  durationSec: number;
}

export interface ScoreEntry extends ScoreInput {
  id: string;
  uid: string;
  displayName: string;
  createdAt: Date | null;
}

const scoresCol = collection(db, "scores");

const clampInt = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(n)));

export async function saveScore(
  user: User,
  displayName: string,
  s: ScoreInput,
) {
  await addDoc(scoresCol, {
    uid: user.uid,
    displayName,
    game: s.game,
    level: s.level,
    score: clampInt(s.score, 0, 100000),
    moves: clampInt(s.moves, 0, 10000),
    durationSec: clampInt(s.durationSec, 0, 3600),
    createdAt: serverTimestamp(),
  });
}

function toEntry(d: QueryDocumentSnapshot): ScoreEntry {
  const data = d.data({ serverTimestamps: "estimate" });
  return {
    id: d.id,
    uid: data.uid,
    displayName: data.displayName,
    game: data.game,
    level: data.level,
    score: data.score,
    moves: data.moves,
    durationSec: data.durationSec,
    createdAt: data.createdAt?.toDate?.() ?? null,
  };
}

/** Top 10 for one game + level. Needs composite index (game, level, score desc). */
export async function getTopScores(
  game: GameId,
  level: string,
): Promise<ScoreEntry[]> {
  const q = query(
    scoresCol,
    where("game", "==", game),
    where("level", "==", level),
    orderBy("score", "desc"),
    limit(10),
  );
  return (await getDocs(q)).docs.map(toEntry);
}

/** "Your Best Runs": the player's top 3 for one game. Needs index (uid, game, score desc). */
export async function getMyBest(
  uid: string,
  game: GameId,
): Promise<ScoreEntry[]> {
  const q = query(
    scoresCol,
    where("uid", "==", uid),
    where("game", "==", game),
    orderBy("score", "desc"),
    limit(3),
  );
  return (await getDocs(q)).docs.map(toEntry);
}

/** The signed-in player's 20 most recent games. Needs composite index (uid, createdAt desc). */
export async function getMyScores(uid: string): Promise<ScoreEntry[]> {
  const q = query(
    scoresCol,
    where("uid", "==", uid),
    orderBy("createdAt", "desc"),
    limit(20),
  );
  return (await getDocs(q)).docs.map(toEntry);
}
