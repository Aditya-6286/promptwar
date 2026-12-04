import { cn } from '@/lib/utils';

export function Progress({
  value,
  label = 'Progress',
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.round(Math.max(0, Math.min(100, value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-slate-800/90',
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500 transition-all duration-300"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-xl bg-slate-800/70',
        className,
      )}
    />
  );
}
