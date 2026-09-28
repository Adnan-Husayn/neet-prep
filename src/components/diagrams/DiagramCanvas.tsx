import { useRef } from 'react';
import { toPercentCoords } from '@/lib/diagrams';
import { cn } from '@/lib/utils';
import type { Diagram } from '@/types/content';

export interface CanvasMark {
  x: number;
  y: number;
  /** 'hit' | 'miss' — shown after the user answers. */
  kind: 'hit' | 'miss';
}

/**
 * Renders a diagram (seed SVG or user-imported image) with absolutely
 * positioned hotspot markers. All coordinates are percent-based so the
 * overlay tracks the image at any size.
 */
export default function DiagramCanvas({
  diagram,
  showLabels = true,
  highlightedLabelId,
  marks = [],
  interactive = false,
  onCanvasClick,
  labelPrompt,
}: {
  diagram: Diagram;
  showLabels?: boolean;
  highlightedLabelId?: string;
  marks?: CanvasMark[];
  interactive?: boolean;
  onCanvasClick?: (x: number, y: number) => void;
  /** Screen-reader description of the current task. */
  labelPrompt?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function handleClick(e: React.MouseEvent) {
    if (!interactive || !onCanvasClick || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const { x, y } = toPercentCoords(rect, e.clientX, e.clientY);
    onCanvasClick(Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  }

  return (
    <div
      ref={ref}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? (labelPrompt ?? 'Diagram — click a hotspot') : diagram.title}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (interactive && e.key === 'Enter' && ref.current) {
          // Keyboard users: center-click fallback is not meaningful for
          // hotspot practice; MCQ mode provides the accessible alternative.
          e.preventDefault();
        }
      }}
      className={cn(
        'relative w-full select-none overflow-hidden rounded-xl border bg-card',
        interactive && 'cursor-crosshair',
      )}
    >
      {diagram.imageDataUrl ? (
        <img src={diagram.imageDataUrl} alt={diagram.title} className="block h-auto w-full" draggable={false} />
      ) : (
        <div
          className="[&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: diagram.svg }}
        />
      )}

      {diagram.labels.map((label) => {
        const highlighted = label.id === highlightedLabelId;
        return (
          <div key={label.id} className="pointer-events-none absolute" style={{ left: `${label.x}%`, top: `${label.y}%` }}>
            <span
              className={cn(
                'block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow',
                highlighted ? 'animate-ping bg-primary' : 'bg-primary/80',
              )}
              aria-hidden
            />
            {showLabels && (
              <span className="absolute -translate-x-1/2 -translate-y-[140%] whitespace-nowrap rounded-md bg-foreground px-2 py-0.5 text-xs font-medium text-background shadow">
                {label.text}
              </span>
            )}
          </div>
        );
      })}

      {marks.map((m, i) => (
        <div key={i} className="pointer-events-none absolute" style={{ left: `${m.x}%`, top: `${m.y}%` }}>
          <span
            className={cn(
              'block h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-transparent',
              m.kind === 'hit' ? 'border-green-500' : 'border-red-500',
            )}
            aria-hidden
          />
        </div>
      ))}
    </div>
  );
}
