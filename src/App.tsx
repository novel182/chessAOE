import { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import { type Board as BoardType, type Color, boardFromFen, boardToFen, opposite } from './engine/board';
import { computeControl } from './engine/control';
import {
  type PlayedMove,
  type PromotionPiece,
  fenError,
  legalTargets,
  moveFor,
  needsPromotion,
  replay,
  statusText,
} from './game/game';
import { Board } from './components/Board';
import { Controls, START_FEN } from './components/Controls';
import { type SetupTool, SetupPanel } from './components/SetupPanel';
import { PromotionPicker } from './components/PromotionPicker';
import { SquareDetails } from './components/SquareDetails';
import type { CountDisplay } from './ui/display';

const NO_TARGETS = new Set<number>();

/** While setting up, the hand-made board and whose turn it will be. */
interface Setup {
  board: BoardType;
  turn: Color;
  tool: SetupTool;
  error: string | null;
}

export default function App() {
  // The game is the position we started from plus the moves played since.
  const [startFen, setStartFen] = useState(START_FEN);
  const [moves, setMoves] = useState<PlayedMove[]>([]);
  // Non-null while in setup mode.
  const [setup, setSetup] = useState<Setup | null>(null);

  const [me, setMe] = useState<Color>('w');
  const [flipped, setFlipped] = useState(false);
  const [display, setDisplay] = useState<CountDisplay>('numbers');
  const [flatHeat, setFlatHeat] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  // A pawn move to the last rank waiting for the player to choose a piece.
  const [promoting, setPromoting] = useState<{ from: number; to: number } | null>(null);

  const game = useMemo(() => replay(startFen, moves), [startFen, moves]);
  const fen = game.fen();
  const gameBoard = useMemo(() => boardFromFen(fen), [fen]);

  // In setup mode the board being edited is shown (and counted) instead of the game.
  const board = setup ? setup.board : gameBoard;
  const control = useMemo(() => computeControl(board), [board]);
  const targets = useMemo(
    () => (setup || selected === null ? NO_TARGETS : legalTargets(game, selected)),
    [setup, game, selected],
  );

  const bottom = flipped ? opposite(me) : me;
  const flip = useCallback(() => setFlipped((f) => !f), []);

  // F flips the board, unless the player is typing (e.g. in the FEN box).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      flip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip]);

  const onPlayClick = (sq: number) => {
    if (selected !== null && targets.has(sq)) {
      if (needsPromotion(game, selected, sq)) {
        setPromoting({ from: selected, to: sq });
        return; // the picker finishes the move
      }
      play(moveFor(game, selected, sq));
      return;
    }
    // Pick up a piece of the side to move; clicking it again, or anywhere else, puts it down.
    const piece = board[sq];
    setSelected(piece && piece.color === game.turn() && sq !== selected ? sq : null);
  };

  const play = (move: PlayedMove | null) => {
    if (move) setMoves([...moves, move]);
    setSelected(null);
    setPromoting(null);
  };

  const onPromote = (piece: PromotionPiece) => {
    if (promoting) play(moveFor(game, promoting.from, promoting.to, piece));
  };

  const cancelPromotion = useCallback(() => setPromoting(null), []);

  const onSetupClick = (sq: number) => {
    if (!setup) return;
    const next = [...setup.board];
    const here = next[sq];
    const { tool } = setup;
    const same = here && tool && here.color === tool.color && here.type === tool.type;
    next[sq] = tool && !same ? { ...tool } : null;
    setSetup({ ...setup, board: next, error: null });
  };

  const onLoadFen = (next: string): string | null => {
    const error = fenError(next);
    if (error) return error;
    setStartFen(next);
    setMoves([]);
    setSelected(null);
    setPromoting(null);
    return null;
  };

  const startSetup = () => {
    setSelected(null);
    setPromoting(null);
    setSetup({ board: [...gameBoard], turn: game.turn(), tool: { color: 'w', type: 'p' }, error: null });
  };

  const finishSetup = () => {
    if (!setup) return;
    const error = onLoadFen(boardToFen(setup.board, setup.turn));
    if (error) setSetup({ ...setup, error });
    else setSetup(null);
  };

  return (
    <div className="app">
      <header>
        <h1>Square Control</h1>
        <p className="muted">How many pieces attack and defend every square.</p>
      </header>

      <main>
        <div className="board-column">
          <div className="board-wrap">
            <Board
              board={board}
              control={control}
              me={me}
              display={display}
              flatHeat={flatHeat}
              bottom={bottom}
              focus={hovered}
              selected={selected}
              targets={targets}
              onHover={setHovered}
              onSquareClick={setup ? onSetupClick : onPlayClick}
            />
            {promoting && (
              <PromotionPicker color={game.turn()} onPick={onPromote} onCancel={cancelPromotion} />
            )}
          </div>
          <div className="board-toolbar">
            <DisplaySwitch value={display} onChange={setDisplay} flatHeat={flatHeat} onFlatHeat={setFlatHeat} />
            <button
              type="button"
              className="plain"
              onClick={flip}
              aria-pressed={flipped}
              title="Flip board (F)"
            >
              ⇅ Flip board
            </button>
          </div>
          <Legend display={display} />
        </div>

        <aside>
          {setup ? (
            <SetupPanel
              tool={setup.tool}
              onTool={(tool) => setSetup({ ...setup, tool })}
              turn={setup.turn}
              onTurn={(turn) => setSetup({ ...setup, turn, error: null })}
              onClear={() => setSetup({ ...setup, board: new Array(64).fill(null), error: null })}
              onStartPosition={() => setSetup({ ...setup, board: boardFromFen(START_FEN), turn: 'w', error: null })}
              onDone={finishSetup}
              onCancel={() => setSetup(null)}
              error={setup.error}
            />
          ) : (
            <Controls
              fen={fen}
              onLoadFen={onLoadFen}
              me={me}
              onMe={setMe}
              status={statusText(game)}
              canUndo={moves.length > 0}
              onUndo={() => {
                setMoves(moves.slice(0, -1));
                setSelected(null);
                setPromoting(null);
              }}
              onReset={() => onLoadFen(START_FEN)}
              onSetup={startSetup}
            />
          )}
          <SquareDetails board={board} control={control} me={me} focus={hovered} />
        </aside>
      </main>
    </div>
  );
}

const DISPLAYS: { value: CountDisplay; label: string }[] = [
  { value: 'numbers', label: 'Numbers' },
  { value: 'heatmap', label: 'Heatmap' },
  { value: 'off', label: 'Off' },
];

function DisplaySwitch({
  value,
  onChange,
  flatHeat,
  onFlatHeat,
}: {
  value: CountDisplay;
  onChange: (d: CountDisplay) => void;
  flatHeat: boolean;
  onFlatHeat: (flat: boolean) => void;
}) {
  return (
    <div className="display-switch">
      <span className="muted">Counts</span>
      <div className="segmented" role="radiogroup" aria-label="Counts">
        {DISPLAYS.map((d) => (
          <button
            key={d.value}
            type="button"
            role="radio"
            aria-checked={d.value === value}
            className={d.value === value ? 'active' : ''}
            onClick={() => onChange(d.value)}
          >
            {d.label}
          </button>
        ))}
      </div>
      {value === 'heatmap' && (
        <label className="checkbox">
          <input type="checkbox" checked={flatHeat} onChange={(e) => onFlatHeat(e.target.checked)} />
          One shade
        </label>
      )}
    </div>
  );
}

function Legend({ display }: { display: CountDisplay }) {
  return (
    <ul className="legend">
      {display === 'numbers' && (
        <>
          <li>
            <span className="badge badge-mine static">2</span> your pieces
          </li>
          <li>
            <span className="badge badge-theirs static">2</span> enemy pieces
          </li>
        </>
      )}
      {display === 'heatmap' && (
        <>
          <li>
            <span className="swatch heat-mine" /> you have more pieces on it
          </li>
          <li>
            <span className="swatch heat-theirs" /> the enemy has more
          </li>
        </>
      )}
      {display !== 'off' && (
        <>
          <li>
            <span className="swatch out-target" /> enemy piece outnumbered
          </li>
          <li>
            <span className="swatch out-danger" /> your piece outnumbered
          </li>
        </>
      )}
      <li>
        <span className="swatch pinned" /> pinned piece
      </li>
    </ul>
  );
}
