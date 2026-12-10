// Attack / defence counting.
//
// For every square we list the pieces of each colour that hit it. Hitting a
// square that holds an enemy piece is an attack; hitting one that holds your
// own piece is a defence. The counting rules:
//
// * Pawns hit the two squares diagonally ahead. Knights and kings hit their
//   usual squares. Kings count as attackers/defenders like any other piece.
// * Bishops, rooks and queens slide until they hit the first piece; that
//   square counts.
// * Lined-up pieces (batteries) count. A slider continues "through" a piece
//   of its own colour when that piece also hits along the same line:
//     - a rook or queen on a rank/file,
//     - a bishop or queen on a diagonal,
//     - a pawn on its forward capture diagonal (the slider then reaches
//       exactly one more square, the one the pawn captures on).
//   Squares reached this way are marked `xray: true`.
// * A piece pinned to its own king does not count, except along the pin line
//   (between its king and the pinner, including capturing the pinner), where
//   it can still legally move. Its other hits are kept in `pinnedAttackers`
//   so the UI can show them in a different colour.

import {
  type Board,
  type Color,
  type Piece,
  fileOf,
  onBoard,
  opposite,
  rankOf,
  toIndex,
} from './board';

type Dir = readonly [number, number]; // [fileStep, rankStep]

const ORTHOGONAL: Dir[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL: Dir[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL_DIRS: Dir[] = [...ORTHOGONAL, ...DIAGONAL];
const KNIGHT_JUMPS: Dir[] = [
  [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];

const isDiagonal = (d: Dir) => d[0] !== 0 && d[1] !== 0;
const pawnForward = (c: Color) => (c === 'w' ? 1 : -1);

export interface Attack {
  /** Square of the piece doing the attacking/defending. */
  from: number;
  piece: Piece;
  /** True when the piece reaches the square through a friendly piece in front of it. */
  xray: boolean;
}

export interface Pin {
  /** The pinned piece's square. */
  square: number;
  /** The enemy slider doing the pinning. */
  pinner: number;
  /** The king the piece is pinned to. */
  king: number;
  color: Color;
  /** Unit step from the king towards the pinner. */
  dir: Dir;
}

export interface SquareControl {
  /** Pieces that count, by colour. */
  attackers: Record<Color, Attack[]>;
  /** Hits by pinned pieces that do not count, by colour. */
  pinnedAttackers: Record<Color, Attack[]>;
}

export interface Control {
  /** 64 entries, same indexing as Board. */
  squares: SquareControl[];
  pins: Pin[];
}

function slidesAlong(piece: Piece, dir: Dir): boolean {
  if (piece.type === 'q') return true;
  if (piece.type === 'r') return !isDiagonal(dir);
  if (piece.type === 'b') return isDiagonal(dir);
  return false;
}

/** Finds every piece that is pinned to its own king by an enemy slider. */
export function findPins(board: Board): Pin[] {
  const pins: Pin[] = [];
  board.forEach((king, kingSq) => {
    if (king?.type !== 'k') return;
    for (const dir of ALL_DIRS) {
      let candidate = -1;
      let f = fileOf(kingSq) + dir[0];
      let r = rankOf(kingSq) + dir[1];
      while (onBoard(f, r)) {
        const sq = toIndex(f, r);
        const piece = board[sq];
        if (piece) {
          if (candidate < 0) {
            if (piece.color !== king.color) break; // enemy piece first: no pin
            candidate = sq;
          } else {
            if (piece.color !== king.color && slidesAlong(piece, dir)) {
              pins.push({ square: candidate, pinner: sq, king: kingSq, color: king.color, dir });
            }
            break;
          }
        }
        f += dir[0];
        r += dir[1];
      }
    }
  });
  return pins;
}

export function computeControl(board: Board): Control {
  const squares: SquareControl[] = Array.from({ length: 64 }, () => ({
    attackers: { w: [], b: [] },
    pinnedAttackers: { w: [], b: [] },
  }));

  const pins = findPins(board);
  const pinDir = new Map<number, Dir>(pins.map((p) => [p.square, p.dir]));

  /** Can the piece on `sq` act along `dir` (either way) despite a pin? */
  const freeAlong = (sq: number, dir: Dir): boolean => {
    const pd = pinDir.get(sq);
    if (!pd) return true;
    return (dir[0] === pd[0] && dir[1] === pd[1]) || (dir[0] === -pd[0] && dir[1] === -pd[1]);
  };

  const record = (target: number, attack: Attack, counts: boolean) => {
    const bucket = counts ? squares[target].attackers : squares[target].pinnedAttackers;
    bucket[attack.piece.color].push(attack);
  };

  /** Can a slider moving along `dir` continue through the friendly `piece` on `sq`? */
  const passesThrough = (piece: Piece, sq: number, dir: Dir): boolean => {
    if (!freeAlong(sq, dir)) return false;
    switch (piece.type) {
      case 'q':
        return true;
      case 'r':
        return !isDiagonal(dir);
      case 'b':
        return isDiagonal(dir);
      case 'p':
        return isDiagonal(dir) && dir[1] === pawnForward(piece.color);
      default:
        return false; // knights and kings break the line
    }
  };

  board.forEach((piece, from) => {
    if (!piece) return;
    const f0 = fileOf(from);
    const r0 = rankOf(from);

    const step = (dir: Dir, counts: boolean) => {
      const f = f0 + dir[0];
      const r = r0 + dir[1];
      if (onBoard(f, r)) record(toIndex(f, r), { from, piece, xray: false }, counts);
    };

    const slide = (dir: Dir) => {
      const counts = freeAlong(from, dir);
      let xray = false;
      let f = f0 + dir[0];
      let r = r0 + dir[1];
      while (onBoard(f, r)) {
        const sq = toIndex(f, r);
        record(sq, { from, piece, xray }, counts);
        const occupant = board[sq];
        if (occupant) {
          if (occupant.color !== piece.color || !passesThrough(occupant, sq, dir)) break;
          if (occupant.type === 'p') {
            // A pawn only reaches one square further, so the battery does too.
            const pf = f + dir[0];
            const pr = r + dir[1];
            if (onBoard(pf, pr)) record(toIndex(pf, pr), { from, piece, xray: true }, counts);
            break;
          }
          xray = true;
        }
        f += dir[0];
        r += dir[1];
      }
    };

    switch (piece.type) {
      case 'p': {
        const fwd = pawnForward(piece.color);
        for (const dir of [[-1, fwd], [1, fwd]] as Dir[]) step(dir, freeAlong(from, dir));
        break;
      }
      case 'n':
        // A knight can never move along a pin line, so a pinned knight never counts.
        for (const dir of KNIGHT_JUMPS) step(dir, !pinDir.has(from));
        break;
      case 'k':
        for (const dir of ALL_DIRS) step(dir, true);
        break;
      case 'b':
        DIAGONAL.forEach(slide);
        break;
      case 'r':
        ORTHOGONAL.forEach(slide);
        break;
      case 'q':
        ALL_DIRS.forEach(slide);
        break;
    }
  });

  return { squares, pins };
}

/** Number of pieces of `color` that count on `sq`. */
export function countOn(control: Control, sq: number, color: Color): number {
  return control.squares[sq].attackers[color].length;
}

/**
 * How a square looks from one side's point of view:
 * `mine` = how many of my pieces hit it, `theirs` = how many enemy pieces hit it.
 * If an enemy piece stands there, `mine` attacks it and `theirs` defends it.
 */
export function perspective(control: Control, sq: number, me: Color) {
  return { mine: countOn(control, sq, me), theirs: countOn(control, sq, opposite(me)) };
}
