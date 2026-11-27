export type SaveState = "idle" | "saving" | "saved" | "error";

export function SaveStatus({ state }: { state: SaveState }) {
  if (state === "saving") return <p className="muted">Saving your score…</p>;
  if (state === "saved") return <p className="notice">Score saved ✓</p>;
  if (state === "error")
    return (
      <p className="error">
        Couldn't save your score. Check your connection and try again.
      </p>
    );
  return null;
}
