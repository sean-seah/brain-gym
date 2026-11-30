// 6. Reverse Warp (Ages 8–10, Hard): cognitive flexibility & mental manipulation.
// A trail of 3–6 stones lights up; the child taps it back in REVERSE order.
// Score per path = length² × 100, +100 if solved on the first try.
import { useState } from "react";
import { gameById } from "./catalog";
import { GameFrame, IntroCard, ResultCard } from "./engine/GameFrame";
import { useTimers } from "./engine/hooks";
import { sfx } from "./engine/sound";
import { randomInt } from "./pals";
import { useSaveScore } from "./useSaveScore";

const SIZE = 4;
const ROUNDS = 8;
const MIN_LEN = 3;
const MAX_LEN = 6;
const STEP_MS = 650;
const LEAD_MS = 500;
const PERFECT_BONUS = 100;

function neighbours(n: number) {
  const r = Math.floor(n / SIZE);
  const c = n % SIZE;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE)
        out.push(rr * SIZE + cc);
    }
  return out;
}

/** Random walk through neighbouring stones without revisiting. */
function makePath(len: number): number[] {
  for (;;) {
    const path = [randomInt(SIZE * SIZE)];
    while (path.length < len) {
      const options = neighbours(path[path.length - 1]).filter(
        (n) => !path.includes(n),
      );
      if (!options.length) break;
      path.push(options[randomInt(options.length)]);
    }
    if (path.length === len) return path;
  }
}

type Phase = "intro" | "show" | "input" | "retry" | "success" | "fail" | "done";

interface Tally {
  total: number;
  cleared: number;
  perfect: number;
  longest: number;
  last: number;
}
const freshTally: Tally = {
  total: 0,
  cleared: 0,
  perfect: 0,
  longest: 0,
  last: 0,
};

