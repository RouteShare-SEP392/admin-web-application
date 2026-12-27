"use client";

import { useState, type PointerEvent } from "react";
import { Card } from "@/components/ui/misc";
import { formatNumber } from "@/lib/utils";

export interface TrendPoint { from: string; to: string; value: number }

const dayLabel = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
const pointLabel = ({ from, to }: TrendPoint) => from === to ? `ngày ${dayLabel(from)}` : `${dayLabel(from)} – ${dayLabel(to)}`;

/** One measure over time. Daily values are also in the page's table. */
export function TrendChart({ title, points, format = formatNumber }: {
  title: string;
  points: TrendPoint[];
  format?: (value: number) => string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = points.reduce((sum, { value }) => sum + value, 0);
  const max = Math.max(...points.map(({ value }) => value), 0);
  const last = Math.max(points.length - 1, 1);
  const active = hovered === null ? undefined : points[hovered];
  const x = (index: number) => (index / last) * 100;
  const y = (value: number) => 100 - (value / max) * 100;
  const line = points.map(({ value }, index) => `${x(index)},${y(value)}`).join(" ");

  function track(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - box.left) / box.width) * last);
    setHovered(Math.min(points.length - 1, Math.max(0, index)));
  }

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-sm text-muted">
          <strong className="font-semibold text-ink tabular-nums">{format(active ? active.value : total)}</strong>
          {` · ${active ? pointLabel(active) : "cả kỳ"}`}
        </p>
      </div>
      {max === 0 ? (
        <p className="flex h-40 items-center justify-center text-sm text-muted">Chưa có dữ liệu trong kỳ</p>
      ) : (
        <div role="img" aria-label={`${title}, cao nhất ${format(max)}. Số từng ngày ở bảng bên dưới.`}>
          <p className="mt-3 border-b border-dashed border-line pb-0.5 text-xs text-muted tabular-nums">{format(max)}</p>
          <div className="relative h-32 touch-pan-y border-b border-brand-200" onPointerMove={track} onPointerDown={track} onPointerLeave={() => setHovered(null)}>
            <svg className="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <polygon className="fill-brand-500/10" points={`0,100 ${line} 100,100`} />
              <polyline className="fill-none stroke-brand-600" points={line} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            {active && hovered !== null ? <>
              <span className="pointer-events-none absolute inset-y-0 w-px bg-brand-300" style={{ left: `${x(hovered)}%` }} />
              <span className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-brand-700 ring-2 ring-white" style={{ left: `${x(hovered)}%`, top: `${y(active.value)}%` }} />
            </> : null}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted tabular-nums">
            <span>{dayLabel(points[0].from)}</span>
            <span>{dayLabel(points[points.length - 1].to)}</span>
          </div>
        </div>
      )}
    </Card>
  );
}
