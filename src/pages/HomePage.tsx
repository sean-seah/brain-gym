import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { formatDuration, GAMES, gameById } from "../games/catalog";
import { MAX_NAME_LENGTH, updateDisplayName } from "../lib/profile";
import { getMyScores, type ScoreEntry } from "../lib/scores";

export function HomePage() {
  const { user, profile, setProfile } = useAuth();
  const [history, setHistory] = useState<ScoreEntry[] | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    if (!user) return;
    getMyScores(user.uid)
      .then(setHistory)
      .catch((err) => {
        console.error(err);
        setHistoryError("Couldn't load your recent games.");
        setHistory([]);
      });
  }, [user]);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    if (!user || !profile) return;
    setNameError("");
    try {
      const displayName = await updateDisplayName(user, nameDraft);
      setProfile({ ...profile, displayName });
      setEditing(false);
    } catch (err) {
      console.error(err);
      setNameError("Couldn't update your name.");
    }
  }

  return (
    <>
      <section className="hero">
        <h1>Hi, {profile?.displayName ?? "there"} 👋</h1>
        {!editing ? (
          <button
            className="link-btn"
            onClick={() => {
              setNameDraft(profile?.displayName ?? "");
              setEditing(true);
            }}
          >
            Change display name
          </button>
        ) : (
          <form className="inline-form" onSubmit={saveName}>
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              required
              aria-label="Display name"
            />
            <button className="btn small primary" type="submit">
              Save
            </button>
            <button
              className="btn small ghost"
              type="button"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            {nameError && <span className="error">{nameError}</span>}
          </form>
        )}
        <p className="muted">
          Pick a game for a quick brain workout. Each finished game is saved to
          your history and the leaderboard.
        </p>
      </section>

      <section className="game-grid">
        {GAMES.map((g) => (
          <Link key={g.id} to={`/play/${g.id}`} className="card game-card">
            <span className="game-emoji">{g.emoji}</span>
            <h2>{g.name}</h2>
            <p className="muted">{g.description}</p>
            <span className="btn primary small">Play</span>
          </Link>
        ))}
      </section>

      <section className="card">
        <h2>Your recent games</h2>
        {history === null && <div className="spinner" aria-label="Loading" />}
        {historyError && <p className="error">{historyError}</p>}
        {history && history.length === 0 && !historyError && (
          <p className="muted">No games yet. Play one above!</p>
        )}
        {history && history.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Game</th>
                <th>Level</th>
                <th>Result</th>
                <th>Time</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {history.map((s) => {
                const g = gameById(s.game);
                return (
                  <tr key={s.id}>
                    <td>
                      {g?.emoji} {g?.name ?? s.game}
                    </td>
                    <td className="cap">{s.level}</td>
                    <td>
                      <b>{s.score}</b> {g?.scoreLabel.toLowerCase()}
                      {s.game === "memory-match" && (
                        <span className="muted"> · {s.moves} moves</span>
                      )}
                    </td>
                    <td>{formatDuration(s.durationSec)}</td>
                    <td className="muted">
                      {s.createdAt?.toLocaleString() ?? "just now"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
