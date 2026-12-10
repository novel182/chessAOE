import { describe, expect, it } from 'vitest';
import { boardFromFen, squareIndex, squareName, type Color } from './board';
import { computeControl } from './control';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function setup(fen: string) {
  const control = computeControl(boardFromFen(fen));
  const sq = (name: string) => control.squares[squareIndex(name)];
  return {
    control,
    /** How many `color` pieces count on the square. */
    count: (name: string, color: Color) => sq(name).attackers[color].length,
    /** Squares the counted `color` pieces come from, sorted. */
    from: (name: string, color: Color) =>
      sq(name).attackers[color].map((a) => squareName(a.from)).sort(),
    /** Squares of pinned `color` pieces that hit it but do not count. */
    pinned: (name: string, color: Color) =>
      sq(name).pinnedAttackers[color].map((a) => squareName(a.from)).sort(),
  };
}

describe('starting position', () => {
  const { count, from } = setup(START);

  it('counts only pawn and knight hits on the third rank; bishops and queen are blocked by pawns', () => {
    expect(from('a3', 'w')).toEqual(['b1', 'b2']);
    expect(from('c3', 'w')).toEqual(['b1', 'b2', 'd2']);
    expect(from('d3', 'w')).toEqual(['c2', 'e2']);
    expect(from('e3', 'w')).toEqual(['d2', 'f2']);
    expect(from('f3', 'w')).toEqual(['e2', 'g1', 'g2']);
    expect(from('h3', 'w')).toEqual(['g1', 'g2']);
  });

  it('reaches nothing further up the board', () => {
    expect(count('g4', 'w')).toBe(0);
    expect(count('a4', 'w')).toBe(0);
  });

  it('counts defenders of own pieces, kings included', () => {
    expect(from('e2', 'w')).toEqual(['d1', 'e1', 'f1', 'g1']);
    expect(from('f2', 'w')).toEqual(['e1']);
    expect(from('d1', 'w')).toEqual(['e1']);
    expect(from('e1', 'w')).toEqual(['d1']); // the f1 bishop moves diagonally, so not e1
  });

  it('is symmetric for black', () => {
    expect(from('f6', 'b')).toEqual(['e7', 'g7', 'g8']);
    expect(from('e7', 'b')).toEqual(['d8', 'e8', 'f8', 'g8']);
    expect(count('f6', 'w')).toBe(0);
    expect(count('f3', 'b')).toBe(0);
  });
});

describe('sliders stop at the first piece in the way', () => {
  it('does not count the back rook of doubled rooks past the front one', () => {
    const { from } = setup('4k3/8/8/8/8/8/R7/R3K3 w - - 0 1');
    expect(from('a5', 'w')).toEqual(['a2']);
    expect(from('a2', 'w')).toEqual(['a1']); // a1 still defends a2
  });

  it('does not count a queen behind a bishop past the bishop', () => {
    const { from } = setup('4k3/8/8/8/8/8/1B6/Q3K3 w - - 0 1');
    expect(from('b2', 'w')).toEqual(['a1']);
    expect(from('c3', 'w')).toEqual(['b2']);
    expect(from('h8', 'w')).toEqual(['b2']);
  });

  it('does not let a bishop continue through a rook, or a rook through a bishop', () => {
    const { from } = setup('4k3/8/8/8/8/8/R7/B3K3 w - - 0 1');
    expect(from('a5', 'w')).toEqual(['a2']);
    const second = setup('4k3/8/8/8/8/8/1R6/B3K3 w - - 0 1');
    expect(second.from('c3', 'w')).toEqual([]);
  });

  it('stops at a pawn in front of it', () => {
    // a1 bishop, b2 pawn, c3 pawn: the bishop reaches b2 and nothing past it.
    const { from } = setup('4k3/8/8/8/8/2P5/1P6/B3K3 w - - 0 1');
    expect(from('b2', 'w')).toEqual(['a1']);
    expect(from('c3', 'w')).toEqual(['b2']);
    expect(from('d4', 'w')).toEqual(['c3']);
  });

  it('does not pass through a pawn backwards', () => {
    // A white pawn only captures forward, so a queen behind it going backwards stops at the pawn.
    const { from } = setup('4k3/8/8/8/8/2Q5/1P6/4K3 w - - 0 1');
    expect(from('b2', 'w')).toEqual(['c3']);
    expect(from('a1', 'w')).toEqual([]);
  });

  it('does not pass through enemy pieces', () => {
    const { from } = setup('4k3/8/8/8/8/8/r7/R3K3 w - - 0 1');
    expect(from('a2', 'w')).toEqual(['a1']);
    expect(from('a3', 'w')).toEqual([]);
  });

  it('does not pass through knights or kings', () => {
    // Rooks a1 and h1, knight d1, king e1.
    const { from } = setup('4k3/8/8/8/8/8/8/R2NK2R w - - 0 1');
    expect(from('c1', 'w')).toEqual(['a1']);
    expect(from('e1', 'w')).toEqual(['h1']); // a1 stops at the knight
    expect(from('f1', 'w')).toEqual(['e1', 'h1']);
    expect(from('d1', 'w')).toEqual(['a1', 'e1']); // h1 stops at the king
  });
});

