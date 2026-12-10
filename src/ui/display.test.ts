import { describe, expect, it } from 'vitest';
import { boardFromFen, squareIndex } from '../engine/board';
import { computeControl } from '../engine/control';
import { heat, squareDisplay } from './display';

describe('heat', () => {
  it('colours by who has more pieces on the square', () => {
    expect(heat(0, 0)).toBeNull();
    expect(heat(2, 2)).toBeNull();
    expect(heat(3, 1)).toEqual({ side: 'mine', strength: 2 });
    expect(heat(0, 1)).toEqual({ side: 'theirs', strength: 1 });
    expect(heat(7, 0)).toEqual({ side: 'mine', strength: 4 }); // capped
  });
});

function show(fen: string, square: string, me: 'w' | 'b') {
  const board = boardFromFen(fen);
  return squareDisplay(board, computeControl(board), squareIndex(square), me);
}

// White: king e1, rook e2. Black: king h8, knight e5, pawn d6 defending e5.
const FEN = '7k/8/3p4/4n3/8/8/4R3/4K3 w - - 0 1';

describe('squareDisplay', () => {
  it('counts from the chosen side', () => {
    expect(show(FEN, 'e4', 'w')).toMatchObject({ mine: 1, theirs: 0 });
    expect(show(FEN, 'e4', 'b')).toMatchObject({ mine: 0, theirs: 1 });
    expect(show(FEN, 'c4', 'w')).toMatchObject({ mine: 0, theirs: 1 }); // the e5 knight
  });

  it('flags outnumbered pieces', () => {
    // The e5 knight is attacked once and defended once.
    expect(show(FEN, 'e5', 'w').outnumbered).toBeNull();
    // Take away the defender: the knight is now a target for White, a danger for Black.
    const undefended = '7k/8/8/4n3/8/8/4R3/4K3 w - - 0 1';
    expect(show(undefended, 'e5', 'w').outnumbered).toBe('target');
    expect(show(undefended, 'e5', 'b').outnumbered).toBe('danger');
  });

  it('flags a king in check', () => {
    expect(show('4k3/8/8/8/8/8/8/4RK2 w - - 0 1', 'e8', 'w').outnumbered).toBe('target');
  });
});
