import Link from "next/link";

/** Título grande com a régua dupla da marca: traço grosso sob o texto e fino até o fim. */
export function PageHeader({
  light,
  bold,
  kicker,
  subtitle,
  action,
  stacked = false,
}: {
  light?: string;
  bold: string;
  kicker?: string;
  subtitle?: string;
  action?: React.ReactNode;
  /** No celular, põe cada parte do título em uma linha. */
  stacked?: boolean;
}) {
  return (
    <header className="mb-10 flex flex-col gap-4">
      <div className="grid md:grid-cols-[1fr_auto]">
        <div className="min-w-0 border-b border-cinza-300 flex flex-col justify-end">
          {kicker && <p className="text-base leading-6 text-cinza-800 mb-1">{kicker}</p>}
          <h1 className="w-fit max-w-full -mb-px pb-4 border-b-3 border-cinza-800 font-titulo uppercase tracking-[0.03em] text-[32px] leading-[1.18] md:text-[42px] break-words">
            {light && <span className={`font-light ${stacked ? "max-md:block" : ""}`}>{light} </span>}
            <span className="font-semibold">{bold}</span>
          </h1>
        </div>
        {action && <div className="pt-5 has-[>.max-md\:hidden]:max-md:pt-0 md:pt-0 md:pb-4 md:pl-6 md:border-b border-cinza-300 flex items-end max-md:[&_.btn]:w-full max-md:[&>*]:w-full">{action}</div>}
      </div>
      {subtitle && <p className="text-[17px] leading-[26px] text-cinza-800">{subtitle}</p>}
    </header>
  );
}

export function SectionTitle({ id, light, bold, action }: { id?: string; light?: string; bold: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-cinza-300">
      <h2 id={id} className="-mb-px pb-3 border-b-3 border-cinza-800 font-titulo uppercase tracking-[0.04em] text-2xl leading-[30px]">
        {light && <span className="font-light">{light} </span>}
        <span className="font-semibold">{bold}</span>
      </h2>
      {action && <div className="pb-3 text-[15px]">{action}</div>}
    </div>
  );
}

/** Degradês da marca com a cor de texto que cada um pede. */
export const TONES = [
  "brand-gradient text-white [--contorno:rgb(255_255_255/0.7)]",
  "brand-gradient-azul text-roxo-900 [--contorno:rgb(51_41_64/0.55)]",
  "brand-gradient-verde text-roxo-900 [--contorno:rgb(51_41_64/0.55)]",
];

const COVER_SIZES = {
  sm: { box: "w-30 h-40 p-[9px]", label: "text-[13px] tracking-[0.14em]", number: "text-[56px]", long: "text-[34px]" },
  md: { box: "w-36 h-48 p-[9px]", label: "text-[13px] tracking-[0.16em]", number: "text-[64px]", long: "text-[40px]" },
  lg: { box: "w-30 h-40 p-[9px] md:w-62 md:h-83 md:p-3.5", label: "text-[13px] tracking-[0.14em] md:text-lg md:tracking-[0.18em]", number: "text-[56px] md:text-[128px]", long: "text-[34px] md:text-[76px]" },
  wide: { box: "w-full h-65 p-3.5", label: "text-base tracking-[0.18em]", number: "text-[96px]", long: "text-[72px]" },
};

/** Capa em degradê, com o número do artigo, capítulo ou a quantidade de temas. */
export function Cover({
  label,
  number,
  tone = 0,
  size = "md",
  labelBelow = false,
}: {
  label: string;
  number: string;
  tone?: number;
  size?: keyof typeof COVER_SIZES;
  labelBelow?: boolean;
}) {
  const s = COVER_SIZES[size];
  const text = <span className={`font-titulo font-semibold uppercase leading-tight ${s.label}`}>{label}</span>;
  return (
    <div aria-hidden="true" className={`flex shrink-0 rounded-caixa ${TONES[tone % TONES.length]} ${s.box}`}>
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-caixa-interna border border-(--contorno)">
        {!labelBelow && text}
        <span className={`font-titulo font-light leading-none ${number.length > 3 ? s.long : s.number}`}>{number}</span>
        {labelBelow ? text : <span className="h-0.5 w-10 bg-current" />}
      </div>
    </div>
  );
}

/** Caixa com contorno fino e etiqueta sobre a borda. */
export function TaggedBox({
  tag,
  tone = "bg-cinza-800",
  as: Tag = "section",
  className = "",
  children,
}: {
  tag: string;
  tone?: string;
  as?: "section" | "article" | "aside" | "div";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag className={`relative rounded-caixa border border-cinza-300 px-5 pt-10 pb-6 md:px-8 ${className}`}>
      <span className={`etiqueta absolute -top-[15px] left-5 md:left-8 ${tone}`}>{tag}</span>
      {children}
    </Tag>
  );
}

export function ProgressBar({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={label} className={`h-1 w-full overflow-hidden rounded-full bg-cinza-200 ${className}`}>
      <div className="h-full rounded-full bg-roxo-700" style={{ width: `${p}%` }} />
    </div>
  );
}

/** Barra de acertos: laranja abaixo de 60%. Decorativa, o número vem ao lado. */
export function ScoreBar({ value }: { value: number }) {
  return (
    <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-cinza-100">
      <div className={`h-full rounded-full ${value < 60 ? "bg-laranja-600" : "brand-gradient"}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "erro"; children: React.ReactNode }) {
  return (
    <div role="status" className={`mb-8 rounded-r-controle border-l-4 px-6 py-4 ${tone === "erro" ? "border-vermelho-700 bg-vermelho-50 text-vermelho-700 font-bold" : "border-azul-500 bg-azul-50 text-azul-900"}`}>
      {children}
    </div>
  );
}

export function EmptyState({ text, href, cta }: { text: string; href?: string; cta?: string }) {
  return (
    <div className="rounded-caixa border border-cinza-300 p-6 md:p-8 flex flex-col items-start gap-5">
      <p className="text-base leading-6 text-cinza-800">{text}</p>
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
    <nav aria-label="Trilha" className="text-[15px] leading-[22px] text-cinza-800 mb-8 lg:-mt-4 flex flex-wrap gap-x-2.5 gap-y-1">
      {items.map((item, i) => (
        <span key={i} className="flex gap-2.5">
          {i > 0 && <span aria-hidden="true" className="text-cinza-500">/</span>}
          {item.href ? (
            <Link href={item.href} className="link">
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
