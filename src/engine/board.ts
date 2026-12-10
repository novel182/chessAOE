// Basic board representation shared by the counting code and (later) the UI.
//
// Squares are numbered 0..63: index = rank * 8 + file, so a1 = 0, h1 = 7,
// a8 = 56, h8 = 63. Files and ranks are 0-based here.

export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  color: Color;
  type: PieceType;
}

/** 64 entries, indexed as described above. */
export type Board = (Piece | null)[];

const FILES = 'abcdefgh';

export const fileOf = (sq: number): number => sq & 7;
export const rankOf = (sq: number): number => sq >> 3;
export const toIndex = (file: number, rank: number): number => rank * 8 + file;
export const onBoard = (file: number, rank: number): boolean =>
  file >= 0 && file < 8 && rank >= 0 && rank < 8;

export function squareName(sq: number): string {
  return FILES[fileOf(sq)] + (rankOf(sq) + 1);
}

export function squareIndex(name: string): number {
  const file = FILES.indexOf(name[0]);
  const rank = Number(name[1]) - 1;
  if (name.length !== 2 || file < 0 || !onBoard(file, rank)) {
    throw new Error(`Bad square name: ${name}`);
  }
  return toIndex(file, rank);
}

export const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w');

const pieceAt = (board: Board, name: string, color: Color, type: PieceType): boolean => {
  const p = board[squareIndex(name)];
  return p !== null && p.color === color && p.type === type;
};

/**
 * Writes a full FEN for a hand-made position. Castling rights are given
 * whenever a king and rook still stand on their starting squares; there is
 * never an en passant square, and the move counters start fresh.
 */
export function boardToFen(board: Board, turn: Color): string {
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = '';
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const p = board[toIndex(file, rank)];
      if (!p) {
        empty++;
        continue;
      }
      if (empty) row += empty;
      empty = 0;
      row += p.color === 'w' ? p.type.toUpperCase() : p.type;
    }
    if (empty) row += empty;
    rows.push(row);
  }

  let castling = '';
  if (pieceAt(board, 'e1', 'w', 'k')) {
    if (pieceAt(board, 'h1', 'w', 'r')) castling += 'K';
    if (pieceAt(board, 'a1', 'w', 'r')) castling += 'Q';
  }
  if (pieceAt(board, 'e8', 'b', 'k')) {
    if (pieceAt(board, 'h8', 'b', 'r')) castling += 'k';
    if (pieceAt(board, 'a8', 'b', 'r')) castling += 'q';
  }

  return `${rows.join('/')} ${turn} ${castling || '-'} - 0 1`;
}

/**
 * Reads the piece-placement part of a FEN (the first field). Everything else
 * in the FEN is ignored, so setup positions that chess.js would reject
 * (no king, pawns on the back rank, ...) still work here.
 */
export function boardFromFen(fen: string): Board {
  const placement = fen.trim().split(/\s+/)[0];
  const rows = placement.split('/');
  if (rows.length !== 8) throw new Error(`FEN needs 8 ranks: ${fen}`);

  const board: Board = new Array(64).fill(null);
  rows.forEach((row, i) => {
    const rank = 7 - i; // the FEN lists rank 8 first
    let file = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) {
        file += Number(ch);
        continue;
      }
      const type = ch.toLowerCase();
      if (!'pnbrqk'.includes(type)) throw new Error(`Bad FEN piece '${ch}': ${fen}`);
      if (file > 7) throw new Error(`FEN rank ${rank + 1} is too long: ${fen}`);
      board[toIndex(file, rank)] = {
        color: ch === type ? 'b' : 'w',
        type: type as PieceType,
      };
      file++;
    }
    if (file !== 8) throw new Error(`FEN rank ${rank + 1} has ${file} squares: ${fen}`);
  });
  return board;
}
