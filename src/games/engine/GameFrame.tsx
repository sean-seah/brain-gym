import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { SaveStatus, type SaveState } from "../../components/SaveStatus";
import { getMyBest, type ScoreEntry } from "../../lib/scores";
import { formatDuration, type GameInfo } from "../catalog";

export function GameFrame({
  game,
  children,
}: {
  game: GameInfo;
  children: ReactNode;
}) {
  return (
    <section className="game" style={{ "--game": game.color } as CSSProperties}>
      <div className="game-head">
        <Link to="/" className="back">
          ← All games
        </Link>
        <h1>
          <span className="game-badge">{game.emoji}</span> {game.name}
        </h1>
        <div className="chips">
          <span className="tag">Ages {game.ages}</span>
          <span className="tag">
            {"★".repeat(game.stars)}
            {"☆".repeat(3 - game.stars)} {game.difficulty}
          </span>
          <span className="tag">🧠 {game.skill}</span>
        </div>
      </div>
      {children}
    </section>
  );
}

export function IntroCard({
  game,
  level,
  onLevel,
  onStart,
}: {
  game: GameInfo;
  level?: string;
  onLevel?: (level: string) => void;
  onStart: () => void;
}) {
  return (
    <div className="card intro">
      <p className="story">{game.story}</p>
      <ol className="howto">
        {game.howTo.map((step, i) => (
          <li key={i}>
            <span className="howto-icon">{step.icon}</span>
            <span>{step.text}</span>
          </li>
        ))}
      </ol>
      {game.levels.length > 1 && onLevel && (
        <div className="level-picker" role="group" aria-label="Board size">
          {game.levels.map((l) => (
            <button
              key={l.id}
              className={l.id === level ? "chip active" : "chip"}
              onClick={() => onLevel(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
      <button className="btn primary big" onClick={onStart} autoFocus>
        ▶ Start
      </button>
      <p className="formula">Score = {game.scoreFormula}</p>
    </div>
  );
}

export interface BreakdownLine {
  label: string;
  value: string | number;
}

export function ResultCard({
  game,
  title,
  score,
  seconds,
  breakdown,
  saveState,
  level,
  onAgain,
}: {
  game: GameInfo;
  title: string;
  score: number;
  seconds: number;
  breakdown: BreakdownLine[];
  saveState: SaveState;
  level: string;
  onAgain: () => void;
}) {
  return (
    <div className="card result">
      <Confetti />
      <h2>{title}</h2>
      <p className="big-score">
        {score} <small>points</small>
      </p>
      <ul className="breakdown">
        {breakdown.map((b) => (
          <li key={b.label}>
            <span>{b.label}</span>
            <b>{b.value}</b>
          </li>
        ))}
        <li>
          <span>Time played</span>
          <b>{formatDuration(seconds)}</b>
        </li>
      </ul>
      <SaveStatus state={saveState} />
      {/* Remount after saving so the list includes this run */}
      <BestRuns key={saveState === "saved" ? "after" : "before"} game={game} />
      <div className="row">
        <button className="btn primary big" onClick={onAgain} autoFocus>
          🔁 Play again
        </button>
        <Link
          className="btn ghost big"
          to={`/leaderboard?game=${game.id}&level=${level}`}
        >
          🏆 Leaderboard
        </Link>
      </div>
    </div>
  );
}

/** "Your Best Runs": the player's top 3 scores for one game. */
export function BestRuns({
  game,
  compact = false,
}: {
  game: GameInfo;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const [runs, setRuns] = useState<ScoreEntry[] | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getMyBest(user.uid, game.id)
      .then((r) => {
        if (!cancelled) setRuns(r);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setRuns([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user, game.id]);

  return (
    <div className={compact ? "best-runs compact" : "best-runs"}>
      <h3>⭐ Your Best Runs</h3>
      {runs === null && <div className="spinner small" aria-label="Loading" />}
      {runs && runs.length === 0 && (
        <p className="muted">No runs yet. This could be your first!</p>
      )}
      {runs && runs.length > 0 && (
        <ol>
          {runs.map((r, i) => (
            <li key={r.id}>
              <span className="medal">{["🥇", "🥈", "🥉"][i]}</span>
              <b>{r.score}</b>
              <span className="muted">
                {game.levels.length > 1 ? `${r.level} · ` : ""}
                {r.createdAt?.toLocaleDateString() ?? "today"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const CONFETTI_COLORS = [
  "#ff8f1f",
  "#12b5a6",
  "#8e44ec",
  "#0091e6",
  "#e8458b",
  "#ffd23f",
];

export function Confetti({ pieces = 28 }: { pieces?: number }) {
  const [bits] = useState(() =>
    Array.from({ length: pieces }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.4,
      duration: 1.2 + Math.random() * 1.2,
      rotate: Math.random() * 360,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    })),
  );
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            left: `${b.left}%`,
            background: b.color,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
            transform: `rotate(${b.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/** Horizontal time bar: `fraction` from 1 (full) to 0 (empty). */
export function TimeBar({
  fraction,
  label,
}: {
  fraction: number;
  label?: string;
}) {
  const f = Math.max(0, Math.min(1, fraction));
  return (
    <div
      className="timebar"
      role="progressbar"
      aria-valuenow={Math.round(f * 100)}
      aria-label={label ?? "Time left"}
    >
      <div
        className={f < 0.25 ? "timebar-fill low" : "timebar-fill"}
        style={{ transform: `scaleX(${f})` }}
      />
    </div>
  );
}
