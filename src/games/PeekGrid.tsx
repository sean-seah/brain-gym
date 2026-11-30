// 1. Digi-Peek Grid (Ages 5–7, Easy): spatial recall & visual scanning.
// All tiles show for 3 s, flip back into eggs, then the child matches pairs
// before a gentle timer runs out.
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { gameById } from "./catalog";
import {
  GameFrame,
  IntroCard,
  ResultCard,
  TimeBar,
  type BreakdownLine,
} from "./engine/GameFrame";
import { useLatest, useTicker, useTimers } from "./engine/hooks";
import { sfx } from "./engine/sound";
import { PALS, pickDistinct, shuffle } from "./pals";
import { useSaveScore } from "./useSaveScore";

const LEVELS = {
  "3x3": {
    cols: 3,
    cells: 9,
    pairs: 4,
    starCell: 4,
    limitSec: 60,
    targetSec: 30,
  },
  "4x3": {
    cols: 4,
    cells: 12,
    pairs: 6,
    starCell: -1,
    limitSec: 90,
    targetSec: 45,
  },
} as const;
type LevelId = keyof typeof LEVELS;
type Config = (typeof LEVELS)[LevelId];

const PEEK_MS = 3000;
const MISMATCH_MS = 900;
const TIME_BONUS = 200;
const WRONG_PENALTY = 10;

interface Tile {
  face: string;
  matched: boolean;
}
type Cell = Tile | null; // null = the fixed star tile in the 3×3 centre

function buildCells(cfg: Config): Cell[] {
  const faces = pickDistinct(PALS, cfg.pairs).map((p) => p.face);
  const deck = shuffle([...faces, ...faces]).map((face) => ({
    face,
    matched: false,
  }));
  const cells: Cell[] = [];
  for (let i = 0; i < cfg.cells; i++)
    cells.push(i === cfg.starCell ? null : deck.shift()!);
  return cells;
}

type Phase = "intro" | "peek" | "play" | "done";

interface Result {
  score: number;
  seconds: number;
  pairs: number;
  bonus: number;
  wrong: number;
  allDone: boolean;
}

export function PeekGrid() {
  const game = gameById("peek-grid")!;
  const [params, setParams] = useSearchParams();
  const requested = params.get("level") ?? "";
  const level: LevelId = requested in LEVELS ? (requested as LevelId) : "3x3";
  return (
    <GameFrame game={game}>
      <PeekBoard
        key={level}
        level={level}
        onLevel={(l) => setParams({ level: l })}
      />
    </GameFrame>
  );
}

