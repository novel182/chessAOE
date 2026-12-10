// Turns the raw counts for a square into what the board should draw:
// my count, the enemy's count, and whether a piece there is outnumbered.

import { type Board, type Color, opposite } from '../engine/board';
import type { Control } from '../engine/control';

/** How the counts are drawn on the board. */
export type CountDisplay = 'numbers' | 'heatmap' | 'off';

export interface Heat {
  /** Who has more pieces on the square. */
  side: 'mine' | 'theirs';
  /** How many more, capped at 4. */
  strength: 1 | 2 | 3 | 4;
}

/** Heatmap colour for a square: green where I have more pieces, red where the enemy does. */
export function heat(mine: number, theirs: number): Heat | null {
  const diff = mine - theirs;
  if (diff === 0) return null;
  return {
    side: diff > 0 ? 'mine' : 'theirs',
    strength: Math.min(Math.abs(diff), 4) as Heat['strength'],
  };
}

/**
 * 'target' - an enemy piece hit by more of my pieces than it has defenders.
 * 'danger' - one of my pieces hit by more enemy pieces than it has defenders.
 * Kings are flagged as soon as they are attacked at all (check).
 */
export type Outnumbered = 'target' | 'danger' | null;

export interface SquareDisplay {
  mine: number;
  theirs: number;
  outnumbered: Outnumbered;
}

export function squareDisplay(board: Board, control: Control, sq: number, me: Color): SquareDisplay {
  const { attackers } = control.squares[sq];
  const mine = attackers[me].length;
  const theirs = attackers[opposite(me)].length;
  const piece = board[sq];

  let outnumbered: Outnumbered = null;
  if (piece) {
    const own = piece.color === me ? mine : theirs;
    const enemy = piece.color === me ? theirs : mine;
    const isOutnumbered = piece.type === 'k' ? enemy > 0 : enemy > own;
    if (isOutnumbered) outnumbered = piece.color === me ? 'danger' : 'target';
  }

  return { mine, theirs, outnumbered };
}
