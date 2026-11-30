// 5. Digi-Distractor (Ages 8–10, Hard): selective attention & interference filtering.
// Two target pals are shown; a 4×4 grid of targets and look-alike decoys is
// visible for 4 s, then hides. Tap every square that held a target.
import { useState } from "react";
import { gameById } from "./catalog";
import { GameFrame, IntroCard, ResultCard, TimeBar } from "./engine/GameFrame";
import { useTicker, useTimers } from "./engine/hooks";
import { sfx } from "./engine/sound";
import { PALS, pickDistinct, shuffle, type Pal } from "./pals";
import { useSaveScore } from "./useSaveScore";

const TARGETS_PER_BOARD = [4, 4, 5, 5, 6];
const PREVIEW_MS = 4000;
const MAX_DECOY_TAPS = 3;
const GRID = 16;

interface Board {
  targets: [Pal, Pal];
  cells: string[];
  isTarget: boolean[];
  targetCount: number;
}

function makeBoard(targetCount: number): Board {
  const [a, b] = pickDistinct(PALS, 2) as [Pal, Pal];
  const targetFaces = [
    ...Array<string>(Math.ceil(targetCount / 2)).fill(a.face),
    ...Array<string>(Math.floor(targetCount / 2)).fill(b.face),
  ];
  // Decoys: the targets' own evolved forms (look-alikes) plus other pals.
  const others = PALS.filter((p) => p !== a && p !== b).map((p) => p.face);
  const decoyPool = [a.evolved, b.evolved, a.evolved, b.evolved, ...others];
  const decoys = Array.from(
    { length: GRID - targetCount },
    () => decoyPool[Math.floor(Math.random() * decoyPool.length)],
  );
  const placed = shuffle([
    ...targetFaces.map((face) => ({ face, target: true })),
    ...decoys.map((face) => ({ face, target: false })),
  ]);
  return {
    targets: [a, b],
    cells: placed.map((p) => p.face),
    isTarget: placed.map((p) => p.target),
    targetCount,
  };
}

type Phase = "intro" | "preview" | "hunt" | "reveal" | "done";

interface Tally {
  total: number;
  targetsFound: number;
  cleanStreak: number;
  cleanSweeps: number;
  last: { points: number; clean: boolean } | null;
}
const freshTally: Tally = {
  total: 0,
  targetsFound: 0,
  cleanStreak: 0,
  cleanSweeps: 0,
  last: null,
};

