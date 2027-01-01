import type { Arrow, GridSize } from '../game/types';

interface BoardProps {
    grid: GridSize;
    arrows: Arrow[];
    hintedArrowId: string | null;
    onArrowClick: (id: string) => void;
}

const CELL_SIZE = 60;
const PADDING = 24;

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
    const width = grid.cols * CELL_SIZE + PADDING * 2;
    const height = grid.rows * CELL_SIZE + PADDING * 2;

    const toPx = (val: number) => PADDING + val * CELL_SIZE + CELL_SIZE / 2;

    return (
        <div
            style={{
                background: '#ffffff',
                borderRadius: 20,
                boxShadow: '0 8px 30px rgba(15, 23, 42, 0.08)',
                padding: 12,
                display: 'inline-block',
                touchAction: 'manipulation',
            }}
        >
            <svg
                viewBox={`0 0 ${width} ${height}`}
                style={{
                    width: 'min(90vw, 420px)',
                    height: 'auto',
                    display: 'block',
                    overflow: 'hidden',
                }}
            >
                {/* Subtle grid dots */}
                {Array.from({ length: grid.rows }).map((_, r) =>
                    Array.from({ length: grid.cols }).map((__, c) => (
                        <circle
                            key={`dot-${r}-${c}`}
                            cx={toPx(c)}
                            cy={toPx(r)}
                            r={2.5}
                            fill="#e2e8f0"
                        />
                    ))
                )}

                {/* Arrows */}
                {arrows
                    .filter((a) => a.status !== 'removed')
                    .map((arrow) => {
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
                                    strokeWidth={30}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />

                                {/* Visible arrow body */}
                                <path
                                    d={pathD}
                                    fill="none"
                                    stroke={color}
                                    strokeWidth={isHinted ? 10 : 8}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />

                                {/* Arrow head */}
                                <polygon
                                    points={buildArrowHeadPoints(headX, headY, arrow.direction)}
                                    fill={color}
                                />
                            </g>
                        );
                    })}
            </svg>
        </div>
    );
}