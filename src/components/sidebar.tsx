"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/login/actions";

const main = [
  { href: "/", label: "Início" },
  { href: "/plano", label: "Plano de estudos" },
  { href: "/disciplinas", label: "Disciplinas" },
  { href: "/simulados", label: "Simulados" },
  { href: "/erros", label: "Revisar erros" },
  { href: "/estatisticas", label: "Estatísticas" },
];

const admin = [
  { href: "/admin/disciplinas", label: "Disciplinas e temas" },
  { href: "/admin/fontes", label: "Fontes" },
  { href: "/admin/materiais", label: "Materiais" },
  { href: "/admin/questoes", label: "Banco de questões" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar({ name, isAdmin, showLogo }: { name: string; isAdmin: boolean; showLogo: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const link = (item: { href: string; label: string }, size: string) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 no-underline ${size} ${active ? "font-bold text-roxo-700" : "text-cinza-800 hover:text-roxo-700"}`}
      >
        {active && <span aria-hidden="true" className="h-[3px] w-5 shrink-0 bg-roxo-700" />}
        {item.label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Principal"
      className="bg-white border-b lg:border-b-0 lg:border-r border-cinza-200 lg:w-66 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:flex lg:flex-col"
    >
      <div className="flex items-center justify-between h-24 px-6 lg:h-auto lg:px-8">
        <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-4 text-cinza-900 no-underline lg:flex-col lg:items-start lg:gap-7">
          {showLogo && (
            <span className="grid place-items-center rounded-caixa bg-cinza-800 size-24 lg:w-36 lg:h-34">
              <Image src="/marca/logo-1-branco.svg" alt="Igreja do Nazareno" width={453} height={357} loading="eager" className="w-[70px] lg:w-[102px] h-auto" />
            </span>
          )}
          <span className={`font-titulo uppercase tracking-[0.06em] text-[17px] leading-[21px] lg:text-[22px] lg:leading-[26px] ${showLogo ? "" : "lg:pt-10"}`}>
            <span className="block font-light">Nazarene</span>
            <span className="block font-semibold">Library</span>
          </span>
        </Link>
        <button
          type="button"
          className="lg:hidden rounded-controle border border-cinza-300 h-11 px-4 text-[15px] font-bold text-cinza-800 cursor-pointer"
          aria-expanded={open}
          aria-controls="menu-principal"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Fechar" : "Menu"}
        </button>
      </div>
      <div id="menu-principal" className={`${open ? "flex" : "hidden"} lg:flex flex-col flex-1 px-6 pt-4 pb-6 lg:px-8 lg:pt-8 lg:pb-8`}>
        <div className="flex flex-col">{main.map((i) => link(i, "min-h-12 text-base"))}</div>
        {isAdmin && (
          <div className="flex flex-col border-t border-cinza-200 mt-5 pt-6">
            <span className="pb-2 font-titulo font-medium uppercase tracking-[0.16em] text-[13px] text-cinza-900">Administração</span>
            {admin.map((i) => link(i, "min-h-11 text-[15px]"))}
          </div>
        )}
        <div className="mt-6 lg:mt-auto lg:pt-8">
          <div className="border-t border-cinza-200 pt-5 flex items-center justify-between text-[15px]">
            <span className="font-bold">{name}</span>
            <form action={logout}>
              <button type="submit" className="link">Sair</button>
            </form>
          </div>
        </div>
      </div>
    </nav>
  );
}
