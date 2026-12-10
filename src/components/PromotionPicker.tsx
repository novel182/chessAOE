import { useEffect } from 'react';
import type { Color } from '../engine/board';
import type { PromotionPiece } from '../game/game';
import { describePiece, pieceGlyph } from '../ui/pieces';

const CHOICES: PromotionPiece[] = ['q', 'r', 'b', 'n'];

interface Props {
  color: Color;
  onPick: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

/** Covers the board and asks which piece the pawn becomes. Clicking outside or Escape cancels the move. */
export function PromotionPicker({ color, onPick, onCancel }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="promotion-backdrop" onClick={onCancel}>
      <div
        className="promotion-picker"
        role="dialog"
        aria-label="Promote pawn to"
        onClick={(e) => e.stopPropagation()}
      >
        <p>Promote to</p>
        <div className="promotion-choices">
          {CHOICES.map((type, i) => {
            const piece = { color, type };
            return (
              <button
                key={type}
                type="button"
                autoFocus={i === 0}
                aria-label={describePiece(piece)}
                className={`promotion-choice ${color === 'w' ? 'white' : 'black'}`}
                onClick={() => onPick(type)}
              >
                {pieceGlyph(piece)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
