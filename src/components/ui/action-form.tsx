"use client";

import { startTransition, useActionState, useRef, type FormEvent, type ReactNode } from "react";
import { Button } from "./controls";
import { AlertBanner } from "./feedback";

export type FormResult = { message: string; success?: boolean } | null;
export type FormAction = (previous: FormResult, data: FormData) => Promise<FormResult>;

export function ActionForm({ action, children, submit, danger = false }: {
  action: FormAction; children?: ReactNode; submit: string; danger?: boolean;
}) {
  const [state, submitAction, pending] = useActionState(action, null);
  const locked = useRef(false);
  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || pending) return;
    const data = new FormData(event.currentTarget);
    locked.current = true;
    startTransition(() => {
      submitAction(data);
      queueMicrotask(() => { locked.current = false; });
    });
  }
  return <form action={submitAction} onSubmit={submitForm} className="space-y-4">
    <fieldset disabled={pending} className="space-y-4">
      {children}
      <Button size="touch" type="submit" variant={danger ? "danger" : "primary"}>
        {pending ? "Procesando…" : submit}
      </Button>
    </fieldset>
    {state && <AlertBanner variant={state.success ? "notice" : "error"}>{state.message}</AlertBanner>}
  </form>;
}
