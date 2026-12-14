type Props = {
  value: number;
  max: number;
  label: string;
  /** Affiche « 3/8 » à droite. */
  showCount?: boolean;
  tone?: 'accent' | 'success';
  size?: 'sm' | 'md';
};

export function ProgressBar({
  value,
  max,
  label,
  showCount = false,
  tone = 'accent',
  size = 'md',
}: Props) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} sur ${max}`}
        className={`relative flex-1 overflow-hidden rounded-full bg-border ${size === 'sm' ? 'h-1.5' : 'h-2.5'}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${tone === 'success' ? 'bg-success' : 'bg-accent'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showCount && (
        <span
          className="min-w-10 text-right text-xs font-medium tabular-nums text-muted"
          aria-hidden="true"
        >
          {value}/{max}
        </span>
      )}
    </div>
  );
}
