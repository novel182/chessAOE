import { describe, expect, it } from 'vitest';
import { squareIndex as sq } from '../engine/board';
import { fenError, legalTargets, moveFor, needsPromotion, replay, statusText } from './game';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('game', () => {
  it('lists legal targets only for the side to move', () => {
    const game = replay(START, []);
    expect([...legalTargets(game, sq('e2'))].sort()).toEqual([sq('e3'), sq('e4')].sort());
    expect(legalTargets(game, sq('e7')).size).toBe(0);
  });

  it('replays moves and undoes by dropping the last one', () => {
    const moves = [
      { from: sq('e2'), to: sq('e4') },
      { from: sq('e7'), to: sq('e5') },
    ];
    expect(replay(START, moves).fen()).toContain('4p3/4P3');
    expect(replay(START, moves.slice(0, 1)).turn()).toBe('b');
  });

  it('rejects illegal moves', () => {
    expect(moveFor(replay(START, []), sq('e2'), sq('e5'))).toBeNull();
  });

  it('asks for a promotion piece and uses the one chosen', () => {
    const game = replay('7k/P7/8/8/8/8/8/K7 w - - 0 1', []);
    expect(needsPromotion(game, sq('a7'), sq('a8'))).toBe(true);
    expect(moveFor(game, sq('a7'), sq('a8'))).toBeNull();
    const knight = moveFor(game, sq('a7'), sq('a8'), 'n');
    expect(knight).toEqual({ from: sq('a7'), to: sq('a8'), promotion: 'n' });
    expect(replay('7k/P7/8/8/8/8/8/K7 w - - 0 1', [knight!]).fen()).toMatch(/^N6k/);
  });

  it('does not ask for a piece on normal moves', () => {
    const game = replay(START, []);
    expect(needsPromotion(game, sq('e2'), sq('e4'))).toBe(false);
    expect(moveFor(game, sq('e2'), sq('e4'), 'q')).toEqual({ from: sq('e2'), to: sq('e4') });
  });

  it('reports checkmate', () => {
    // Fool's mate.
    const moves = [
      ['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4'],
    ].map(([from, to]) => ({ from: sq(from), to: sq(to) }));
    expect(statusText(replay(START, moves))).toBe('Checkmate. Black wins.');
  });

  it('explains why a FEN cannot be played', () => {
    expect(fenError(START)).toBeNull();
    expect(fenError('8/8/8/8/8/8/8/R7 w - - 0 1')).not.toBeNull(); // no kings
    expect(fenError('4k3/8/8/8/8/8/8/4K2P w - - 0 1')).not.toBeNull(); // pawn on the first rank
    // Black is in check with White to move.
    expect(fenError('4k3/4R3/8/8/8/8/8/4K3 w - - 0 1')).toBe("Black is in check but it is White's turn.");
    expect(fenError('4k3/4R3/8/8/8/8/8/4K3 b - - 0 1')).toBeNull();
    expect(fenError('8/8/8/8/8/8/8/4Kk2 w - - 0 1')).not.toBeNull(); // kings next to each other
  });
});
