"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <div className="min-h-screen flex flex-col">
      <div className="h-1.5 brand-gradient" />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm flex flex-col gap-8">
          <h1 className="text-4xl leading-tight">
            <span className="font-light">Nazarene</span> <span className="font-black">Library</span>
          </h1>
          <form action={action} className="card p-6 flex flex-col gap-4">
            <div>
              <label htmlFor="email" className="label">E-mail</label>
              <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} key={state?.email} className="field" />
            </div>
            <div>
              <label htmlFor="password" className="label">Senha</label>
              <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
            </div>
            {state?.error && <p role="alert" className="text-vermelho-700 text-sm font-bold">{state.error}</p>}
            <button type="submit" disabled={pending} className="btn btn-primary">
              {pending ? "Entrando…" : "Entrar"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
