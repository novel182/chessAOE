import { type Board, type Color, opposite, squareName } from '../engine/board';
import type { Attack, Control } from '../engine/control';
import { COLOR_NAMES, PIECE_NAMES, describePiece, pieceGlyph } from '../ui/pieces';

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

interface Props {
  board: Board;
  control: Control;
  me: Color;
  focus: number | null;
}

function AttackList({ attacks, empty }: { attacks: Attack[]; empty: string }) {
  if (attacks.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className="attack-list">
      {attacks.map((a) => (
        <li key={a.from}>
          <span className={`mini-piece ${a.piece.color === 'w' ? 'white' : 'black'}`}>{pieceGlyph(a.piece)}</span>
          <span className="name">
            {capitalize(PIECE_NAMES[a.piece.type])} {squareName(a.from)}
          </span>
          {a.xray && <span className="tag">lined up</span>}
        </li>
      ))}
    </ul>
  );
}

export function SquareDetails({ board, control, me, focus }: Props) {
  const them = opposite(me);

  if (focus === null) {
    return (
      <div className="details">
        <h2>Square details</h2>
        <p className="muted">Hover over a square to see which pieces hit it.</p>
        <PinList board={board} control={control} />
      </div>
    );
  }

  const piece = board[focus];
  const { attackers, pinnedAttackers } = control.squares[focus];
  const mine = attackers[me].length;
  const theirs = attackers[them].length;

  let summary: string;
  if (!piece) {
    summary = `Empty square. You hit it ${mine}×, the opponent ${theirs}×.`;
  } else if (piece.color === me) {
    summary = `Your ${PIECE_NAMES[piece.type]}: defended ${mine}×, attacked ${theirs}×.`;
  } else {
    summary = `Enemy ${PIECE_NAMES[piece.type]}: you attack it ${mine}×, it is defended ${theirs}×.`;
  }

  const pinnedHits = [...pinnedAttackers.w, ...pinnedAttackers.b];

  return (
    <div className="details">
      <h2>
        {squareName(focus)}
        {piece && <span className="muted"> · {describePiece(piece)}</span>}
      </h2>
      <p>{summary}</p>

      <h3 className="mine-heading">
        You ({COLOR_NAMES[me]}) · {mine}
      </h3>
      <AttackList attacks={attackers[me]} empty="None of your pieces reach this square." />

      <h3 className="theirs-heading">
        Opponent ({COLOR_NAMES[them]}) · {theirs}
      </h3>
      <AttackList attacks={attackers[them]} empty="No enemy piece reaches this square." />

      {pinnedHits.length > 0 && (
        <>
          <h3 className="pinned-heading">Pinned, not counted · {pinnedHits.length}</h3>
          <AttackList attacks={pinnedHits} empty="" />
        </>
      )}

      <PinList board={board} control={control} />
    </div>
  );
}

function PinList({ board, control }: { board: Board; control: Control }) {
  if (control.pins.length === 0) return null;
  return (
    <>
      <h3 className="pinned-heading">Pins</h3>
      <ul className="pin-list">
        {control.pins.map((p) => {
          const piece = board[p.square]!;
          const pinner = board[p.pinner]!;
          return (
            <li key={p.square}>
              {describePiece(piece)} on {squareName(p.square)} is pinned to its king by the{' '}
              {PIECE_NAMES[pinner.type]} on {squareName(p.pinner)}.
            </li>
          );
        })}
      </ul>
    </>
  );
}
