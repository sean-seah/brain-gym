export type GameId = "memory-match" | "number-recall";

export interface GameInfo {
  id: GameId;
  name: string;
  emoji: string;
  description: string;
  levels: { id: string; label: string }[];
  scoreLabel: string;
}

export const GAMES: GameInfo[] = [
  {
    id: "memory-match",
    name: "Memory Match",
    emoji: "🃏",
    description:
      "Flip cards two at a time and find every matching pair in as few moves as you can.",
    levels: [
      { id: "easy", label: "Easy · 6 pairs" },
      { id: "medium", label: "Medium · 8 pairs" },
      { id: "hard", label: "Hard · 12 pairs" },
    ],
    scoreLabel: "Score",
  },
  {
    id: "number-recall",
    name: "Number Recall",
    emoji: "🔢",
    description:
      "A number flashes on screen. Type it back from memory. Each round adds one more digit.",
    levels: [{ id: "classic", label: "Classic" }],
    scoreLabel: "Digits",
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}
