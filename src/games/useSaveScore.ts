import { useCallback, useState } from "react";
import { useAuth } from "../auth/useAuth";
import type { SaveState } from "../components/SaveStatus";
import { saveScore, type ScoreInput } from "../lib/scores";

export function useSaveScore() {
  const { user, profile } = useAuth();
  const [state, setState] = useState<SaveState>("idle");

  const save = useCallback(
    async (input: ScoreInput) => {
      if (!user) return;
      setState("saving");
      try {
        await saveScore(user, profile?.displayName ?? "Player", input);
        setState("saved");
      } catch (err) {
        console.error("Failed to save score", err);
        setState("error");
      }
    },
    [user, profile],
  );

  const reset = useCallback(() => setState("idle"), []);
  return { saveState: state, save, reset };
}