export function DigiDistractor() {
  const game = gameById("distractor")!;
  const [phase, setPhase] = useState<Phase>("intro");
  const [boardNo, setBoardNo] = useState(0);
  const [board, setBoard] = useState<Board>(() =>
    makeBoard(TARGETS_PER_BOARD[0]),
  );
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [found, setFound] = useState(0);
  const [decoyTaps, setDecoyTaps] = useState(0);
  const [previewStart, setPreviewStart] = useState(0);
  const [sessionStart, setSessionStart] = useState(0);
  const [tally, setTally] = useState<Tally>(freshTally);
  const [result, setResult] = useState<(Tally & { seconds: number }) | null>(
    null,
  );
  const { later, clearAll } = useTimers();
  const now = useTicker(phase === "preview", 100);
  const { saveState, save, reset } = useSaveScore();

  function startBoard(n: number) {
    setBoardNo(n);
    setBoard(makeBoard(TARGETS_PER_BOARD[n]));
    setRevealed(Array(GRID).fill(false));
    setFound(0);
    setDecoyTaps(0);
    setPreviewStart(Date.now());
    setPhase("preview");
    later(() => setPhase("hunt"), PREVIEW_MS);
  }

  function start() {
    clearAll();
    reset();
    setTally(freshTally);
    setResult(null);
    setSessionStart(Date.now());
    startBoard(0);
  }

  function finish(final: Tally) {
    clearAll();
    const seconds = Math.max(1, Math.round((Date.now() - sessionStart) / 1000));
    setResult({ ...final, seconds });
    setPhase("done");
    sfx.win();
    save({
      game: "distractor",
      level: "standard",
      score: final.total,
      moves: final.targetsFound,
      durationSec: seconds,
    });
  }

  function endBoard(f: number, d: number) {
    const clean = f === board.targetCount && d === 0;
    const cleanStreak = clean ? tally.cleanStreak + 1 : 0;
    const points = f * 250 + (clean ? 500 + 100 * (cleanStreak - 1) : 0);
    const next: Tally = {
      total: tally.total + points,
      targetsFound: tally.targetsFound + f,
      cleanStreak,
      cleanSweeps: tally.cleanSweeps + (clean ? 1 : 0),
      last: { points, clean },
    };
    setTally(next);
    setPhase("reveal");
    if (clean) sfx.win();
    later(
      () =>
        boardNo + 1 >= TARGETS_PER_BOARD.length
          ? finish(next)
          : startBoard(boardNo + 1),
      2000,
    );
  }

  function tap(i: number) {
    if (phase !== "hunt" || revealed[i]) return;
    setRevealed(revealed.map((r, k) => r || k === i));
    if (board.isTarget[i]) {
      sfx.good();
      const f = found + 1;
      setFound(f);
      if (f === board.targetCount) endBoard(f, decoyTaps);
    } else {
      sfx.bad();
      const d = decoyTaps + 1;
      setDecoyTaps(d);
      if (d >= MAX_DECOY_TAPS) endBoard(found, d);
    }
  }

  if (phase === "intro")
    return (
      <GameFrame game={game}>
        <IntroCard game={game} onStart={start} />
      </GameFrame>
    );

  if (phase === "done" && result) {
    const totalTargets = TARGETS_PER_BOARD.reduce((a, b) => a + b, 0);
    return (
      <GameFrame game={game}>
        <ResultCard
          game={game}
          title={
            result.cleanSweeps === TARGETS_PER_BOARD.length
              ? "🎯 Perfect clean sweep!"
              : "🎯 Hunt complete!"
          }
          score={result.total}
          seconds={result.seconds}
          breakdown={[
            {
              label: `Targets found (${result.targetsFound}/${totalTargets} × 250)`,
              value: `+${result.targetsFound * 250}`,
            },
            {
              label: `Clean sweeps (${result.cleanSweeps}) + streak bonus`,
              value: `+${result.total - result.targetsFound * 250}`,
            },
          ]}
          saveState={saveState}
          level="standard"
          onAgain={start}
        />
      </GameFrame>
    );
  }

  const previewLeft = Math.max(0, PREVIEW_MS - (now - previewStart));
  const call =
    phase === "preview"
      ? "👀 Remember where your targets are!"
      : phase === "hunt"
        ? `👆 Tap the squares that hid a target (${found}/${board.targetCount})`
        : tally.last?.clean
          ? `✨ Clean sweep! +${tally.last.points}`
          : `Board done: +${tally.last?.points ?? 0}`;

  return (
    <GameFrame game={game}>
      <div className="hud">
        <span>
          Board{" "}
          <b>
            {boardNo + 1}/{TARGETS_PER_BOARD.length}
          </b>
        </span>
        <span>
          Score <b>{tally.total}</b>
        </span>
        <span>
          Decoy taps{" "}
          <b>
            {decoyTaps}/{MAX_DECOY_TAPS}
          </b>
        </span>
      </div>

      <div className="targets-bar">
        <span>Find:</span>
        {board.targets.map((t) => (
          <span key={t.id} className="target-chip" title={t.name}>
            {t.face}
          </span>
        ))}
      </div>
      {phase === "preview" && (
        <TimeBar
          fraction={previewLeft / PREVIEW_MS}
          label="Memorise time left"
        />
      )}
      <p className={`call ${phase}`}>{call}</p>

      <div className="board hunt-board">
        {board.cells.map((face, i) => {
          const show = phase === "preview" || phase === "reveal" || revealed[i];
          const target = board.isTarget[i];
          const cls = [
            "hunt-tile",
            show ? "shown" : "hidden",
            revealed[i] ? (target ? "hit" : "decoy") : "",
            phase === "reveal" && target && !revealed[i] ? "missed" : "",
          ].join(" ");
          return (
            <button
              key={i}
              className={cls}
              onClick={() => tap(i)}
              disabled={phase !== "hunt" || revealed[i]}
            >
              <span className="hunt-face">{show ? face : "?"}</span>
              {revealed[i] && (
                <span className="hunt-mark">{target ? "✅" : "❌"}</span>
              )}
            </button>
          );
        })}
      </div>

      {phase === "hunt" && (
        <div className="row">
          <button
            className="btn ghost"
            onClick={() => endBoard(found, decoyTaps)}
          >
            I can't remember more → next board
          </button>
        </div>
      )}
    </GameFrame>
  );
}
