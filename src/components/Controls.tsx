import { useState } from 'react';
import type { Color } from '../engine/board';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

interface Props {
  /** FEN of the position on the board right now. */
  fen: string;
  /** Loads a new position. Returns why it was rejected, or null if it loaded. */
  onLoadFen: (fen: string) => string | null;
  me: Color;
  onMe: (c: Color) => void;
  onFlip: () => void;
  status: string;
  canUndo: boolean;
  onUndo: () => void;
  onReset: () => void;
  onSetup: () => void;
}

const SIDES: { value: Color; label: string }[] = [
  { value: 'w', label: 'White' },
  { value: 'b', label: 'Black' },
];

export function Controls({ fen, onLoadFen, me, onMe, onFlip, status, canUndo, onUndo, onReset, onSetup }: Props) {
  return (
    <div className="controls">
      <section>
        <h2>Game</h2>
        <p className="status">{status}</p>
        <div className="row">
          <button type="button" className="plain" onClick={onUndo} disabled={!canUndo}>
            Undo
          </button>
          <button type="button" className="plain" onClick={onReset}>
            New game
          </button>
          <button type="button" className="plain" onClick={onSetup}>
            Set up position
          </button>
        </div>
      </section>

      <section>
        <h2>You play</h2>
        <div className="row">
          <div className="segmented" role="radiogroup" aria-label="You play">
            {SIDES.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={s.value === me}
                className={s.value === me ? 'active' : ''}
                onClick={() => onMe(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button type="button" className="plain" onClick={onFlip}>
            Flip board
          </button>
        </div>
      </section>

      {/* Keyed on the FEN so the box shows the new position after every move. */}
      <FenInput key={fen} fen={fen} onLoadFen={onLoadFen} />
    </div>
  );
}

function FenInput({ fen, onLoadFen }: { fen: string; onLoadFen: (fen: string) => string | null }) {
  const [draft, setDraft] = useState(fen);
  const [error, setError] = useState<string | null>(null);

  const load = () => setError(onLoadFen(draft.trim()));

  return (
    <section>
      <h2>Position (FEN)</h2>
      <textarea
        aria-label="FEN"
        spellCheck={false}
        rows={2}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            load();
          }
        }}
      />
      <div className="row">
        <button type="button" className="plain" onClick={load}>
          Load FEN
        </button>
        {error && <span className="error">{error}</span>}
      </div>
    </section>
  );
}
