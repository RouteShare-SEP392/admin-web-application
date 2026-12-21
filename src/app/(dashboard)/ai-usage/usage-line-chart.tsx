import { useId, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/misc';

type Series = { label: string; color: string; values: (number | null)[]; dashed?: boolean };

const width = 560;
const height = 196;
const left = 64;
const right = 536;
const top = 14;
const bottom = 164;

export function UsageLineChart({ title, description, dates, series, format, axisFormat = format }: {
  title: string;
  description: string;
  dates: string[];
  series: Series[];
  format: (value: number) => string;
  axisFormat?: (value: number) => string;
}) {
  const gradientId = useId();
  const [active, setActive] = useState<number | null>(null);
  const selected = active === null ? null : Math.min(active, dates.length - 1);
  const max = Math.max(0, ...series.flatMap(line => line.values.map(value => value ?? 0)));
  const magnitude = max > 0 ? 10 ** Math.floor(Math.log10(max / 4)) : 1;
  const step = Math.ceil(max / 4 / magnitude || 1) * magnitude;
  const x = (index: number) => dates.length === 1 ? (left + right) / 2 : left + index * (right - left) / (dates.length - 1);
  const y = (value: number) => bottom - value * (bottom - top) / (4 * step);
  const stepCount = Math.min(dates.length - 1, 5);
  const labels = stepCount ? Array.from({ length: stepCount + 1 }, (_, i) => Math.round(i * (dates.length - 1) / stepCount)) : [0];
  const hasValues = series.some(line => line.values.some(value => value !== null));
  const dateLabel = (index: number) => `${dates[index].slice(8)}/${dates[index].slice(5, 7)}`;
  function selectPoint(event: React.PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - bounds.left) * width / bounds.width;
    const index = Math.round((position - left) * (dates.length - 1) / (right - left));
    setActive(Math.max(0, Math.min(dates.length - 1, index)));
  }

  return (
    <Card>
      <CardHeader title={title} description={description} />
      {hasValues ? <figure aria-label={`${title}. Dùng phím trái hoặc phải để xem theo ngày.`} tabIndex={0}
        className="min-w-0 rounded-b-2xl p-3 focus-visible:outline-2 focus-visible:outline-brand-600 sm:p-4"
        onBlur={() => setActive(null)}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          const direction = event.key === 'ArrowLeft' ? -1 : 1;
          setActive(selected === null ? (direction < 0 ? dates.length - 1 : 0) : Math.max(0, Math.min(dates.length - 1, selected + direction)));
        }}>
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block w-full"
          onPointerDown={selectPoint}
          onPointerMove={event => { if (event.pointerType === 'mouse') selectPoint(event); }}
          onPointerLeave={event => { if (event.pointerType === 'mouse') setActive(null); }}>
          <defs><linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={series[0].color} stopOpacity="0.15" />
            <stop offset="100%" stopColor={series[0].color} stopOpacity="0.02" />
          </linearGradient></defs>
          {[0, 1, 2, 3, 4].map(tick => <g key={tick}>
            <line x1={left} x2={right} y1={y(tick * step)} y2={y(tick * step)} className="stroke-line" strokeDasharray="4 4" />
            <text x={left - 9} y={y(tick * step)} textAnchor="end" dominantBaseline="central" className="fill-muted text-xs">{axisFormat(tick * step)}</text>
          </g>)}
          {labels.map(index => <text key={index} x={x(index)} y={bottom + 20} textAnchor="middle" className="fill-muted text-xs">{dateLabel(index)}</text>)}
          {series.map((line, lineIndex) => {
            const segments: { index: number; value: number }[][] = [];
            let segment: { index: number; value: number }[] = [];
            line.values.forEach((value, index) => {
              if (value === null) { segment = []; return; }
              if (!segment.length) segments.push(segment);
              segment.push({ index, value });
            });
            return <g key={line.label}>{segments.map(points => {
              const first = points[0];
              const last = points[points.length - 1];
              const path = points.map(({ index, value }, i) => `${i ? 'L' : 'M'}${x(index)},${y(value)}`).join(' ');
              return <g key={first.index}>
                {lineIndex === 0 && points.length > 1 && <path d={`${path} L${x(last.index)},${bottom} H${x(first.index)} Z`} fill={`url(#${gradientId})`} />}
                <path d={path} fill="none" stroke={line.color} strokeWidth="2.25" strokeDasharray={line.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
                {(dates.length <= 7 || points.length === 1) && points.map(({ index, value }) => <circle key={index} cx={x(index)} cy={y(value)} r="2.7" fill={line.color} />)}
              </g>;
            })}</g>;
          })}
          {selected !== null && <g>
            <line x1={x(selected)} x2={x(selected)} y1={top} y2={bottom} className="stroke-brand-400" strokeDasharray="3 4" />
            {series.map(line => {
              const value = line.values[selected];
              return value === null ? null : <circle key={line.label} cx={x(selected)} cy={y(value)} r="4" fill={line.color} stroke="white" strokeWidth="1.5" />;
            })}
          </g>}
        </svg>
        <figcaption className="flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-muted" aria-live="polite">
          {selected !== null && <strong className="text-ink">{dateLabel(selected)}</strong>}
          {series.map(line => {
            const value = selected === null ? null : line.values[selected];
            return <span key={line.label} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="w-3 border-t-2" style={{ borderColor: line.color, borderStyle: line.dashed ? 'dashed' : 'solid' }} />
              {line.label}{selected !== null && <strong className="text-ink">{value === null ? '—' : format(value)}</strong>}
            </span>;
          })}
        </figcaption>
      </figure> : <p className="grid min-h-44 place-items-center p-4 text-sm text-muted">Chưa có số liệu để vẽ biểu đồ.</p>}
    </Card>
  );
}
