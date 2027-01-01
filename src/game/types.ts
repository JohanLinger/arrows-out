export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type ArrowStatus = 'idle' | 'moving' | 'blocked' | 'removed';

export interface Point {
  x: number; // Column index (0..cols-1)
  y: number; // Row index (0..rows-1)
}

export interface GridSize {
  rows: number;
  cols: number;
}

export interface Arrow {
  id: string;
  /** Ordered from tail (index 0) to head (last index). */
  segments: Point[];
  direction: Direction;
  color: string;
  status: ArrowStatus;
}