function PeekBoard({
  level,
  onLevel,
}: {
  level: LevelId;
  onLevel: (l: string) => void;
}) {
  const game = gameById("peek-grid")!;
  const cfg = LEVELS[level];
  const [phase, setPhase] = useState<Phase>("intro");
  const [cells, setCells] = useState<Cell[]>(() => buildCells(cfg));
  const [open, setOpen] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [flips, setFlips] = useState(0);
  const [sparkle, setSparkle] = useState<number[]>([]);
  const [peekStart, setPeekStart] = useState(0);
  const [playStart, setPlayStart] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const { later, clearAll } = useTimers();
  const now = useTicker(phase === "peek" || phase === "play");
  const { saveState, save, reset } = useSaveScore();

  const matchedPairs = (list: Cell[]) =>
    list.filter((c) => c?.matched).length / 2;

  function finish(final: { cells: Cell[]; wrong: number; flips: number }) {
    clearAll();
    const seconds = Math.min(
      cfg.limitSec,
      Math.max(1, Math.round((Date.now() - playStart) / 1000)),
    );
    const pairs = matchedPairs(final.cells);
    const allDone = pairs === cfg.pairs;
    const bonus = allDone && seconds <= cfg.targetSec ? TIME_BONUS : 0;
    const score = Math.max(
      0,
      pairs * 100 + bonus - final.wrong * WRONG_PENALTY,
    );
    setResult({ score, seconds, pairs, bonus, wrong: final.wrong, allDone });
    setPhase("done");
    if (allDone) sfx.win();
    save({
      game: "peek-grid",
      level,
      score,
      moves: final.flips,
      durationSec: seconds,
    });
  }
  const finishRef = useLatest(() => finish({ cells, wrong, flips }));

  function start() {
    clearAll();
    reset();
    setCells(buildCells(cfg));
    setOpen([]);
    setLocked(false);
    setWrong(0);
    setFlips(0);
    setResult(null);
    setPeekStart(Date.now());
    setPhase("peek");
    later(() => {
      setPhase("play");
      setPlayStart(Date.now());
      later(() => finishRef.current(), cfg.limitSec * 1000);
    }, PEEK_MS);
  }

  function flip(i: number) {
    const cell = cells[i];
    if (phase !== "play" || locked || !cell || cell.matched || open.includes(i))
      return;
    sfx.flip();
    if (open.length === 0) {
      setOpen([i]);
      return;
    }
    const first = open[0];
    const nextFlips = flips + 1;
    setFlips(nextFlips);
    setOpen([first, i]);

    if (cells[first]!.face === cell.face) {
      const next = cells.map((c, k) =>
        c && (k === first || k === i) ? { ...c, matched: true } : c,
      );
      setCells(next);
      setOpen([]);
      setSparkle([first, i]);
      later(() => setSparkle([]), 700);
      sfx.good();
      if (matchedPairs(next) === cfg.pairs)
        later(() => finish({ cells: next, wrong, flips: nextFlips }), 500);
    } else {
      setWrong(wrong + 1);
      setLocked(true);
      sfx.bad();
      later(() => {
        setOpen([]);
        setLocked(false);
      }, MISMATCH_MS);
    }
  }

  if (phase === "intro")
    return (
      <IntroCard game={game} level={level} onLevel={onLevel} onStart={start} />
    );

  if (phase === "done" && result) {
    const breakdown: BreakdownLine[] = [
      {
        label: `Pairs found (${result.pairs} × 100)`,
        value: `+${result.pairs * 100}`,
      },
      {
        label: `Time bonus (finish within ${cfg.targetSec}s)`,
        value: result.bonus ? `+${result.bonus}` : "–",
      },
      {
        label: `Wrong flips (${result.wrong} × ${WRONG_PENALTY})`,
        value: result.wrong ? `−${result.wrong * WRONG_PENALTY}` : "0",
      },
    ];
    return (
      <ResultCard
        game={game}
        title={
          result.allDone ? "🎉 All pals found!" : "⏰ Time's up! Great try!"
        }
        score={result.score}
        seconds={result.seconds}
        breakdown={breakdown}
        saveState={saveState}
        level={level}
        onAgain={start}
      />
    );
  }

  const peekLeft = Math.max(0, PEEK_MS - (now - peekStart));
  const timeLeft = Math.max(0, cfg.limitSec * 1000 - (now - playStart));

  return (
    <>
      <div className="hud">
        {phase === "peek" ? (
          <span className="hud-call">
            👀 Look carefully… {Math.ceil(peekLeft / 1000)}
          </span>
        ) : (
          <>
            <span>
              Pairs{" "}
              <b>
                {matchedPairs(cells)}/{cfg.pairs}
              </b>
            </span>
            <span>
              Wrong flips <b>{wrong}</b>
            </span>
            <span>
              ⏱ <b>{Math.ceil(timeLeft / 1000)}s</b>
            </span>
          </>
        )}
      </div>
      <TimeBar
        fraction={
          phase === "peek"
            ? peekLeft / PEEK_MS
            : timeLeft / (cfg.limitSec * 1000)
        }
      />

      <div
        className="board peek-board"
        style={{ gridTemplateColumns: `repeat(${cfg.cols}, 1fr)` }}
      >
        {cells.map((cell, i) => {
          if (!cell)
            return (
              <div key={i} className="tile star-tile" aria-hidden="true">
                ⭐
              </div>
            );
          const faceUp = phase === "peek" || cell.matched || open.includes(i);
          return (
            <button
              key={i}
              className={`tile flip ${faceUp ? "up" : ""} ${cell.matched ? "matched" : ""} ${sparkle.includes(i) ? "sparkle" : ""}`}
              onClick={() => flip(i)}
              aria-label={faceUp ? `Pal ${cell.face}` : "Hidden egg"}
              disabled={phase !== "play" || cell.matched}
            >
              <span className="tile-inner">
                <span className="tile-face tile-back">🥚</span>
                <span className="tile-face tile-front">{cell.face}</span>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
