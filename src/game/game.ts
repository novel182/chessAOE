// The game itself: chess.js owns the rules (legal moves, check, castling,
// en passant). We keep only the starting FEN and the list of moves played,
// and rebuild the position from them. Undo is just dropping the last move.

import { Chess, type Square } from 'chess.js';
import { squareIndex, squareName } from '../engine/board';

/** Pieces a pawn can promote to. */
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export interface PlayedMove {
  from: number;
  to: number;
  promotion?: PromotionPiece;
}

/** Throws if chess.js rejects the FEN or one of the moves. */
export function replay(startFen: string, moves: PlayedMove[]): Chess {
  const game = new Chess(startFen);
  for (const m of moves) {
    game.move({ from: squareName(m.from) as Square, to: squareName(m.to) as Square, promotion: m.promotion });
  }
  return game;
}

/** Returns why a FEN can't be played, or null if it can. */
export function fenError(fen: string): string | null {
  let game: Chess;
  try {
    game = new Chess(fen);
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  // chess.js allows the side that just moved to be in check, which can't happen in a real game.
  const mover = game.turn();
  const waiting = mover === 'w' ? 'b' : 'w';
  const [king] = game.findPiece({ color: waiting, type: 'k' });
  if (king && game.isAttacked(king, mover)) {
    return `${waiting === 'w' ? 'White' : 'Black'} is in check but it is ${mover === 'w' ? "White's" : "Black's"} turn.`;
  }
  return null;
}

/** Squares the piece on `from` can legally move to. Empty if it is not that side's turn. */
export function legalTargets(game: Chess, from: number): Set<number> {
  const moves = game.moves({ square: squareName(from) as Square, verbose: true });
  return new Set(moves.map((m) => squareIndex(m.to)));
}

function legalMovesTo(game: Chess, from: number, to: number) {
  return game
    .moves({ square: squareName(from) as Square, verbose: true })
    .filter((m) => squareIndex(m.to) === to);
}

/** True if moving `from` -> `to` is a legal pawn promotion, so a piece must be chosen. */
export function needsPromotion(game: Chess, from: number, to: number): boolean {
  return legalMovesTo(game, from, to).some((m) => m.promotion);
}

/**
 * Builds the move from `from` to `to`, or null if it is not legal.
 * A promotion needs `promotion`; without it the move is null.
 */
export function moveFor(game: Chess, from: number, to: number, promotion?: PromotionPiece): PlayedMove | null {
  const matches = legalMovesTo(game, from, to);
  if (matches.length === 0) return null;
  if (!matches[0].promotion) return { from, to };
  return promotion && matches.some((m) => m.promotion === promotion) ? { from, to, promotion } : null;
}

export function statusText(game: Chess): string {
  const side = game.turn() === 'w' ? 'White' : 'Black';
  if (game.isCheckmate()) return `Checkmate. ${side === 'White' ? 'Black' : 'White'} wins.`;
  if (game.isStalemate()) return 'Stalemate. Draw.';
  if (game.isDraw()) return 'Draw.';
  return game.inCheck() ? `${side} to move, in check.` : `${side} to move.`;
}
