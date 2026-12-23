import type { ReactNode } from "react";

export function MetricCard({
  icon,
  label,
  value,
  detail,
  tint,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  detail: string;
  tint: string;
}) {
  return (
    <article className="metric-card">
      <span className={`metric-icon ${tint}`}>{icon}</span>
      <div>
        <span className="metric-label">{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}
