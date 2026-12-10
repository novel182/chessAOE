import { describe, expect, it } from 'vitest';
import { boardFromFen, boardToFen, squareIndex } from './board';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('boardToFen', () => {
  it('round-trips the starting position with full castling rights', () => {
    expect(boardToFen(boardFromFen(START), 'w')).toBe(START);
  });

  it('writes empty runs and the side to move', () => {
    expect(boardToFen(boardFromFen('4k3/8/8/3Pp3/8/8/8/4K3'), 'b')).toBe('4k3/8/8/3Pp3/8/8/8/4K3 b - - 0 1');
  });

  it('drops castling rights for a moved king or rook', () => {
    const board = boardFromFen(START);
    board[squareIndex('h1')] = null; // white kingside rook gone
    board[squareIndex('e8')] = null; // black king gone
    expect(boardToFen(board, 'w').split(' ')[2]).toBe('Q');
  });
});
