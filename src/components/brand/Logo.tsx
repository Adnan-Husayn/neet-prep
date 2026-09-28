import { GraduationCap } from 'lucide-react';

/** App mark: primary rounded square with a graduation-cap glyph. */
export function Logo({ size = 32 }: { size?: number }) {
  const iconSize = Math.round(size * 0.58);
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-card"
      style={{ width: size, height: size }}
    >
      <GraduationCap style={{ width: iconSize, height: iconSize }} />
    </span>
  );
}