export function ReverseWarp() {
  const game = gameById("reverse-warp")!;
  const [phase, setPhase] = useState<Phase>("intro");
  const [roundNo, setRoundNo] = useState(0);
  const [len, setLen] = useState(MIN_LEN);
  const [path, setPath] = useState<number[]>([]);
  const [attempt, setAttempt] = useState(1);
  const [trail, setTrail] = useState<number[]>([]);
  const [progress, setProgress] = useState(0);
  const [wrongAt, setWrongAt] = useState<number | null>(null);
  const [sessionStart, setSessionStart] = useState(0);
  const [tally, setTally] = useState<Tally>(freshTally);
  const [result, setResult] = useState<(Tally & { seconds: number }) | null>(
    null,
  );
  const { later, clearAll } = useTimers();
  const { saveState, save, reset } = useSaveScore();

  function showPath(p: number[]) {
    setPhase("show");
    setTrail([]);
    setProgress(0);
    setWrongAt(null);
    p.forEach((_, k) =>
      later(
        () => {
          setTrail(p.slice(0, k + 1));
          sfx.note(k);
        },
        LEAD_MS + k * STEP_MS,
      ),
    );
    later(
      () => {
        setTrail([]);
        setPhase("input");
      },
      LEAD_MS + p.length * STEP_MS + 250,
    );
  }

  function startRound(n: number, length: number) {
    const p = makePath(length);
    setRoundNo(n);
    setLen(length);
    setPath(p);
    setAttempt(1);
    showPath(p);
  }

  function start() {
    clearAll();
    reset();
    setTally(freshTally);
    setResult(null);
    setSessionStart(Date.now());
    startRound(0, MIN_LEN);
  }

  function finish(final: Tally) {
    clearAll();
    const seconds = Math.max(1, Math.round((Date.now() - sessionStart) / 1000));
    setResult({ ...final, seconds });
    setPhase("done");
    sfx.win();
    save({
      game: "reverse-warp",
      level: "standard",
      score: final.total,
      moves: final.cleared,
      durationSec: seconds,
    });
  }

  function next(final: Tally, nextLen: number, pause: number) {
    setTally(final);
    later(
      () =>
        roundNo + 1 >= ROUNDS
          ? finish(final)
          : startRound(roundNo + 1, nextLen),
      pause,
    );
  }

  function tap(stone: number) {
    if (phase !== "input") return;
    const expected = path[path.length - 1 - progress];
    if (stone === expected) {
      sfx.note(path.length - 1 - progress);
      const p = progress + 1;
      setProgress(p);
      if (p < path.length) return;
      const points = len * len * 100 + (attempt === 1 ? PERFECT_BONUS : 0);
      sfx.good();
      setPhase("success");
      next(
        {
          total: tally.total + points,
          cleared: tally.cleared + 1,
          perfect: tally.perfect + (attempt === 1 ? 1 : 0),
          longest: Math.max(tally.longest, len),
          last: points,
        },
        Math.min(MAX_LEN, len + 1),
        1400,
      );
      return;
    }
    sfx.bad();
    setWrongAt(stone);
    if (attempt === 1) {
      setPhase("retry");
      setAttempt(2);
      later(() => showPath(path), 1300);
    } else {
      setPhase("fail");
      next({ ...tally, last: 0 }, Math.max(MIN_LEN, len - 1), 1600);
    }
  }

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
          title={`🌀 ${result.cleared} of ${ROUNDS} warps completed!`}
          score={result.total}
          seconds={result.seconds}
          breakdown={[
            {
              label: "Paths completed",
              value: `${result.cleared} / ${ROUNDS}`,
            },
            { label: "Longest reverse path", value: result.longest || "–" },
            {
              label: `Perfect first tries (${result.perfect} × ${PERFECT_BONUS})`,
              value: `+${result.perfect * PERFECT_BONUS}`,
            },
          ]}
          saveState={saveState}
          level="standard"
          onAgain={start}
        />
      </GameFrame>
    );

  const tappedStones = path.slice(path.length - progress).reverse(); // in the order tapped
  const call =
    phase === "show"
      ? attempt === 2
        ? "👣 Watch again carefully…"
        : `👣 Watch the ${len}-step path…`
      : phase === "input"
        ? `🔄 Now tap it BACKWARDS: step ${progress + 1} of ${len}`
        : phase === "retry"
          ? "Oops! You get one more look."
          : phase === "success"
            ? `🌀 Warp open! +${tally.last}`
            : "That path got away. Let's try a shorter one!";

  return (
    <GameFrame game={game}>
      <div className="hud">
        <span>
          Round{" "}
          <b>
            {roundNo + 1}/{ROUNDS}
          </b>
        </span>
        <span>
          Path length <b>{len}</b>
        </span>
        <span>
          Score <b>{tally.total}</b>
        </span>
      </div>
      <p className={`call ${phase}`}>{call}</p>

      <div className="board warp-board">
        {Array.from({ length: SIZE * SIZE }, (_, n) => {
          const trailIdx = trail.indexOf(n);
          const tapIdx = tappedStones.indexOf(n);
          const isHero = phase === "show" && trail[trail.length - 1] === n;
          const isGate = phase === "success" && n === path[0];
          const cls = [
            "stone",
            trailIdx >= 0 ? "trail" : "",
            tapIdx >= 0 ? "tapped" : "",
            wrongAt === n ? "wrong" : "",
            phase === "fail" && path.includes(n) ? "answer" : "",
          ].join(" ");
          return (
            <button
              key={n}
              className={cls}
              onClick={() => tap(n)}
              disabled={phase !== "input"}
              aria-label={`Stone ${n + 1}`}
            >
              {isHero
                ? "🐉"
                : isGate
                  ? "🌀"
                  : tapIdx >= 0
                    ? tapIdx + 1
                    : trailIdx >= 0
                      ? "👣"
                      : ""}
            </button>
          );
        })}
      </div>
    </GameFrame>
  );
}
