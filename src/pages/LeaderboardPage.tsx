import { useEffect, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import {
  formatDuration,
  GAMES,
  gameById,
  TIERS,
  type GameInfo,
  type Tier,
} from "../games/catalog";
import { BestRuns } from "../games/engine/GameFrame";
import { getTopScores, type ScoreEntry } from "../lib/scores";

export function LeaderboardPage() {
  const [params, setParams] = useSearchParams();
  const game = gameById(params.get("game") ?? "") ?? GAMES[0];
  const level =
    game.levels.find((l) => l.id === params.get("level"))?.id ??
    game.levels[0].id;

  const select = (g: GameInfo, l?: string) =>
    setParams({ game: g.id, level: l ?? g.levels[0].id });

  return (
    <section
      className="leaderboard"
      style={{ "--game": game.color } as CSSProperties}
    >
      <h1>🏆 Leaderboards</h1>
      <p className="muted">
        Each game has its own board, so every age group has a fair shot at #1.
      </p>

      {(["junior", "pro"] as Tier[]).map((tier) => (
        <div key={tier} className="lb-tier">
          <span className="lb-tier-label">
            {TIERS[tier].emoji} {TIERS[tier].label} · {TIERS[tier].ages}
          </span>
          <div className="lb-games">
            {GAMES.filter((g) => g.tier === tier).map((g) => (
              <button
                key={g.id}
                className={g.id === game.id ? "chip active" : "chip"}
                style={{ "--game": g.color } as CSSProperties}
                onClick={() => select(g)}
              >
                {g.emoji} {g.name}
              </button>
            ))}
          </div>
        </div>
      ))}

      {game.levels.length > 1 && (
        <div className="level-picker" role="group" aria-label="Board size">
          {game.levels.map((l) => (
            <button
              key={l.id}
              className={l.id === level ? "chip active" : "chip"}
              onClick={() => select(game, l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}

      <div className="lb-layout">
        {/* key: changing game/level remounts the table with fresh loading state */}
        <LeaderboardTable
          key={`${game.id}/${level}`}
          game={game}
          level={level}
        />
        <div className="card">
          <BestRuns key={game.id} game={game} compact />
        </div>
      </div>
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
      <h2>
        {game.emoji} {game.name} · Top 10
      </h2>
      {rows === null && <div className="spinner" aria-label="Loading" />}
      {error && <p className="error">{error}</p>}
      {rows && rows.length === 0 && !error && (
        <p className="muted">No scores yet. Be the first!</p>
      )}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Score</th>
                <th>{game.movesLabel}</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className={r.uid === user?.uid ? "me" : ""}>
                  <td className="rank">{["🥇", "🥈", "🥉"][i] ?? i + 1}</td>
                  <td>
                    {r.displayName}
                    {r.uid === user?.uid && (
                      <span className="muted"> (you)</span>
                    )}
                  </td>
                  <td>
                    <b>{r.score}</b>
                  </td>
                  <td>{r.moves}</td>
                  <td>{formatDuration(r.durationSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="formula">Score = {game.scoreFormula}</p>
    </div>
  );
}
