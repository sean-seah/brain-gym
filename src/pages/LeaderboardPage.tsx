import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import {
  formatDuration,
  GAMES,
  gameById,
  type GameId,
  type GameInfo,
} from "../games/catalog";
import { getTopScores, type ScoreEntry } from "../lib/scores";

export function LeaderboardPage() {
  const [params, setParams] = useSearchParams();
  const game = gameById(params.get("game") ?? "") ?? GAMES[0];
  const level =
    game.levels.find((l) => l.id === params.get("level"))?.id ??
    game.levels[0].id;

  const select = (g: GameId, l?: string) =>
    setParams({ game: g, level: l ?? gameById(g)!.levels[0].id });

  return (
    <section>
      <h1>🏆 Leaderboard</h1>

      <div className="tabs wide" role="tablist">
        {GAMES.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={g.id === game.id}
            className={g.id === game.id ? "active" : ""}
            onClick={() => select(g.id)}
          >
            {g.emoji} {g.name}
          </button>
        ))}
      </div>

      {game.levels.length > 1 && (
        <div className="level-picker" role="group" aria-label="Difficulty">
          {game.levels.map((l) => (
            <button
              key={l.id}
              className={l.id === level ? "chip active" : "chip"}
              onClick={() => select(game.id, l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}

      {/* key: changing game/level remounts the table with fresh loading state */}
      <LeaderboardTable key={`${game.id}/${level}`} game={game} level={level} />
    </section>
  );
}

function LeaderboardTable({ game, level }: { game: GameInfo; level: string }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<ScoreEntry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getTopScores(game.id, level)
      .then((r) => {
        if (!cancelled) setRows(r);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) {
          setError("Couldn't load the leaderboard.");
          setRows([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [game.id, level]);

  return (
    <div className="card">
      {rows === null && <div className="spinner" aria-label="Loading" />}
      {error && <p className="error">{error}</p>}
      {rows && rows.length === 0 && !error && (
        <p className="muted">No scores yet. Be the first!</p>
      )}
      {rows && rows.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>{game.scoreLabel}</th>
              {game.id === "memory-match" && <th>Moves</th>}
              <th>Time</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className={r.uid === user?.uid ? "me" : ""}>
                <td>{["🥇", "🥈", "🥉"][i] ?? i + 1}</td>
                <td>
                  {r.displayName}
                  {r.uid === user?.uid && <span className="muted"> (you)</span>}
                </td>
                <td>
                  <b>{r.score}</b>
                </td>
                {game.id === "memory-match" && <td>{r.moves}</td>}
                <td>{formatDuration(r.durationSec)}</td>
                <td className="muted">
                  {r.createdAt?.toLocaleDateString() ?? "today"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
