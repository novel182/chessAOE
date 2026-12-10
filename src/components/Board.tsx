import { type Board as BoardType, type Color, opposite, squareName, toIndex } from '../engine/board';
import type { Control } from '../engine/control';
import { describePiece, pieceGlyph } from '../ui/pieces';
import { type CountDisplay, heat, squareDisplay } from '../ui/display';

/** How a square is marked when it holds a piece that hits the focused square. */
export type Highlight = 'mine' | 'theirs' | 'pinned';

interface Props {
  board: BoardType;
  control: Control;
  me: Color;
  /** Numbers, heatmap, or nothing. */
  display: CountDisplay;
  /** Heatmap uses one shade of green/red instead of shading by how big the difference is. */
  flatHeat: boolean;
  /** The colour shown at the bottom of the board. */
  bottom: Color;
  /** The hovered square, whose attackers are outlined. */
  focus: number | null;
  /** The piece picked up to move. */
  selected: number | null;
  /** Where the selected piece can legally go. */
  targets: Set<number>;
  onHover: (sq: number | null) => void;
  onSquareClick: (sq: number) => void;
}

const FILES = 'abcdefgh';

export function Board({
  board,
  control,
  me,
  display,
  flatHeat,
  bottom,
  focus,
  selected,
  targets,
  onHover,
  onSquareClick,
}: Props) {
  const pinned = new Set(control.pins.map((p) => p.square));

  // Mark the pieces that hit the focused square.
  const highlights = new Map<number, Highlight>();
  if (focus !== null) {
    const { attackers, pinnedAttackers } = control.squares[focus];
    for (const a of attackers[me]) highlights.set(a.from, 'mine');
    for (const a of attackers[opposite(me)]) highlights.set(a.from, 'theirs');
    for (const a of [...pinnedAttackers.w, ...pinnedAttackers.b]) highlights.set(a.from, 'pinned');
  }

  // Rows top to bottom and columns left to right, as seen by the player at the bottom.
  const ranks = bottom === 'w' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const files = bottom === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className="board" onMouseLeave={() => onHover(null)}>
      {ranks.map((rank, row) =>
        files.map((file, col) => {
          const sq = toIndex(file, rank);
          const piece = board[sq];
          const d = squareDisplay(board, control, sq, me);
          const highlight = highlights.get(sq);

          const classes = [
            'square',
            (file + rank) % 2 === 1 ? 'light' : 'dark',
            sq === focus ? 'focus' : '',
            sq === selected ? 'selected' : '',
            highlight ? `hl-${highlight}` : '',
            display !== 'off' && d.outnumbered ? `out-${d.outnumbered}` : '',
          ].filter(Boolean);

          const label = [
            squareName(sq),
            piece ? describePiece(piece) + (pinned.has(sq) ? ' (pinned)' : '') : 'empty',
            `you ${d.mine}`,
            `opponent ${d.theirs}`,
          ].join(', ');

          return (
            <button
              key={sq}
              type="button"
              className={classes.join(' ')}
              aria-label={label}
              aria-pressed={sq === selected}
              onMouseEnter={() => onHover(sq)}
              onFocus={() => onHover(sq)}
              onClick={() => onSquareClick(sq)}
            >
              {display === 'heatmap' && <HeatTint mine={d.mine} theirs={d.theirs} flat={flatHeat} />}
              {targets.has(sq) && <span className={piece ? 'target capture' : 'target'} />}

              {piece && (
                <span
                  className={`piece ${piece.color === 'w' ? 'white' : 'black'}${pinned.has(sq) ? ' pinned' : ''}`}
                >
                  {pieceGlyph(piece)}
                </span>
              )}

              {display === 'numbers' && d.mine > 0 && <span className="badge badge-mine">{d.mine}</span>}
              {display === 'numbers' && d.theirs > 0 && <span className="badge badge-theirs">{d.theirs}</span>}

              {col === 0 && <span className="coord rank">{rank + 1}</span>}
              {row === 7 && <span className="coord file">{FILES[file]}</span>}
            </button>
          );
        }),
      )}
    </div>
  );
}

function HeatTint({ mine, theirs, flat }: { mine: number; theirs: number; flat: boolean }) {
  const h = heat(mine, theirs);
  return h && <span className={`heat heat-${h.side} ${flat ? 'flat' : `s${h.strength}`}`} />;
}
