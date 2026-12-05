import Link from "next/link";

export function PageHeader({
  light,
  bold,
  subtitle,
  action,
}: {
  light: string;
  bold: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-8">
      <div className="flex flex-col gap-1.5">
        {subtitle && <p className="text-[15px] text-cinza-800">{subtitle}</p>}
        <h1 className="text-3xl md:text-4xl leading-tight">
          <span className="font-light">{light}</span> <span className="font-black">{bold}</span>
        </h1>
      </div>
      {action}
    </header>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-2 w-full rounded bg-cinza-100 overflow-hidden"
    >
      <div className="h-full brand-gradient" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="card p-8 flex flex-col items-start gap-4">
      <p className="text-[15px] text-cinza-800">{text}</p>
      {href && cta && (
        <Link href={href} className="btn btn-primary">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function Breadcrumb({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Trilha" className="text-sm text-cinza-800 mb-4 flex flex-wrap gap-2">
      {items.map((item, i) => (
        <span key={i} className="flex gap-2">
          {i > 0 && <span aria-hidden="true">/</span>}
          {item.href ? (
            <Link href={item.href} className="text-roxo-700">
              {item.label}
            </Link>
          ) : (
            <span>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function pct(correct: number, total: number) {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}
