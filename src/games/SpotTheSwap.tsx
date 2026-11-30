// 3. Spot the Swap (Ages 6–9, Medium): sustained attention & change detection.
// 10-round sprint. Pals stand on islands for 4 s, a curtain closes for 2 s,
// then either one pal has evolved or two have swapped. Tap what changed.
import { useState } from "react";
import { gameById } from "./catalog";
import { GameFrame, IntroCard, ResultCard } from "./engine/GameFrame";
import { useTimers } from "./engine/hooks";
import { sfx } from "./engine/sound";
import { PALS, pickDistinct, randomInt } from "./pals";
import { useSaveScore } from "./useSaveScore";

const ROUNDS = 10;
const MEMO_MS = 4000;
const CURTAIN_MS = 2000;
const palCount = (round: number) => (round < 3 ? 4 : round < 7 ? 5 : 6);

interface Round {
  before: string[];
  after: string[];
  targets: number[];
  kind: "evolve" | "swap";
}

function makeRound(round: number): Round {
  const pals = pickDistinct(PALS, palCount(round));
  const before = pals.map((p) => p.face);
  const after = [...before];
  if (Math.random() < 0.5) {
    const i = randomInt(pals.length);
    after[i] = pals[i].evolved;
    return { before, after, targets: [i], kind: "evolve" };
  }
  const i = randomInt(pals.length);
  let j = randomInt(pals.length);
  while (j === i) j = randomInt(pals.length);
  [after[i], after[j]] = [after[j], after[i]];
  return { before, after, targets: [i, j], kind: "swap" };
}

type Phase = "intro" | "memo" | "curtain" | "find" | "reveal" | "done";

interface Tally {
  total: number;
  cleared: number;
  streak: number;
  last: { points: number; multiplier: number } | null;
}

export function SpotTheSwap() {
  const game = gameById("spot-swap")!;
  const [phase, setPhase] = useState<Phase>("intro");
  const [roundNo, setRoundNo] = useState(0);
  const [round, setRound] = useState<Round>(() => makeRound(0));
  const [found, setFound] = useState<number[]>([]);
  const [wrongTap, setWrongTap] = useState<number | null>(null);
  const [revealAt, setRevealAt] = useState(0);
  const [sessionStart, setSessionStart] = useState(0);
  const [tally, setTally] = useState<Tally>({
    total: 0,
    cleared: 0,
    streak: 0,
    last: null,
  });
  const [result, setResult] = useState<{
    score: number;
    cleared: number;
    seconds: number;
  } | null>(null);
  const { later, clearAll } = useTimers();
  const { saveState, save, reset } = useSaveScore();

  function startRound(n: number) {
    setRoundNo(n);
    setRound(makeRound(n));
    setFound([]);
    setWrongTap(null);
    setPhase("memo");
    later(() => setPhase("curtain"), MEMO_MS);
    later(() => {
      setPhase("find");
      setRevealAt(Date.now());
    }, MEMO_MS + CURTAIN_MS);
  }

  function start() {
    clearAll();
    reset();
    setTally({ total: 0, cleared: 0, streak: 0, last: null });
    setResult(null);
    setSessionStart(Date.now());
    startRound(0);
  }

  function finish(final: Tally) {
    clearAll();
    const seconds = Math.max(1, Math.round((Date.now() - sessionStart) / 1000));
    setResult({ score: final.total, cleared: final.cleared, seconds });
    setPhase("done");
    sfx.win();
    save({
      game: "spot-swap",
      level: "standard",
      score: final.total,
      moves: final.cleared,
      durationSec: seconds,
    });
  }

  function endRound(next: Tally, pause: number) {
    setTally(next);
    setPhase("reveal");
    later(
      () => (roundNo + 1 >= ROUNDS ? finish(next) : startRound(roundNo + 1)),
      pause,
    );
  }

  function tap(i: number) {
    if (phase !== "find" || found.includes(i)) return;
    if (!round.targets.includes(i)) {
      sfx.bad();
      setWrongTap(i);
      endRound({ ...tally, streak: 0, last: null }, 1700);
      return;
    }
    const nextFound = [...found, i];
    setFound(nextFound);
    sfx.good();
    if (nextFound.length < round.targets.length) return;

    const secs = (Date.now() - revealAt) / 1000;
    const speed = Math.max(0, Math.round(100 - 20 * secs));
    const streak = tally.streak + 1;
    const multiplier = Math.min(1.5, 1 + 0.1 * (streak - 1));
    const points = Math.round((200 + speed) * multiplier);
    endRound(
      {
        total: tally.total + points,
        cleared: tally.cleared + 1,
        streak,
        last: { points, multiplier },
      },
      1300,
    );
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
          title={`🔍 You cleared ${result.cleared} of ${ROUNDS} rounds!`}
          score={result.score}
          seconds={result.seconds}
          breakdown={[
            { label: "Rounds cleared", value: `${result.cleared} / ${ROUNDS}` },
            { label: "Points (200 + speed) × streak", value: result.score },
          ]}
          saveState={saveState}
          level="standard"
          onAgain={start}
        />
      </GameFrame>
    );

  const showing = phase === "memo" ? round.before : round.after;
  const call =
    phase === "memo"
      ? "👀 Remember every pal!"
      : phase === "curtain"
        ? "🎭 The glitch is sneaking in…"
        : phase === "find"
          ? round.kind === "swap"
            ? "🔄 Two pals swapped places. Tap both!"
            : "✨ One pal evolved. Tap it!"
          : wrongTap !== null
            ? "Not that one. Here's what changed!"
            : `🎉 Got it! +${tally.last?.points ?? 0}${tally.last && tally.last.multiplier > 1 ? `  (🔥 ×${tally.last.multiplier.toFixed(1)})` : ""}`;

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
          Score <b>{tally.total}</b>
        </span>
        <span>
          Streak <b>{tally.streak > 0 ? `🔥 ${tally.streak}` : "–"}</b>
        </span>
      </div>
      <p className={`call ${phase}`}>{call}</p>

      <div className="islands-wrap">
        <div className="islands">
          {showing.map((face, i) => {
            const isTarget = round.targets.includes(i);
            const cls = [
              "island",
              found.includes(i) ? "found" : "",
              phase === "reveal" && isTarget && !found.includes(i)
                ? "missed"
                : "",
              wrongTap === i ? "wrong" : "",
            ].join(" ");
            return (
              <button
                key={i}
                className={cls}
                onClick={() => tap(i)}
                disabled={phase !== "find"}
                aria-label={`Island ${i + 1}: ${face}`}
              >
                <span className="island-pal">{face}</span>
                <span className="island-rock" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div
          className={`curtain ${phase === "curtain" ? "closed" : ""}`}
          aria-hidden="true"
        >
          <span>🎭</span>
        </div>
      </div>
    </GameFrame>
  );
}
