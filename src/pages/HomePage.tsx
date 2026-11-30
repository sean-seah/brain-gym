import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import {
  formatDuration,
  GAMES,
  gameById,
  TIERS,
  type Tier,
} from "../games/catalog";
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
      .then((rows) => setHistory(rows.filter((r) => gameById(r.game))))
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
      <section className="hero card">
        <div className="hero-text">
          <h1>Hi, {profile?.displayName ?? "there"}! 👋</h1>
          <p>
            Pick a game to train your focus and memory. Every game you finish
            goes on the leaderboard.
          </p>
          {!editing ? (
            <button
              className="link-btn"
              onClick={() => {
                setNameDraft(profile?.displayName ?? "");
                setEditing(true);
              }}
            >
              ✏️ Change player name
            </button>
          ) : (
            <form className="inline-form" onSubmit={saveName}>
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={MAX_NAME_LENGTH}
                required
                aria-label="Player name"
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
        </div>
        <div className="hero-pals" aria-hidden="true">
          🦎🐶🐱
          <br />
          🐥🐸🐙
        </div>
      </section>

      {(["junior", "pro"] as Tier[]).map((tier) => (
        <section key={tier} className={`zone zone-${tier}`}>
          <div className="zone-head">
            <h2>
              {TIERS[tier].emoji} {TIERS[tier].label}{" "}
              <span className="zone-ages">{TIERS[tier].ages}</span>
            </h2>
            <p className="muted">{TIERS[tier].blurb}</p>
          </div>
          <div className="game-grid">
            {GAMES.filter((g) => g.tier === tier).map((g) => (
              <Link
                key={g.id}
                to={`/play/${g.id}`}
                className="game-card"
                style={{ "--game": g.color } as CSSProperties}
              >
                <span className="game-card-emoji">{g.emoji}</span>
                <h3>{g.name}</h3>
                <div className="chips">
                  <span className="tag">Ages {g.ages}</span>
                  <span className="tag">
                    {"★".repeat(g.stars)}
                    {"☆".repeat(3 - g.stars)}
                  </span>
                </div>
                <p className="skill">🧠 {g.skill}</p>
                <span className="btn primary small play-btn">▶ Play</span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <section className="card">
        <h2>📒 Your recent games</h2>
        {history === null && <div className="spinner" aria-label="Loading" />}
        {historyError && <p className="error">{historyError}</p>}
        {history && history.length === 0 && !historyError && (
          <p className="muted">No games yet. Pick one above!</p>
        )}
        {history && history.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Score</th>
                  <th>Time</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {history.map((s) => {
                  const g = gameById(s.game)!;
                  return (
                    <tr key={s.id}>
                      <td>
                        {g.emoji} {g.name}
                        {g.levels.length > 1 && (
                          <span className="muted"> · {s.level}</span>
                        )}
                      </td>
                      <td>
                        <b>{s.score}</b>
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
          </div>
        )}
      </section>

      <p className="grownups">
        👪 <b>For grown-ups:</b> each game trains one focus or memory skill.
        Short daily sessions of 5–10 minutes work best. Please use a nickname as
        the player name, not a child's real name.
      </p>
    </>
  );
}
