// src/app/(dashboard)/_components/dashboard/MiniDonut.tsx
type MiniDonutProps = {
  segments: { value: number; color: string }[];
  label: string;
};

export function MiniDonut({ segments, label }: MiniDonutProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const stops = segments
    .reduce<{ end: number; stops: string[] }>(
      (state, { value, color }) => {
        const start = state.end;
        const end = start + (value / total) * 360;
        return { end, stops: [...state.stops, `${color} ${start}deg ${end}deg`] };
      },
      { end: 0, stops: [] },
    )
    .stops.join(", ");

  return (
    <div
      role="img"
      aria-label={label}
      className="relative h-11 w-11 shrink-0 rounded-full"
      style={{ background: `conic-gradient(${stops})` }}
    >
      <div className="absolute inset-[9px] rounded-full bg-[#fffdfa]" />
    </div>
  );
}
