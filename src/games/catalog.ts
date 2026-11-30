// The six focus-and-memory games, grouped into age tiers (Junior 5–7, Pro 8–10).
export type GameId =
  | "peek-grid"
  | "evolve-chain"
  | "spot-swap"
  | "one-back"
  | "distractor"
  | "reverse-warp";

export type Tier = "junior" | "pro";

export interface GameInfo {
  id: GameId;
  name: string;
  emoji: string;
  ages: string;
  tier: Tier;
  difficulty: string;
  stars: 1 | 2 | 3;
  skill: string;
  story: string;
  howTo: { icon: string; text: string }[];
  levels: { id: string; label: string }[];
  scoreFormula: string;
  /** What the stored `moves` number means for this game. */
  movesLabel: string;
  color: string;
}

export const TIERS: Record<
  Tier,
  { label: string; ages: string; emoji: string; blurb: string }
> = {
  junior: {
    label: "Junior Zone",
    ages: "Ages 5–7",
    emoji: "🌱",
    blurb: "Gentle games that build looking, remembering and focus.",
  },
  pro: {
    label: "Pro Zone",
    ages: "Ages 8–10",
    emoji: "🚀",
    blurb: "Trickier challenges for focus, self-control and flexible thinking.",
  },
};

const STANDARD = [{ id: "standard", label: "Standard" }];

export const GAMES: GameInfo[] = [
  {
    id: "peek-grid",
    name: "Digi-Peek Grid",
    emoji: "🥚",
    ages: "5–7",
    tier: "junior",
    difficulty: "Easy",
    stars: 1,
    skill: "Spatial recall & visual scanning",
    story:
      "The Pixel Pals are hatching! Peek at where everyone is, then find the matching pairs.",
    howTo: [
      { icon: "👀", text: "Look at all the pals for 3 seconds." },
      { icon: "🥚", text: "They hide back in their eggs." },
      { icon: "👆", text: "Tap two eggs to find a matching pair." },
    ],
    levels: [
      { id: "3x3", label: "Small · 4 pairs" },
      { id: "4x3", label: "Big · 6 pairs" },
    ],
    scoreFormula: "(Pairs × 100) + Time bonus 200 − Wrong flips × 10",
    movesLabel: "Flips",
    color: "#ff8f1f",
  },
  {
    id: "evolve-chain",
    name: "Evolve Chain",
    emoji: "🐉",
    ages: "6–8",
    tier: "junior",
    difficulty: "Easy–Medium",
    stars: 2,
    skill: "Sequential working memory",
    story:
      "Light up the crystals in the right order to help your pal grow from an egg into a dragon!",
    howTo: [
      { icon: "✨", text: "Watch the crystals light up one by one." },
      { icon: "👆", text: "Tap them in the same order." },
      {
        icon: "🐉",
        text: "Every chain you finish adds a step, and your pal evolves!",
      },
    ],
    levels: STANDARD,
    scoreFormula: "(Longest chain × 150) + Speed bonus",
    movesLabel: "Chains",
    color: "#12b5a6",
  },
  {
    id: "spot-swap",
    name: "Spot the Swap",
    emoji: "🔍",
    ages: "6–9",
    tier: "junior",
    difficulty: "Medium",
    stars: 2,
    skill: "Sustained attention & change detection",
    story:
      "A sneaky glitch keeps messing with the pals on their floating islands. Can you spot what changed?",
    howTo: [
      { icon: "👀", text: "Remember the pals for 4 seconds." },
      { icon: "🎭", text: "The curtain closes… and a glitch strikes!" },
      {
        icon: "👆",
        text: "Tap the pal that evolved, or the two that swapped.",
      },
    ],
    levels: STANDARD,
    scoreFormula: "Rounds cleared × (200 + Speed bonus) × Streak multiplier",
    movesLabel: "Rounds",
    color: "#8e44ec",
  },
  {
    id: "one-back",
    name: "1-Back Radar",
    emoji: "📡",
    ages: "7–10",
    tier: "pro",
    difficulty: "Medium",
    stars: 2,
    skill: "Working-memory updating & impulse control",
    story:
      "Pals zoom across your radar. Hit MATCH only when a pal is the same as the one right before it!",
    howTo: [
      { icon: "📡", text: "A new pal appears every 2 seconds." },
      { icon: "🟢", text: "Same as the last one? Tap MATCH (or press Space)." },
      { icon: "✋", text: "Different? Don't tap. Stay calm and check!" },
    ],
    levels: STANDARD,
    scoreFormula: "(Correct hits × 100) − (False taps × 50)",
    movesLabel: "Hits",
    color: "#0091e6",
  },
  {
    id: "distractor",
    name: "Digi-Distractor",
    emoji: "🎯",
    ages: "8–10",
    tier: "pro",
    difficulty: "Hard",
    stars: 3,
    skill: "Selective attention & ignoring distractions",
    story:
      "Your two ally pals are hiding in a crowd of look-alikes. Remember where they are!",
    howTo: [
      { icon: "🎯", text: "Check your 2 target pals at the top." },
      { icon: "👀", text: "Memorise where they sit in the grid (4 seconds)." },
      {
        icon: "👆",
        text: "Tap every square that hid a target. Skip the decoys!",
      },
    ],
    levels: STANDARD,
    scoreFormula: "(Targets found × 250) + Clean sweep 500 + Streak bonus",
    movesLabel: "Targets",
    color: "#e8458b",
  },
  {
    id: "reverse-warp",
    name: "Reverse Warp",
    emoji: "🌀",
    ages: "8–10",
    tier: "pro",
    difficulty: "Hard",
    stars: 3,
    skill: "Cognitive flexibility & mental manipulation",
    story:
      "Your dragon pal must get home through the warp gate by retracing its footsteps backwards!",
    howTo: [
      { icon: "👣", text: "Watch the path light up, step by step." },
      { icon: "🔄", text: "Tap the stones in REVERSE order: last one first." },
      { icon: "🌀", text: "Longer paths earn huge points!" },
    ],
    levels: STANDARD,
    scoreFormula: "(Path length² × 100) + Perfect round bonus 100",
    movesLabel: "Paths",
    color: "#5b3fd9",
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}
