import type { ComponentType } from "react";
import { Navigate, useParams } from "react-router-dom";
import { DigiDistractor } from "../games/DigiDistractor";
import { EvolveChain } from "../games/EvolveChain";
import { OneBackRadar } from "../games/OneBackRadar";
import { PeekGrid } from "../games/PeekGrid";
import { ReverseWarp } from "../games/ReverseWarp";
import { SpotTheSwap } from "../games/SpotTheSwap";
import type { GameId } from "../games/catalog";

const COMPONENTS: Record<GameId, ComponentType> = {
  "peek-grid": PeekGrid,
  "evolve-chain": EvolveChain,
  "spot-swap": SpotTheSwap,
  "one-back": OneBackRadar,
  distractor: DigiDistractor,
  "reverse-warp": ReverseWarp,
};

export function GamePage() {
  const { gameId = "" } = useParams();
  const Game = COMPONENTS[gameId as GameId];
  if (!Game) return <Navigate to="/" replace />;
  // key: switching games resets all state
  return <Game key={gameId} />;
}
