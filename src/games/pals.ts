// "Pixel Pals": the original cast used across every game.
// Each pal has a base form and an evolved form (used by Spot the Swap and as
// look-alike decoys in Digi-Distractor).
export interface Pal {
  id: string;
  name: string;
  face: string;
  evolved: string;
}

export const PALS: Pal[] = [
  { id: "drako", name: "Drako", face: "🦎", evolved: "🐉" },
  { id: "pupo", name: "Pupo", face: "🐶", evolved: "🐺" },
  { id: "miko", name: "Miko", face: "🐱", evolved: "🐯" },
  { id: "pipi", name: "Pipi", face: "🐥", evolved: "🦅" },
  { id: "froggo", name: "Froggo", face: "🐸", evolved: "🐊" },
  { id: "bunbun", name: "Bunbun", face: "🐰", evolved: "🦄" },
  { id: "finn", name: "Finn", face: "🐟", evolved: "🦈" },
  { id: "wiggle", name: "Wiggle", face: "🐛", evolved: "🦋" },
  { id: "inky", name: "Inky", face: "🐙", evolved: "🦑" },
  { id: "dino", name: "Dino", face: "🦕", evolved: "🦖" },
  { id: "hoot", name: "Hoot", face: "🐣", evolved: "🦉" },
  { id: "piggy", name: "Piggy", face: "🐷", evolved: "🐗" },
];

/** Evolve Chain growth stages, from egg to legend. */
export const EVOLUTION = [
  { face: "🥚", label: "Egg" },
  { face: "🐣", label: "Hatchling" },
  { face: "🦎", label: "Rookie" },
  { face: "🦖", label: "Champion" },
  { face: "🐉", label: "Legend" },
];

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pickDistinct = <T>(items: readonly T[], n: number): T[] =>
  shuffle(items).slice(0, n);

export const randomInt = (maxExclusive: number) =>
  Math.floor(Math.random() * maxExclusive);
