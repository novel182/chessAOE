import type { Color, Piece, PieceType } from '../engine/board';

// The filled chess symbols are used for both colours and coloured with CSS.
// U+FE0E asks for the text form, so the pawn never turns into an emoji.
const GLYPHS: Record<PieceType, string> = {
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

export const pieceGlyph = (piece: Piece): string => GLYPHS[piece.type] + '︎';

export const PIECE_NAMES: Record<PieceType, string> = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
};

export const COLOR_NAMES: Record<Color, string> = { w: 'White', b: 'Black' };

export const describePiece = (piece: Piece): string =>
  `${COLOR_NAMES[piece.color]} ${PIECE_NAMES[piece.type]}`;
