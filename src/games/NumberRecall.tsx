import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { SaveStatus } from "../components/SaveStatus";
import { formatDuration, gameById } from "./catalog";
import { useSaveScore } from "./useSaveScore";

type Phase = "idle" | "showing" | "input" | "correct" | "over";

const START_DIGITS = 3;
const MAX_DIGITS = 20;

const showTimeMs = (digits: number) => 1000 + digits * 450;

function randomDigits(n: number) {
  let s = "";
  for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10).toString();
  return s;
}

export function NumberRecall() {
  const info = gameById("number-recall")!;
  const [phase, setPhase] = useState<Phase>("idle");
  const [digits, setDigits] = useState(START_DIGITS);
  const [target, setTarget] = useState("");
  const [answer, setAnswer] = useState("");
  const [best, setBest] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const startRef = useRef(0);
  const timeoutRef = useRef<number | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const { saveState, save, reset: resetSave } = useSaveScore();

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);
  useEffect(() => {
    if (phase === "input") inputRef.current?.focus();
  }, [phase]);

  function showRound(n: number) {
    setDigits(n);
    setTarget(randomDigits(n));
    setAnswer("");
    setPhase("showing");
    timeoutRef.current = window.setTimeout(
      () => setPhase("input"),
      showTimeMs(n),
    );
  }

  function start() {
    window.clearTimeout(timeoutRef.current);
    resetSave();
    setBest(0);
    startRef.current = Date.now();
    showRound(START_DIGITS);
  }

  function finish(finalBest: number) {
    const secs = Math.max(
      1,
      Math.round((Date.now() - startRef.current) / 1000),
    );
    setSeconds(secs);
    setPhase("over");
    save({
      game: "number-recall",
      level: "classic",
      score: finalBest,
      moves: 0,
      durationSec: secs,
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (phase !== "input") return;
    if (answer === target) {
      setBest(digits);
      if (digits >= MAX_DIGITS) return finish(digits);
      setPhase("correct");
      timeoutRef.current = window.setTimeout(() => showRound(digits + 1), 900);
    } else {
      finish(best);
    }
  }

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
      </div>

      <div className="stats">
        <span>
          Round digits <b>{phase === "idle" ? "–" : digits}</b>
        </span>
        <span>
          Best this game <b>{best}</b>
        </span>
      </div>

      <div className="card recall-stage">
        {phase === "idle" && (
          <>
            <p className="muted">
              Memorise the number while it's shown, then type it back. It starts
              at {START_DIGITS} digits.
            </p>
            <button className="btn primary" onClick={start}>
              Start
            </button>
          </>
        )}

        {phase === "showing" && (
          <>
            <p className="recall-number" aria-live="polite">
              {target}
            </p>
            <div
              className="countdown"
              style={{ animationDuration: `${showTimeMs(digits)}ms` }}
              key={target}
            />
          </>
        )}

        {phase === "input" && (
          <form onSubmit={submit} className="recall-form">
            <label htmlFor="recall-answer" className="muted">
              What was the number?
            </label>
            <input
              id="recall-answer"
              ref={inputRef}
              className="recall-input"
              inputMode="numeric"
              autoComplete="off"
              value={answer}
              onChange={(e) =>
                setAnswer(
                  e.target.value.replace(/\D/g, "").slice(0, MAX_DIGITS),
                )
              }
            />
            <button className="btn primary" type="submit" disabled={!answer}>
              Check
            </button>
          </form>
        )}

        {phase === "correct" && (
          <p className="recall-feedback">
            ✅ Correct! Next: {digits + 1} digits
          </p>
        )}

        {phase === "over" && (
          <div className="result">
            <h2>{best >= MAX_DIGITS ? "🏆 Perfect run!" : "Game over"}</h2>
            {best < MAX_DIGITS && (
              <p className="muted">
                The number was <b className="mono">{target}</b>, and you typed{" "}
                <b className="mono">{answer || "nothing"}</b>.
              </p>
            )}
            <p className="big-score">
              {best} <small>digits</small>
            </p>
            <p className="muted">Total time {formatDuration(seconds)}</p>
            <SaveStatus state={saveState} />
            <div className="row">
              <button className="btn primary" onClick={start}>
                Play again
              </button>
              <Link
                className="btn ghost"
                to="/leaderboard?game=number-recall&level=classic"
              >
                View leaderboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
