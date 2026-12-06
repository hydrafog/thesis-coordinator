import React from "react";

export interface BrailleBarProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: number;
  max?: number;
  completed?: boolean;
}

export function BrailleBar({
  label,
  value,
  max = 100,
  completed = false,
  className = "",
  ...props
}: BrailleBarProps) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(
    0,
    Math.min(100, Math.round((value / safeMax) * 100)),
  );
  const isComplete = completed || percent >= 100;

  return (
    <div
      className={`braille-track ${className}`.trim()}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={value}
      {...props}
    >
      <span
        className="braille-fill"
        data-complete={isComplete}
        style={{ ["--progress" as string]: `${percent}%` }}
      />
    </div>
  );
}

export interface CapacityBarProps extends React.HTMLAttributes<HTMLDivElement> {
  used: number;
  max: number;
}

export function CapacityBar({ used, max, ...props }: CapacityBarProps) {
  return (
    <BrailleBar
      label={`${used} of ${max} places filled`}
      value={used}
      max={max}
      completed={max > 0 && used >= max}
      {...props}
    />
  );
}

export interface PlacesMeterProps extends React.HTMLAttributes<HTMLDivElement> {
  used: number;
  max: number;
}

export function PlacesMeter({
  used,
  max,
  className = "",
  ...props
}: PlacesMeterProps) {
  const label = `${used} of ${max} places filled`;
  const marks = Array.from({ length: max }, (_, index) => index < used);

  return (
    <div
      className={`places ${className}`.trim()}
      role="img"
      aria-label={label}
      {...props}
    >
      {marks.map((filled, idx) => (
        <span key={idx} className="places__mark" data-filled={filled} />
      ))}
    </div>
  );
}
