"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ManualExcerpt } from "@/lib/manual";

type Open = { label: string; spec: string } | null;
const Ctx = createContext<{ excerpts: Record<string, ManualExcerpt>; open: (o: Open) => void } | null>(null);

/** Guarda os trechos do Manual usados na página e mostra o painel com o texto ao clicar numa referência. */
export function ManualRefsProvider({ excerpts, children }: { excerpts: Record<string, ManualExcerpt>; children: ReactNode }) {
  const [current, setCurrent] = useState<Open>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // O painel só existe enquanto aberto (sempre após um clique, portanto no navegador).
  useEffect(() => {
    const d = dialog.current;
    if (current && d && !d.open) d.showModal();
  }, [current]);

  const excerpt = current ? excerpts[current.spec] : undefined;
  const first = excerpt?.paragrafos[0];
  const last = excerpt?.paragrafos.at(-1);
  const pages =
    first?.pagina && last?.pagina
      ? first.pagina === last.pagina
        ? `p. ${first.pagina}`
        : `pp. ${first.pagina}–${last.pagina}`
      : null;

  return (
    <Ctx.Provider value={{ excerpts, open: setCurrent }}>
      {children}
      {current &&
        createPortal(
          <dialog
            ref={dialog}
            aria-labelledby="manual-ref-title"
            onClose={() => setCurrent(null)}
            onClick={(e) => e.target === e.currentTarget && setCurrent(null)}
            className="manual-dialog"
          >
            {excerpt && (
              <div className="flex max-h-[inherit] flex-col">
                <header className="flex items-start justify-between gap-4 border-b border-cinza-200 px-6 pt-5 pb-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-roxo-500">Manual da Igreja do Nazareno 2023</span>
                    <h2 id="manual-ref-title" className="font-titulo text-2xl font-semibold text-roxo-900">
                      ¶{current.spec.replace("-", "–")}
                      {!current.label.startsWith("¶") && <span className="font-normal"> · Artigo de Fé {current.label}</span>}
                      {pages && <span className="ml-3 text-base font-normal text-cinza-800">{pages}</span>}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrent(null)}
                    className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-2xl leading-none text-cinza-800 hover:bg-cinza-100"
                    aria-label="Fechar"
                  >
                    ×
                  </button>
                </header>
                <div className="overflow-y-auto overscroll-contain px-6 py-5 text-[17px] leading-[1.7] text-cinza-900">
                  {excerpt.paragrafos.map((p) => (
                    <section key={p.n} className="mb-5 last:mb-0">
                      {excerpt.paragrafos.length > 1 && (
                        <h3 className="mb-1 font-titulo text-[15px] font-semibold tracking-[0.04em] text-roxo-700">¶{p.n}</h3>
                      )}
                      {p.texto.split("\n\n").map((t, i) => (
                        <p key={i} className="mb-3 last:mb-0 whitespace-pre-line">
                          {i === 0 && excerpt.paragrafos.length === 1 ? <strong className="text-roxo-700">{p.n}. </strong> : null}
                          {t}
                        </p>
                      ))}
                    </section>
                  ))}
                  {excerpt.truncado && (
                    <p className="mt-5 text-[15px] italic text-cinza-800">O trecho continua no Manual{last?.pagina ? `, a partir da p. ${last.pagina}` : ""}.</p>
                  )}
                </div>
              </div>
            )}
          </dialog>,
          document.body,
        )}
    </Ctx.Provider>
  );
}

/** Número do parágrafo/artigo clicável. Sem o texto disponível, aparece como texto comum. */
export function ManualRef({ spec, label }: { spec: string; label: string }) {
  const ctx = useContext(Ctx);
  if (!ctx?.excerpts[spec]) return <>{label}</>;
  const open = () => ctx.open({ spec, label });
  // <span> e não <button>: um botão é inline-block e deixa a linha quebrar entre "(" e "¶30.6".
  return (
    <span
      role="button"
      tabIndex={0}
      className="manual-ref"
      aria-haspopup="dialog"
      title="Ver o texto no Manual"
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
    >
      {label}
    </span>
  );
}
