import { getArrowDirection, isArrowFree } from './logic';
import type { Arrow, GridSize, Point } from './types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Verifies that 100% of arrows can be cleared without deadlock by repeatedly
 * removing any currently free arrow until either the board is empty or stuck.
 */
export function isLevelSolvable(grid: GridSize, arrows: Arrow[]): boolean {
  let remaining = arrows.map((a) => ({ ...a, status: 'idle' as const }));

  while (remaining.length > 0) {
    const freeIdx = remaining.findIndex((arrow) =>
      isArrowFree(arrow, remaining, grid)
    );
    if (freeIdx === -1) {
      return false; // Deadlock detected
    }
    remaining = remaining.filter((_, i) => i !== freeIdx);
  }

  return true;
}

/** Returns grid dimensions and arrow count based on the current level number. */
export function getLevelConfig(levelNumber: number): {
  grid: GridSize;
  targetArrows: number;
  minLength: number;
  maxLength: number;
} {
  if (levelNumber <= 2) {
    return { grid: { rows: 6, cols: 6 }, targetArrows: 6, minLength: 2, maxLength: 4 };
  }
  if (levelNumber <= 5) {
    return { grid: { rows: 7, cols: 7 }, targetArrows: 9, minLength: 2, maxLength: 5 };
  }
  if (levelNumber <= 10) {
    return { grid: { rows: 8, cols: 8 }, targetArrows: 13, minLength: 3, maxLength: 6 };
  }
  const size = Math.min(12, 8 + Math.floor((levelNumber - 10) / 5));
  return {
    grid: { rows: size, cols: size },
    targetArrows: Math.floor((size * size) / 4.2),
    minLength: 3,
    maxLength: 7,
  };
}

/** Generates a random guaranteed-solvable level for the given level number. */
export function generateLevel(levelNumber: number): {
  grid: GridSize;
  arrows: Arrow[];
} {
  const { grid, targetArrows, minLength, maxLength } = getLevelConfig(levelNumber);
  const dirs: Point[] = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  // Try building candidate boards until one passes the solvability check
  for (let attempt = 0; attempt < 250; attempt++) {
    const occupied = new Set<string>();
    const arrows: Arrow[] = [];

    const allCells: Point[] = [];
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        allCells.push({ x, y });
      }
    }

    const candidates = shuffle(allCells);

    for (const start of candidates) {
      if (arrows.length >= targetArrows) break;
      const startKey = `${start.x},${start.y}`;
      if (occupied.has(startKey)) continue;

      const desiredLen = randInt(minLength, maxLength);
      const segments: Point[] = [start];
      const localVisited = new Set<string>([startKey]);

      let curr = start;
      for (let step = 1; step < desiredLen; step++) {
        const neighbors = shuffle(dirs)
          .map((d) => ({ x: curr.x + d.x, y: curr.y + d.y }))
          .filter(
            (p) =>
              p.x >= 0 &&
              p.x < grid.cols &&
              p.y >= 0 &&
              p.y < grid.rows &&
              !occupied.has(`${p.x},${p.y}`) &&
              !localVisited.has(`${p.x},${p.y}`)
          );

        if (neighbors.length === 0) break;
        curr = neighbors[0];
        segments.push(curr);
        localVisited.add(`${curr.x},${curr.y}`);
      }

      if (segments.length < 2) continue;

      const direction = getArrowDirection(segments);
      const candidateArrow: Arrow = {
        id: `arrow-${levelNumber}-${arrows.length}`,
        segments,
        direction,
        color: '#1e293b',
        status: 'idle',
      };

      // Tentatively add and check if the board stays solvable
      const nextArrows = [...arrows, candidateArrow];
      if (isLevelSolvable(grid, nextArrows)) {
        arrows.push(candidateArrow);
        for (const p of segments) {
          occupied.add(`${p.x},${p.y}`);
        }
      }
    }

    if (arrows.length >= Math.max(4, Math.floor(targetArrows * 0.75))) {
      return { grid, arrows };
    }
  }

  // Fallback: guarantee at least a small solvable set
  return generateLevel(Math.max(1, levelNumber - 1));
}