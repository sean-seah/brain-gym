import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SaveStatus } from "../components/SaveStatus";
import { formatDuration, gameById } from "./catalog";
import { useSaveScore } from "./useSaveScore";

const LEVELS: Record<string, { pairs: number; cols: number }> = {
  easy: { pairs: 6, cols: 4 },
  medium: { pairs: 8, cols: 4 },
  hard: { pairs: 12, cols: 6 },
};

const SYMBOLS = [
  "🍎",
  "🚀",
  "🎵",
  "🌙",
  "🐙",
  "⚽",
  "🌵",
  "🎲",
  "🦋",
  "🍩",
  "🔔",
  "🧩",
  "🐢",
  "🌈",
  "⚡",
  "🎈",
];
const MISMATCH_DELAY_MS = 800;

interface Card {
  id: number;
  symbol: string;
  matched: boolean;
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(pairs: number): Card[] {
  const symbols = shuffle(SYMBOLS).slice(0, pairs);
  return shuffle([...symbols, ...symbols]).map((symbol, id) => ({
    id,
    symbol,
    matched: false,
  }));
}

/** Higher is better: reward finishing, penalise extra moves and time. */
function computeScore(pairs: number, moves: number, seconds: number) {
  return Math.max(
    10,
    Math.round(pairs * 100 - (moves - pairs) * 15 - seconds * 2),
  );
}

export function MemoryMatch() {
  const info = gameById("memory-match")!;
  const [params, setParams] = useSearchParams();
  const requested = params.get("level") ?? "";
  const level = requested in LEVELS ? requested : "easy";

  return (
    <section className="game">
      <div className="game-head">
        <div>
          <Link to="/" className="muted back">
            ← All games
          </Link>
          <h1>
            {info.emoji} {info.name}
          </h1>
        </div>
        <div className="level-picker" role="group" aria-label="Difficulty">
          {info.levels.map((l) => (
            <button
              key={l.id}
              className={l.id === level ? "chip active" : "chip"}
              onClick={() => setParams({ level: l.id })}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      {/* key: switching level remounts the board with fresh state */}
      <MemoryBoard key={level} level={level} />
    </section>
  );
}

function MemoryBoard({ level }: { level: string }) {
  const { pairs, cols } = LEVELS[level];
  const [deck, setDeck] = useState<Card[]>(() => buildDeck(pairs));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [result, setResult] = useState<{
    score: number;
    seconds: number;
    moves: number;
  } | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const { saveState, save, reset: resetSave } = useSaveScore();

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  // Tick the on-screen timer while a game is in progress.
  const running = startedAt !== null && !result;
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [running]);

  function restart() {
    window.clearTimeout(timeoutRef.current);
    setDeck(buildDeck(pairs));
    setFlipped([]);
    setMoves(0);
    setLocked(false);
    setStartedAt(null);
    setResult(null);
    resetSave();
  }

  function flip(index: number) {
    if (locked || result) return;
    const card = deck[index];
    if (card.matched || flipped.includes(index)) return;

    const start = startedAt ?? Date.now();
    if (startedAt === null) {
      setStartedAt(start);
      setNow(start);
    }

    if (flipped.length === 0) {
      setFlipped([index]);
      return;
    }

    const first = flipped[0];
    const totalMoves = moves + 1;
    setFlipped([first, index]);
    setMoves(totalMoves);

    if (deck[first].symbol === card.symbol) {
      const next = deck.map((c, i) =>
        i === first || i === index ? { ...c, matched: true } : c,
      );
      setDeck(next);
      setFlipped([]);
      if (next.every((c) => c.matched)) {
        const seconds = Math.max(1, Math.round((Date.now() - start) / 1000));
        const score = computeScore(pairs, totalMoves, seconds);
        setResult({ score, seconds, moves: totalMoves });
        save({
          game: "memory-match",
          level,
          score,
          moves: totalMoves,
          durationSec: seconds,
        });
      }
    } else {
      setLocked(true);
      timeoutRef.current = window.setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, MISMATCH_DELAY_MS);
    }
  }

  const elapsed = result
    ? result.seconds
    : startedAt !== null
      ? Math.floor((now - startedAt) / 1000)
      : 0;
  const matchedPairs = deck.filter((c) => c.matched).length / 2;

  return (
    <>
      <div className="stats">
        <span>
          Pairs{" "}
          <b>
            {matchedPairs}/{pairs}
          </b>
        </span>
        <span>
          Moves <b>{moves}</b>
        </span>
        <span>
          Time <b>{formatDuration(elapsed)}</b>
        </span>
        <button className="btn small ghost" onClick={restart}>
          Restart
        </button>
      </div>

      <div
        className="board"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {deck.map((card, i) => {
          const faceUp = card.matched || flipped.includes(i);
          return (
            <button
              key={card.id}
              className={`tile ${faceUp ? "up" : ""} ${card.matched ? "matched" : ""}`}
              onClick={() => flip(i)}
              aria-label={faceUp ? card.symbol : "Hidden card"}
              disabled={card.matched}
            >
              <span className="tile-inner">
                <span className="tile-face tile-back">?</span>
                <span className="tile-face tile-front">{card.symbol}</span>
              </span>
            </button>
          );
        })}
      </div>

      {result && (
        <div className="card result">
          <h2>🎉 All pairs found!</h2>
          <p className="big-score">
            {result.score} <small>points</small>
          </p>
          <p className="muted">
            {result.moves} moves · {formatDuration(result.seconds)}
          </p>
          <SaveStatus state={saveState} />
          <div className="row">
            <button className="btn primary" onClick={restart}>
              Play again
            </button>
            <Link
              className="btn ghost"
              to={`/leaderboard?game=memory-match&level=${level}`}
            >
              View leaderboard
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
