import type { Arrow, Direction, GridSize, Point } from './types';

export const DIRECTION_VECTORS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export function getArrowDirection(segments: Point[]): Direction {
  const head = segments[segments.length - 1];
  const neck = segments[segments.length - 2];
  const dx = head.x - neck.x;
  const dy = head.y - neck.y;

  if (dx === 1) return 'RIGHT';
  if (dx === -1) return 'LEFT';
  if (dy === 1) return 'DOWN';
  return 'UP';
}

/**
 * Checks whether the ray straight ahead from the arrow's head to the grid edge
 * is clear of all other active arrows.
 */
export function isArrowFree(
  target: Arrow,
  allArrows: Arrow[],
  grid: GridSize,
  occupiedSet?: Set<string>
): boolean {
  const occupied = occupiedSet ?? new Set<string>();
  if (!occupiedSet) {
    for (const arrow of allArrows) {
      if (arrow.id === target.id || arrow.status === 'removed') continue;
      for (const seg of arrow.segments) {
        occupied.add(`${seg.x},${seg.y}`);
      }
    }
  }

  const head = target.segments[target.segments.length - 1];
  const vec = DIRECTION_VECTORS[target.direction];

  let cx = head.x + vec.x;
  let cy = head.y + vec.y;

  while (cx >= 0 && cx < grid.cols && cy >= 0 && cy < grid.rows) {
    if (occupied.has(`${cx},${cy}`)) {
      return false;
    }
    cx += vec.x;
    cy += vec.y;
  }

  return true;
}

/** Advances an arrow one cell forward along its own path (snake movement). */
export function stepArrowForward(arrow: Arrow): Arrow {
  const vec = DIRECTION_VECTORS[arrow.direction];
  const head = arrow.segments[arrow.segments.length - 1];
  const nextHead: Point = { x: head.x + vec.x, y: head.y + vec.y };
  return {
    ...arrow,
    segments: [...arrow.segments.slice(1), nextHead],
  };
}

/** Returns true once every segment of the arrow has left the grid. */
export function isArrowOffBoard(arrow: Arrow, grid: GridSize): boolean {
  return arrow.segments.every(
    (p) => p.x < 0 || p.x >= grid.cols || p.y < 0 || p.y >= grid.rows
  );
}

/** A simple, guaranteed-solvable 6x6 test level. */
export function createTestLevel(): { grid: GridSize; arrows: Arrow[] } {
  const raw: { id: string; color: string; segments: Point[] }[] = [
    {
      id: 'a1',
      color: '#1e293b',
      // Points RIGHT at (5,0) -> immediately free
      segments: [
        { x: 2, y: 1 },
        { x: 2, y: 0 },
        { x: 3, y: 0 },
        { x: 4, y: 0 },
        { x: 5, y: 0 },
      ],
    },
    {
      id: 'a2',
      color: '#1e293b',
      // Points UP at (4,2) -> blocked by a1 at (4,0) until a1 leaves
      segments: [
        { x: 2, y: 3 },
        { x: 3, y: 3 },
        { x: 4, y: 3 },
        { x: 4, y: 2 },
      ],
    },
    {
      id: 'a3',
      color: '#1e293b',
      // Points LEFT at (1,2) -> immediately free
      segments: [
        { x: 1, y: 4 },
        { x: 1, y: 3 },
        { x: 1, y: 2 },
        { x: 0, y: 2 },
      ],
    },
    {
      id: 'a4',
      color: '#1e293b',
      // Points DOWN at (3,5) -> immediately free
      segments: [
        { x: 5, y: 4 },
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 3, y: 5 },
      ],
    },
    {
      id: 'a5',
      color: '#1e293b',
      // Points RIGHT at (2,4) -> blocked by a4 at (3,4) until a4 leaves
      segments: [
        { x: 0, y: 5 },
        { x: 1, y: 5 },
        { x: 2, y: 5 },
        { x: 2, y: 4 },
      ],
    },
  ];

  return {
    grid: { rows: 6, cols: 6 },
    arrows: raw.map((item) => ({
      ...item,
      direction: getArrowDirection(item.segments),
      status: 'idle',
    })),
  };
}