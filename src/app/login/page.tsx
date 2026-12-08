import Image from "next/image";
import { hasBrandFiles } from "@/lib/brand";
import { LoginForm } from "./form";

export default function LoginPage() {
  const brand = hasBrandFiles();
  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <div className="relative overflow-hidden bg-papel grid place-items-center px-6 py-14 lg:w-[54%] lg:p-8">
        {brand && (
          <Image src="/marca/mapa-cinza.svg" alt="" width={1109} height={588} loading="eager" className="absolute left-1/2 bottom-0 max-w-none w-[600px] lg:w-[860px] -translate-x-1/2" />
        )}
        <div aria-hidden="true" className="absolute inset-4 lg:inset-8 rounded-caixa border border-cinza-300" />
        <div className="relative rounded-caixa brand-gradient w-52 h-64 p-3 lg:w-90 lg:h-125 lg:p-4.5 text-white">
          {brand && (
            <div className="absolute left-1/2 -translate-x-1/2 -top-7 lg:-top-19 grid place-items-center rounded-caixa bg-cinza-800 w-28 h-25 lg:w-44 lg:h-40">
              <Image src="/marca/logo-1-branco.svg" alt="Igreja do Nazareno" width={453} height={357} loading="eager" className="w-20 lg:w-[124px] h-auto" />
            </div>
          )}
          <div className={`h-full rounded-caixa-interna border border-white/70 flex flex-col items-center justify-center font-titulo uppercase tracking-[0.06em] text-2xl leading-8 lg:text-[44px] lg:leading-[54px] ${brand ? "pt-14 lg:pt-10" : ""}`}>
            <span className="font-light">Nazarene</span>
            <span className="font-semibold">Library</span>
            <span aria-hidden="true" className="mt-4 lg:mt-7 h-0.5 w-16 lg:w-30 bg-white" />
          </div>
        </div>
      </div>
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] flex flex-col gap-10">
          <div className="border-b border-cinza-300">
            <h1 className="w-fit -mb-px pb-4 border-b-3 border-cinza-800 font-titulo uppercase tracking-[0.03em] text-[34px] leading-[1.2] lg:text-[40px]">
              <span className="block font-light">Entre para</span>
              <span className="block font-semibold">estudar</span>
            </h1>
          </div>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
