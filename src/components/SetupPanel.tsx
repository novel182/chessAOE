import type { Color, Piece, PieceType } from '../engine/board';
import { describePiece, pieceGlyph } from '../ui/pieces';

/** What a click on the board does in setup: place this piece, or erase (null). */
export type SetupTool = Piece | null;

const TYPES: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];

interface Props {
  tool: SetupTool;
  onTool: (t: SetupTool) => void;
  turn: Color;
  onTurn: (c: Color) => void;
  onClear: () => void;
  onStartPosition: () => void;
  onDone: () => void;
  onCancel: () => void;
  error: string | null;
}

const sameTool = (a: SetupTool, b: SetupTool) =>
  a === b || (a !== null && b !== null && a.color === b.color && a.type === b.type);

export function SetupPanel({ tool, onTool, turn, onTurn, onClear, onStartPosition, onDone, onCancel, error }: Props) {
  return (
    <div className="controls">
      <section>
        <h2>Set up position</h2>
        <p className="muted">Pick a piece, then click squares to place it. Click a piece of the same kind to remove it.</p>
        {(['w', 'b'] as Color[]).map((color) => (
          <div key={color} className="palette" role="radiogroup" aria-label={color === 'w' ? 'White pieces' : 'Black pieces'}>
            {TYPES.map((type) => {
              const piece = { color, type };
              const active = sameTool(tool, piece);
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={describePiece(piece)}
                  className={`palette-piece ${color === 'w' ? 'white' : 'black'}${active ? ' active' : ''}`}
                  onClick={() => onTool(piece)}
                >
                  {pieceGlyph(piece)}
                </button>
              );
            })}
          </div>
        ))}
        <div className="row">
          <button
            type="button"
            className={`plain${tool === null ? ' active' : ''}`}
            aria-pressed={tool === null}
            onClick={() => onTool(null)}
          >
            Eraser
          </button>
          <button type="button" className="plain" onClick={onClear}>
            Clear board
          </button>
          <button type="button" className="plain" onClick={onStartPosition}>
            Starting position
          </button>
        </div>
      </section>

      <section>
        <h2>To move</h2>
        <div className="segmented" role="radiogroup" aria-label="To move">
          {(['w', 'b'] as Color[]).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === turn}
              className={c === turn ? 'active' : ''}
              onClick={() => onTurn(c)}
            >
              {c === 'w' ? 'White' : 'Black'}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="row">
          <button type="button" className="primary" onClick={onDone}>
            Start playing
          </button>
          <button type="button" className="plain" onClick={onCancel}>
            Cancel
          </button>
        </div>
        {error && <span className="error">{error}</span>}
      </section>
    </div>
  );
}
