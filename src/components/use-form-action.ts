"use client";

import { startTransition, type FormEvent } from "react";

/**
 * Envia o formulário para a server action sem o reset automático do React 19,
 * para que o que foi digitado continue na tela quando a validação falhar.
 */
export function keepValuesOnSubmit(dispatch: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(data));
  };
}
