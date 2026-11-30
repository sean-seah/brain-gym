// 2. Evolve Chain (Ages 6–8, Easy–Medium): sequential working memory.
// Crystals light up in order; the child repeats the order. Each finished chain
// adds one step (and evolves the pal). A mistake gently resets to 3 steps.
// The session gives 60 seconds of *tapping* time (watching doesn't count).
import { useState, type CSSProperties } from "react";
import { gameById } from "./catalog";
import { GameFrame, IntroCard, ResultCard, TimeBar } from "./engine/GameFrame";
import { useLatest, useTicker, useTimers } from "./engine/hooks";
import { sfx } from "./engine/sound";
import { EVOLUTION, randomInt } from "./pals";
import { useSaveScore } from "./useSaveScore";

const PADS = [
  { face: "🐶", color: "#ff5d73" },
  { face: "🐱", color: "#ffb627" },
  { face: "🐸", color: "#3ecf6e" },
  { face: "🐟", color: "#2d9cff" },
  { face: "🐙", color: "#a463f2" },
  { face: "🦕", color: "#ff7ac6" },
];
const SESSION_MS = 60_000;
const START_LEN = 3;
const MAX_LEN = 12;
const LIGHT_MS = 550;
const GAP_MS = 250;
const LEAD_MS = 600;

function randomPad(except?: number) {
  let p = randomInt(PADS.length);
  while (p === except) p = randomInt(PADS.length);
  return p;
}
function newSequence(len: number) {
  const seq: number[] = [];
  for (let i = 0; i < len; i++) seq.push(randomPad(seq[i - 1]));
  return seq;
}

type Phase = "intro" | "show" | "input" | "success" | "oops" | "done";

interface Stats {
  longest: number;
  speed: number;
  chains: number;
}

