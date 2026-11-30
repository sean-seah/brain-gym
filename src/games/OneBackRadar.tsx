// 4. 1-Back Radar (Ages 7–10, Medium): working-memory updating & impulse control.
// A pal appears every 2 s for 45 s. Tap MATCH only when it is the same as the
// pal immediately before it. Score = hits × 100 − false taps × 50.
import { useEffect, useState } from "react";
import { gameById } from "./catalog";
import { GameFrame, IntroCard, ResultCard, TimeBar } from "./engine/GameFrame";
import { useLatest, useTicker, useTimers } from "./engine/hooks";
import { sfx } from "./engine/sound";
import { PALS, randomInt } from "./pals";
import { useSaveScore } from "./useSaveScore";

const DURATION_MS = 45_000;
const INTERVAL_MS = 2000;
const CARD_COUNT = DURATION_MS / INTERVAL_MS + 1; // 23 cards: t = 0, 2, … 44 s
const MATCH_CHANCE = 0.3;
const COUNTDOWN = 3;
const FACES = PALS.slice(0, 8).map((p) => p.face);

function makeSequence(): string[] {
  const seq = [FACES[randomInt(FACES.length)]];
  for (let k = 1; k < CARD_COUNT; k++) {
    if (Math.random() < MATCH_CHANCE) seq.push(seq[k - 1]);
    else {
      let f = FACES[randomInt(FACES.length)];
      while (f === seq[k - 1]) f = FACES[randomInt(FACES.length)];
      seq.push(f);
    }
  }
  return seq;
}

type Phase = "intro" | "countdown" | "run" | "done";
type Flash = "hit" | "false" | "miss" | null;

interface Run {
  idx: number;
  tapped: boolean;
  hits: number;
  falseTaps: number;
  misses: number;
  flash: Flash;
  flashId: number;
}
const freshRun: Run = {
  idx: 0,
  tapped: false,
  hits: 0,
  falseTaps: 0,
  misses: 0,
  flash: null,
  flashId: 0,
};

export function OneBackRadar() {
  const game = gameById("one-back")!;
  const [phase, setPhase] = useState<Phase>("intro");
  const [seq, setSeq] = useState<string[]>([]);
  const [run, setRun] = useState<Run>(freshRun);
  const [countFrom, setCountFrom] = useState(0);
  const [runStart, setRunStart] = useState(0);
  const [result, setResult] = useState<{
    score: number;
    hits: number;
    falseTaps: number;
    misses: number;
  } | null>(null);
  const { later, clearAll } = useTimers();
  const now = useTicker(phase === "countdown" || phase === "run", 150);
  const { saveState, save, reset } = useSaveScore();

  const isMatch = (idx: number) => idx > 0 && seq[idx] === seq[idx - 1];

  function finish(final: Run) {
    clearAll();
    const score = Math.max(0, final.hits * 100 - final.falseTaps * 50);
    setResult({
      score,
      hits: final.hits,
      falseTaps: final.falseTaps,
      misses: final.misses,
    });
    setPhase("done");
    sfx.win();
    save({
      game: "one-back",
      level: "standard",
      score,
      moves: final.hits,
      durationSec: DURATION_MS / 1000,
    });
  }
  const finishRef = useLatest(() => finish(run));

  function advance(sequence: string[]) {
    setRun((r) => {
      const missed =
        r.idx > 0 && sequence[r.idx] === sequence[r.idx - 1] && !r.tapped;
      return {
        ...r,
        idx: r.idx + 1,
        tapped: false,
        misses: r.misses + (missed ? 1 : 0),
        flash: missed ? "miss" : null,
        flashId: r.flashId + 1,
      };
    });
  }

  function start() {
    clearAll();
    reset();
    const s = makeSequence();
    setSeq(s);
    setRun(freshRun);
    setResult(null);
    setCountFrom(Date.now());
    setPhase("countdown");
    later(() => {
      setPhase("run");
      setRunStart(Date.now());
      for (let k = 1; k < CARD_COUNT; k++)
        later(() => advance(s), k * INTERVAL_MS);
      later(() => finishRef.current(), DURATION_MS);
    }, COUNTDOWN * 1000);
  }

  function tapMatch() {
    if (phase !== "run" || run.tapped) return;
    const hit = isMatch(run.idx);
    if (hit) sfx.good();
    else sfx.bad();
    setRun({
      ...run,
      tapped: true,
      hits: run.hits + (hit ? 1 : 0),
      falseTaps: run.falseTaps + (hit ? 0 : 1),
      flash: hit ? "hit" : "false",
      flashId: run.flashId + 1,
    });
  }
  const tapRef = useLatest(tapMatch);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        tapRef.current();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tapRef]);

  if (phase === "intro")
    return (
      <GameFrame game={game}>
        <IntroCard game={game} onStart={start} />
      </GameFrame>
    );

  if (phase === "done" && result)
    return (
      <GameFrame game={game}>
        <ResultCard
          game={game}
          title={
            result.falseTaps === 0
              ? "📡 Super calm radar work!"
              : "📡 Radar sweep complete!"
          }
          score={result.score}
          seconds={DURATION_MS / 1000}
          breakdown={[
            {
              label: `Correct hits (${result.hits} × 100)`,
              value: `+${result.hits * 100}`,
            },
            {
              label: `False taps (${result.falseTaps} × 50)`,
              value: result.falseTaps ? `−${result.falseTaps * 50}` : "0",
            },
            { label: "Matches missed (no penalty)", value: result.misses },
          ]}
          saveState={saveState}
          level="standard"
          onAgain={start}
        />
      </GameFrame>
    );

  const countdownLeft = Math.ceil(
    Math.max(0, COUNTDOWN * 1000 - (now - countFrom)) / 1000,
  );
  const timeLeft = Math.max(
    0,
    DURATION_MS - (phase === "run" ? now - runStart : 0),
  );
  const flashText =
    run.flash === "hit"
      ? "✅ Match!"
      : run.flash === "false"
        ? "✋ Not a match"
        : run.flash === "miss"
          ? "👀 Missed one"
          : "";

  return (
    <GameFrame game={game}>
      <div className="hud">
        <span>
          Hits <b>{run.hits}</b>
        </span>
        <span>
          False taps <b>{run.falseTaps}</b>
        </span>
        <span>
          Score <b>{Math.max(0, run.hits * 100 - run.falseTaps * 50)}</b>
        </span>
        <span>
          ⏱ <b>{Math.ceil(timeLeft / 1000)}s</b>
        </span>
      </div>
      <TimeBar fraction={timeLeft / DURATION_MS} />

      <div className="radar-wrap">
        <div className="radar">
          <div className="radar-sweep" aria-hidden="true" />
          {run.flash && (
            <div
              className={`radar-ring ${run.flash}`}
              key={run.flashId}
              aria-hidden="true"
            />
          )}
          {phase === "countdown" ? (
            <span className="radar-count">{countdownLeft}</span>
          ) : (
            <span className="radar-card" key={run.idx} aria-live="polite">
              {seq[run.idx]}
            </span>
          )}
        </div>
        <p className="radar-flash" aria-live="polite">
          {flashText}
        </p>
        <button
          className="btn match-btn"
          onClick={tapMatch}
          disabled={phase !== "run" || run.tapped}
        >
          MATCH!
        </button>
        <p className="muted small">
          Tip: you can press Space instead of tapping.
        </p>
      </div>
    </GameFrame>
  );
}