describe('pins', () => {
  it('finds a pinned knight and stops it from counting anywhere', () => {
    const { control, count, pinned } = setup('k7/8/8/8/4r3/8/4N3/4K3 w - - 0 1');
    expect(control.pins.map((p) => squareName(p.square))).toEqual(['e2']);
    expect(control.pins[0]).toMatchObject({ pinner: squareIndex('e4'), king: squareIndex('e1') });
    for (const sq of ['c1', 'c3', 'd4', 'f4', 'g3', 'g1']) {
      expect(count(sq, 'w')).toBe(0);
      expect(pinned(sq, 'w')).toEqual(['e2']);
    }
  });

  it('lets a pinned rook count along the pin line only', () => {
    const { from, pinned } = setup('k7/8/8/8/4r3/8/4R3/4K3 w - - 0 1');
    expect(from('e3', 'w')).toEqual(['e2']);
    expect(from('e4', 'w')).toEqual(['e2']); // can still capture the pinner
    expect(from('d2', 'w')).toEqual(['e1']); // only the king; the rook is pinned
    expect(pinned('d2', 'w')).toEqual(['e2']);
    expect(pinned('a2', 'w')).toEqual(['e2']);
  });

  it('lets a pawn pinned on a diagonal capture the pinner but nothing else', () => {
    const { from, pinned } = setup('k7/8/8/8/8/5b2/4P3/3K4 w - - 0 1');
    expect(from('f3', 'w')).toEqual(['e2']);
    expect(from('d3', 'w')).toEqual([]);
    expect(pinned('d3', 'w')).toEqual(['e2']);
  });

  it('a pinned piece still blocks the line behind it', () => {
    // White rook e2 is pinned on the e-file; the queen on a2 still stops at it.
    const { from } = setup('k7/4r3/8/8/8/8/Q3R3/4K3 w - - 0 1');
    expect(from('f2', 'w')).toEqual(['e1']);
    expect(from('e5', 'w')).toEqual(['e2']);
  });

  it('is not a pin when two pieces stand between king and slider', () => {
    const { control } = setup('k7/8/8/8/4r3/4N3/4N3/4K3 w - - 0 1');
    expect(control.pins).toEqual([]);
  });

  it('is not a pin when the slider cannot move along that line', () => {
    const { control } = setup('k7/8/8/8/4b3/8/4N3/4K3 w - - 0 1');
    expect(control.pins).toEqual([]);
  });

  it('works for black too', () => {
    const { from, pinned } = setup('4k3/8/4n3/8/8/8/8/K3R3 b - - 0 1');
    expect(pinned('d4', 'b')).toEqual(['e6']);
    expect(from('d4', 'b')).toEqual([]);
  });
});

describe('boardFromFen', () => {
  it('rejects malformed placements', () => {
    expect(() => boardFromFen('8/8/8')).toThrow();
    expect(() => boardFromFen('9/8/8/8/8/8/8/8')).toThrow();
    expect(() => boardFromFen('rnbqkbnrr/8/8/8/8/8/8/8')).toThrow();
    expect(() => boardFromFen('x7/8/8/8/8/8/8/8')).toThrow();
  });

  it('accepts positions without kings', () => {
    expect(() => computeControl(boardFromFen('8/8/8/8/8/8/8/R7'))).not.toThrow();
  });
});
