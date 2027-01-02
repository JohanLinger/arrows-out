import type { Arrow, GridSize } from '../game/types';

interface BoardProps {
    grid: GridSize;
    arrows: Arrow[];
    hintedArrowId: string | null;
    onArrowClick: (id: string) => void;
}

function buildArrowHeadPoints(
    x: number,
    y: number,
    direction: Arrow['direction'],
    size = 11
): string {
    switch (direction) {
        case 'RIGHT':
            return `${x + size},${y} ${x - size * 0.7},${y - size * 0.75} ${x - size * 0.7},${y + size * 0.75}`;
        case 'LEFT':
            return `${x - size},${y} ${x + size * 0.7},${y - size * 0.75} ${x + size * 0.7},${y + size * 0.75}`;
        case 'UP':
            return `${x},${y - size} ${x - size * 0.75},${y + size * 0.7} ${x + size * 0.75},${y + size * 0.7}`;
        case 'DOWN':
            return `${x},${y + size} ${x - size * 0.75},${y - size * 0.7} ${x + size * 0.75},${y - size * 0.7}`;
    }
}

export function Board({ grid, arrows, hintedArrowId, onArrowClick }: BoardProps) {
    const cellSize = Math.min(60, Math.floor(800 / Math.max(grid.cols, grid.rows, 10)));
    const padding = Math.max(12, Math.floor(cellSize * 0.4));
    
    const width = grid.cols * cellSize + padding * 2;
    const height = grid.rows * cellSize + padding * 2;
    const arrowHeadSize = Math.max(4, Math.floor(cellSize * 0.18));
    const strokeWidth = Math.max(2, Math.floor(cellSize * 0.13));

    const toPx = (val: number) => padding + val * cellSize + cellSize / 2;

    const visibleArrows = arrows.filter((a) => a.status !== 'removed');

    return (
        <div
            style={{
                background: '#ffffff',
                borderRadius: 20,
                boxShadow: '0 8px 30px rgba(15, 23, 42, 0.08)',
                padding: 12,
                display: 'inline-block',
                touchAction: 'none',
            }}
        >
            <svg
                viewBox={`0 0 ${width} ${height}`}
                style={{
                    width: 'min(95vw, 800px)',
                    height: 'auto',
                    display: 'block',
                    overflow: 'hidden',
                }}
            >
                {/* Subtle grid dots - only render if the grid is small enough to avoid lag */}
                {grid.cols <= 40 && Array.from({ length: grid.rows }).map((_, r) =>
                    Array.from({ length: grid.cols }).map((__, c) => (
                        <circle
                            key={`dot-${r}-${c}`}
                            cx={toPx(c)}
                            cy={toPx(r)}
                            r={cellSize * 0.04}
                            fill="#e2e8f0"
                        />
                    ))
                )}

                {/* Arrows */}
                {visibleArrows.map((arrow) => {
                        const pathD = arrow.segments
                            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toPx(p.x)} ${toPx(p.y)}`)
                            .join(' ');
                        const head = arrow.segments[arrow.segments.length - 1];
                        const headX = toPx(head.x);
                        const headY = toPx(head.y);

                        const isHinted = arrow.id === hintedArrowId && arrow.status === 'idle';
                        const color =
                            arrow.status === 'blocked'
                                ? '#ef4444'
                                : arrow.status === 'moving'
                                    ? '#2563eb'
                                    : isHinted
                                        ? '#f59e0b'
                                        : arrow.color;

                        return (
                            <g
                                key={arrow.id}
                                onClick={() => onArrowClick(arrow.id)}
                                style={{ cursor: 'pointer' }}
                                className={
                                    arrow.status === 'blocked'
                                        ? 'arrow-shake'
                                        : isHinted
                                            ? 'arrow-pulse'
                                            : ''
                                }
                            >
                                {/* Invisible wider hit area for comfortable touch/click */}
                                <path
                                    d={pathD}
                                    fill="none"
                                    stroke="transparent"
                                    strokeWidth={cellSize * 0.5}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />

                                {/* Visible arrow body */}
                                <path
                                    d={pathD}
                                    fill="none"
                                    stroke={color}
                                    strokeWidth={isHinted ? strokeWidth + 2 : strokeWidth}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />

                                {/* Arrow head */}
                                <polygon
                                    points={buildArrowHeadPoints(headX, headY, arrow.direction, arrowHeadSize)}
                                    fill={color}
                                />
                            </g>
                        );
                    })}
            </svg>
        </div>
    );
}