import { getArrowDirection, isArrowFree, DIRECTION_VECTORS } from './logic';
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
  if (arrows.length === 0) return true;
  
  const activeArrows = new Set(arrows);
      // We need to know which arrow is in each cell
  const occupied = new Map<string, string>(); // key -> arrowId
  
  for (const arrow of arrows) {
    for (const seg of arrow.segments) {
      occupied.set(`${seg.x},${seg.y}`, arrow.id);
    }
  }

  let changed = true;
  while (changed && activeArrows.size > 0) {
    changed = false;
    for (const arrow of activeArrows) {
      const head = arrow.segments[arrow.segments.length - 1];
      const vec = DIRECTION_VECTORS[arrow.direction];
      let cx = head.x + vec.x;
      let cy = head.y + vec.y;
      let blocked = false;

      while (cx >= 0 && cx < grid.cols && cy >= 0 && cy < grid.rows) {
        const otherArrowId = occupied.get(`${cx},${cy}`);
        if (otherArrowId && otherArrowId !== arrow.id) {
          blocked = true;
          break;
        }
        cx += vec.x;
        cy += vec.y;
      }

      if (!blocked) {
        // Remove this arrow
        activeArrows.delete(arrow);
        for (const seg of arrow.segments) {
          occupied.delete(`${seg.x},${seg.y}`);
        }
        changed = true;
      }
    }
  }

  return activeArrows.size === 0;
}

export type Difficulty = 'Size 1' | 'Size 2' | 'Size 3' | 'Size 4' | 'Size 5' | 'Size 6' | 'Size 7' | 'Size 8' | 'Size 9' | 'Size 10';

export const DIFFICULTY_CONFIGS: Record<Difficulty, { size: number; targetArrowsFactor: number; minLen: number; maxLen: number }> = {
  'Size 1': { size: 6, targetArrowsFactor: 4.5, minLen: 2, maxLen: 4 },
  'Size 2': { size: 8, targetArrowsFactor: 4.2, minLen: 2, maxLen: 5 },
  'Size 3': { size: 12, targetArrowsFactor: 4.0, minLen: 3, maxLen: 6 },
  'Size 4': { size: 18, targetArrowsFactor: 4.5, minLen: 3, maxLen: 8 },
  'Size 5': { size: 26, targetArrowsFactor: 5.0, minLen: 4, maxLen: 10 },
  'Size 6': { size: 36, targetArrowsFactor: 6.0, minLen: 4, maxLen: 12 },
  'Size 7': { size: 48, targetArrowsFactor: 7.0, minLen: 5, maxLen: 15 },
  'Size 8': { size: 62, targetArrowsFactor: 8.0, minLen: 5, maxLen: 18 },
  'Size 9': { size: 78, targetArrowsFactor: 9.0, minLen: 6, maxLen: 22 },
  'Size 10': { size: 90, targetArrowsFactor: 10.0, minLen: 6, maxLen: 25 },
};

/** Returns grid dimensions and arrow count based on the current level number and difficulty. */
export function getLevelConfig(levelNumber: number, difficulty: Difficulty = 'Size 1'): {
  grid: GridSize;
  targetArrows: number;
  minLength: number;
  maxLength: number;
} {
  const config = DIFFICULTY_CONFIGS[difficulty];
  const baseSize = config.size;
  
  // Slightly increase size every 10 levels within difficulty, up to a limit
  const sizeIncrease = Math.floor((levelNumber - 1) / 10);
  const size = Math.min(baseSize + 10, baseSize + sizeIncrease);
  
  const targetArrows = Math.floor((size * size) / config.targetArrowsFactor);
  
  // Longer arrows for larger grids
  const minLength = config.minLen + Math.floor(sizeIncrease / 2);
  const maxLength = config.maxLen + sizeIncrease;

  return {
    grid: { rows: size, cols: size },
    targetArrows,
    minLength,
    maxLength,
  };
}

/** Generates a random guaranteed-solvable level for the given level number and difficulty. */
export function generateLevel(levelNumber: number, difficulty: Difficulty = 'Size 1'): {
  grid: GridSize;
  arrows: Arrow[];
} {
  const { grid, targetArrows, minLength, maxLength } = getLevelConfig(levelNumber, difficulty);
  
  // We'll track the best board we find even if it doesn't meet the target
  let bestBoard: { grid: GridSize, arrows: Arrow[] } | null = null;
  
  const dirs: Point[] = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  // Try building candidate boards until one passes the solvability check
  for (let attempt = 0; attempt < 50; attempt++) {
    const occupied = new Set<string>();
    const arrows: Arrow[] = [];

    const allCells: Point[] = [];
    const stepSize = grid.cols > 40 ? 2 : 1;
    for (let y = 0; y < grid.rows; y += stepSize) {
      for (let x = 0; x < grid.cols; x += stepSize) {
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

      arrows.push(candidateArrow);
      for (const p of segments) {
        occupied.add(`${p.x},${p.y}`);
      }
    }

    if (isLevelSolvable(grid, arrows)) {
      if (!bestBoard || arrows.length > bestBoard.arrows.length) {
        bestBoard = { grid, arrows };
      }
      if (arrows.length >= Math.max(2, Math.floor(targetArrows * 0.6))) {
        return { grid, arrows };
      }
    }
  }

  if (bestBoard && bestBoard.arrows.length >= 2) {
    return bestBoard;
  }

  // If we reach here, we couldn't find a good board in the given attempts.
  // To avoid infinite recursion, we just return the best solvable board we found if any,
  // or fall back to a smaller level number.
  
  if (levelNumber > 1) {
    return generateLevel(levelNumber - 1, difficulty);
  }

  // Last resort
  return { grid, arrows: [] };
}