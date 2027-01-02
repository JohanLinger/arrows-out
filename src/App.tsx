import { useEffect, useState } from 'react';
import { Board } from './components/Board';
import { generateLevel, type Difficulty, DIFFICULTY_CONFIGS } from './game/generator';
import {
  isArrowFree,
  isArrowOffBoard,
  stepArrowForward,
} from './game/logic';
import type { Arrow, GridSize } from './game/types';
import './App.css';

const MAX_LIVES = 3;

export default function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>('Size 1');
  const [levelNumber, setLevelNumber] = useState(1);
  const [{ grid, arrows }, setLevel] = useState<{
    grid: GridSize;
    arrows: Arrow[];
  }>(() => generateLevel(1, 'Size 1'));

  const [lives, setLives] = useState(MAX_LIVES);
  const [hintedArrowId, setHintedArrowId] = useState<string | null>(null);
  const [history, setHistory] = useState<Arrow[][]>([]);

  const totalCount = arrows.length;
  const removedCount = arrows.filter((a) => a.status === 'removed').length;
  const progress =
      totalCount > 0 ? Math.round((removedCount / totalCount) * 100) : 0;
  const hasWon = totalCount > 0 && removedCount === totalCount;
  const isGameOver = lives <= 0 && !hasWon;

  // Animate moving arrows forward step by step
  useEffect(() => {
    const anyMoving = arrows.some((a) => a.status === 'moving');
    if (!anyMoving) return;

    const timer = window.setTimeout(() => {
      setLevel((prev) => {
        const nextArrows: Arrow[] = prev.arrows.map((arrow) => {
          if (arrow.status !== 'moving') return arrow;
          const next = stepArrowForward(arrow);
          if (isArrowOffBoard(next, prev.grid)) {
            return { ...next, status: 'removed' };
          }
          return next;
        });
        return { ...prev, arrows: nextArrows };
      });
    }, 65);

    return () => window.clearTimeout(timer);
  }, [arrows]);

  function loadLevel(num: number, diff: Difficulty = difficulty) {
    const safeNum = Math.max(1, num);
    const actualDiff = num === 1 && diff !== difficulty ? diff : difficulty;
    setLevelNumber(safeNum);
    setDifficulty(actualDiff);
    setLevel(generateLevel(safeNum, actualDiff));
    setLives(MAX_LIVES);
    setHintedArrowId(null);
    setHistory([]);
  }

  function handleArrowClick(id: string) {
    if (isGameOver || hasWon) return;

    setLevel((prev) => {
      const target = prev.arrows.find((a) => a.id === id);
      if (!target || target.status !== 'idle') return prev;

      if (isArrowFree(target, prev.arrows, prev.grid)) {
        // Save snapshot for Undo before removing
        setHistory((h) => [...h, prev.arrows]);
        if (hintedArrowId === id) setHintedArrowId(null);

        return {
          ...prev,
          arrows: prev.arrows.map((a) =>
              a.id === id ? { ...a, status: 'moving' } : a
          ),
        };
      }

      // Blocked move: shake and lose a life
      setLives((l) => Math.max(0, l - 1));
      window.setTimeout(() => {
        setLevel((curr) => ({
          ...curr,
          arrows: curr.arrows.map((a) =>
              a.id === id && a.status === 'blocked' ? { ...a, status: 'idle' } : a
          ),
        }));
      }, 320);

      return {
        ...prev,
        arrows: prev.arrows.map((a) =>
            a.id === id ? { ...a, status: 'blocked' } : a
        ),
      };
    });
  }

  function handleHint() {
    if (isGameOver || hasWon) return;
    const free = arrows.find(
        (a) => a.status === 'idle' && isArrowFree(a, arrows, grid)
    );
    if (free) {
      setHintedArrowId(free.id);
    }
  }

  function handleUndo() {
    if (history.length === 0 || isGameOver) return;
    const previousSnapshot = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLevel((prev) => ({
      ...prev,
      arrows: previousSnapshot,
    }));
    setHintedArrowId(null);
  }

  function handleRestart() {
    loadLevel(levelNumber);
  }

  return (
      <div className="app">
        <header className="top-bar">
          <div className="difficulty-selector">
            <select
                className="pill select-pill"
                value={difficulty}
                onChange={(e) => loadLevel(1, e.target.value as Difficulty)}
            >
              {(Object.keys(DIFFICULTY_CONFIGS) as Difficulty[]).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
              ))}
            </select>
          </div>

          <div className="pill-group">
            <button
                className="btn"
                onClick={() => loadLevel(levelNumber - 1)}
                disabled={levelNumber <= 1}
            >
              &lt;
            </button>
            <div className="pill">Lvl {levelNumber}</div>
            <button className="btn" onClick={() => loadLevel(levelNumber + 1)}>
              &gt;
            </button>
          </div>

          <div className="pill lives" title="Lives remaining">
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <span key={i} className={i < lives ? 'heart on' : 'heart off'}>
              ▲
            </span>
            ))}
          </div>

          <div className="pill">{progress}%</div>
        </header>

        <main className="stage">
          <Board
              grid={grid}
              arrows={arrows}
              hintedArrowId={hintedArrowId}
              onArrowClick={handleArrowClick}
          />

          {hasWon && (
              <div className="win-banner">
                <h2>Cleared!</h2>
                <button
                    className="btn primary"
                    onClick={() => loadLevel(levelNumber + 1)}
                >
                  Next Level
                </button>
              </div>
          )}

          {isGameOver && (
              <div className="win-banner">
                <h2>Out of moves</h2>
                <button className="btn primary" onClick={handleRestart}>
                  Retry Level
                </button>
              </div>
          )}
        </main>

        <footer className="bottom-bar">
          <button
              className="btn"
              onClick={handleUndo}
              disabled={history.length === 0 || isGameOver}
          >
            Undo
          </button>
          <button
              className="btn hint-btn"
              onClick={handleHint}
              disabled={hasWon || isGameOver}
          >
            Hint
          </button>
          <button className="btn" onClick={handleRestart}>
            New
          </button>
        </footer>
      </div>
  );
}