export function EvolveChain() {
  const game = gameById("evolve-chain")!;
  const [phase, setPhase] = useState<Phase>("intro");
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  const [stats, setStats] = useState<Stats>({
    longest: 0,
    speed: 0,
    chains: 0,
  });
  const [usedMs, setUsedMs] = useState(0);
  const [inputStart, setInputStart] = useState(0);
  const [sessionStart, setSessionStart] = useState(0);
  const [timeUpId, setTimeUpId] = useState<number | undefined>(undefined);
  const [result, setResult] = useState<
    (Stats & { score: number; seconds: number }) | null
  >(null);
  const { later, cancel, clearAll } = useTimers();
  const now = useTicker(phase === "input", 150);
  const { saveState, save, reset } = useSaveScore();

  function finish(final: Stats) {
    clearAll();
    setLit(null);
    const score = final.longest * 150 + final.speed;
    const seconds = Math.max(1, Math.round((Date.now() - sessionStart) / 1000));
    setResult({ ...final, score, seconds });
    setPhase("done");
    sfx.win();
    save({
      game: "evolve-chain",
      level: "standard",
      score,
      moves: final.chains,
      durationSec: seconds,
    });
  }
  const finishRef = useLatest(() => finish(stats));

  function play(sequence: number[], budgetUsed: number) {
    setSeq(sequence);
    setPhase("show");
    sequence.forEach((pad, k) => {
      const t = LEAD_MS + k * (LIGHT_MS + GAP_MS);
      later(() => {
        setLit(pad);
        sfx.note(pad);
      }, t);
      later(() => setLit(null), t + LIGHT_MS);
    });
    later(
      () => {
        setPhase("input");
        setPos(0);
        setInputStart(Date.now());
        setTimeUpId(later(() => finishRef.current(), SESSION_MS - budgetUsed));
      },
      LEAD_MS + sequence.length * (LIGHT_MS + GAP_MS),
    );
  }

  function start() {
    clearAll();
    reset();
    setStats({ longest: 0, speed: 0, chains: 0 });
    setUsedMs(0);
    setSessionStart(Date.now());
    setResult(null);
    play(newSequence(START_LEN), 0);
  }

  function tap(pad: number) {
    if (phase !== "input") return;
    setLit(pad);
    later(() => setLit((l) => (l === pad ? null : l)), 220);
    sfx.note(pad);

    const ms = Date.now() - inputStart;
    if (seq[pos] !== pad) {
      cancel(timeUpId);
      const used = usedMs + ms;
      setUsedMs(used);
      sfx.bad();
      setPhase("oops");
      if (used >= SESSION_MS) return later(() => finish(stats), 900);
      later(() => play(newSequence(START_LEN), used), 1300);
      return;
    }
    if (pos + 1 < seq.length) {
      setPos(pos + 1);
      return;
    }

    // Chain complete!
    cancel(timeUpId);
    const used = usedMs + ms;
    setUsedMs(used);
    const avgSecPerStep = ms / seq.length / 1000;
    const bonus = Math.max(0, Math.round(50 - 25 * avgSecPerStep));
    const next: Stats = {
      longest: Math.max(stats.longest, seq.length),
      speed: stats.speed + bonus,
      chains: stats.chains + 1,
    };
    setStats(next);
    sfx.good();
    setPhase("success");
    if (used >= SESSION_MS) return later(() => finish(next), 900);
    const nextSeq =
      seq.length >= MAX_LEN
        ? newSequence(MAX_LEN)
        : [...seq, randomPad(seq[seq.length - 1])];
    later(() => play(nextSeq, used), 1100);
  }

  if (phase === "intro")
    return (
      <GameFrame game={game}>
        <IntroCard game={game} onStart={start} />
      </GameFrame>
    );

  if (phase === "done" && result) {
    return (
      <GameFrame game={game}>
        <ResultCard
          game={game}
          title={`🐉 Longest chain: ${result.longest}!`}
          score={result.score}
          seconds={result.seconds}
          breakdown={[
            {
              label: `Longest chain (${result.longest} × 150)`,
              value: `+${result.longest * 150}`,
            },
            {
              label: `Speed bonus (${result.chains} chains)`,
              value: `+${result.speed}`,
            },
          ]}
          saveState={saveState}
          level="standard"
          onAgain={start}
        />
      </GameFrame>
    );
  }

  const inputElapsed = phase === "input" ? Math.max(0, now - inputStart) : 0;
  const timeLeft = Math.max(0, SESSION_MS - usedMs - inputElapsed);
  const completed = seq.length - START_LEN + (phase === "success" ? 1 : 0);
  const stage =
    EVOLUTION[Math.max(0, Math.min(EVOLUTION.length - 1, completed))];

  const call =
    phase === "show"
      ? "✨ Watch the crystals…"
      : phase === "input"
        ? `👆 Your turn! Step ${pos + 1} of ${seq.length}`
        : phase === "success"
          ? "🎉 Perfect! Your pal is growing!"
          : "💫 Oops! Let's start a new chain.";

  return (
    <GameFrame game={game}>
      <div className="hud">
        <span>
          Chain <b>{seq.length}</b>
        </span>
        <span>
          Longest <b>{stats.longest}</b>
        </span>
        <span>
          ⏱ <b>{Math.ceil(timeLeft / 1000)}s</b>
        </span>
      </div>
      <TimeBar fraction={timeLeft / SESSION_MS} label="Tapping time left" />

      <div className="evolve-stage">
        <div
          className={`evolve-pal ${phase === "success" ? "grow" : ""} ${phase === "oops" ? "shrink" : ""}`}
        >
          {stage.face}
        </div>
        <div className="evolve-track" aria-label={`Stage: ${stage.label}`}>
          {EVOLUTION.map((s, i) => (
            <span
              key={s.label}
              className={i <= completed ? "on" : ""}
              title={s.label}
            >
              {s.face}
            </span>
          ))}
        </div>
      </div>

      <p className={`call ${phase}`}>{call}</p>

      <div className="pads">
        {PADS.map((p, i) => (
          <button
            key={i}
            className={`pad ${lit === i ? "lit" : ""}`}
            style={{ "--pad": p.color } as CSSProperties}
            onClick={() => tap(i)}
            disabled={phase !== "input"}
            aria-label={`Crystal ${i + 1}`}
          >
            {p.face}
          </button>
        ))}
      </div>
    </GameFrame>
  );
}
