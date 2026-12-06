"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/login/actions";

const main = [
  { href: "/", label: "Início" },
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

export function Sidebar({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const link = (item: { href: string; label: string }) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className={`block rounded-lg px-3 py-2.5 text-[15px] no-underline ${
          active ? "bg-white/10 font-bold text-white" : "text-[#e6e9f0] hover:bg-white/5"
        }`}
      >
        {item.label}
      </Link>
    );
  };

  return (
    <nav aria-label="Principal" className="bg-roxo-900 text-white md:w-60 md:min-h-screen md:shrink-0">
      <div className="flex items-center justify-between px-5 py-4 md:py-7">
        <Link href="/" className="text-xl leading-tight text-white no-underline">
          <span className="font-light">Nazarene</span> <span className="font-black">Library</span>
        </Link>
        <button
          type="button"
          className="md:hidden btn text-white border border-white/30 px-3"
          aria-expanded={open}
          aria-controls="menu-principal"
          onClick={() => setOpen((v) => !v)}
        >
          Menu
        </button>
      </div>
      <div id="menu-principal" className={`${open ? "flex" : "hidden"} md:flex flex-col gap-6 px-3 pb-6`}>
        <div className="flex flex-col gap-1">{main.map(link)}</div>
        {isAdmin && (
          <div className="flex flex-col gap-1 border-t border-white/15 pt-4">
            <span className="px-3 pb-1 text-[13px] text-cinza-300">Administração</span>
            {admin.map(link)}
          </div>
        )}
        <div className="border-t border-white/15 pt-4 px-3 flex flex-col gap-2 text-sm text-cinza-300">
          <span>{name}</span>
          <form action={logout}>
            <button type="submit" className="text-white underline cursor-pointer">Sair</button>
          </form>
        </div>
      </div>
    </nav>
  );
}
