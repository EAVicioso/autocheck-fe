"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from "react-hook-form";
import type { z } from "zod";
import { Button, Input } from "@/components/ui/controls";
import { Stepper } from "@/components/ui/stepper";
import { FormField } from "@/components/ui/form-field";
import { AlertBanner } from "@/components/ui/feedback";
import { useHydrated } from "@/core/use-hydrated";
import { formErrorPath } from "@/shared/forms/problem-path";
import { sessionAction, SessionActionError } from "./bff-client";
import { roleHome } from "./profile";
import { loginSchema, recoverySchema, registrationSchema, resetSchema } from "./schemas";
import { CedulaInput } from "./cedula-input";
import { useSession } from "./session-context";

type Field<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  type?: "text" | "email" | "password" | "hidden";
  autoComplete?: string;
  section?: number;
  document?: boolean;
  hint?: string;
};

function IdentityForm<T extends FieldValues>({ resolver, defaults, fields, label, steps, sections, submit }: {
  resolver: Resolver<T>;
  defaults: DefaultValues<T>;
  fields: Field<T>[];
  label: string;
  steps?: readonly string[];
  sections?: readonly string[];
  submit(values: T): Promise<string | void>;
}) {
  const { formState, register, control, handleSubmit, setError, setFocus, trigger } = useForm<T>({
    resolver, defaultValues: defaults,
  });
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const ready = useHydrated();
  const [section, setSection] = useState(0);
  const sectionId = useId();
  const sectionHeading = useRef<HTMLHeadingElement>(null);
  const previousSection = useRef(0);
  const errorFocus = useRef<Path<T> | null>(null);
  const activeFields = fields.filter((field) => (field.section ?? 0) === section);
  const progress = sections ?? steps;
  const canContinue = sections && section < sections.length - 1;

  useEffect(() => {
    if (formState.isSubmitting) return;
    if (errorFocus.current) {
      setFocus(errorFocus.current);
      errorFocus.current = null;
    } else if (previousSection.current !== section) {
      sectionHeading.current?.focus();
    }
    previousSection.current = section;
  }, [section, formState.isSubmitting, setFocus]);

  async function submitAll(values: T) {
    setMessage("");
    try {
      const feedback = await submit(values);
      setMessage(feedback ?? "");
      setDone(true);
    } catch (error) {
      const problem = error instanceof SessionActionError ? error.problem : null;
      let firstError: Field<T> | undefined;
      for (const [path, messages] of Object.entries(problem?.errors ?? {})) {
        const field = fields.find(({ name, type }) => type !== "hidden" && name === formErrorPath(path));
        if (field && Array.isArray(messages) && typeof messages[0] === "string") {
          setError(field.name, { type: "server", message: messages[0] });
          if (!firstError || (field.section ?? 0) < (firstError.section ?? 0)) firstError = field;
        }
      }
      if (firstError && sections) {
        errorFocus.current = firstError.name;
        setSection(firstError.section ?? 0);
      }
      const retryAfter = error instanceof SessionActionError ? Number(error.retryAfter) : 0;
      const rateLimited = error instanceof SessionActionError && error.status === 429;
      const fallback = retryAfter > 0 ? "Vuelve a intentar en " + retryAfter + " s."
        : rateLimited ? "Demasiadas solicitudes. Espera un minuto y vuelve a intentar." : "La solicitud no pudo completarse.";
      if (rateLimited && problem?.codigo === "CUENTA_BLOQUEADA") {
        setMessage(problem.detail ?? (retryAfter > 0 ? "Cuenta bloqueada. " + fallback
          : "Cuenta bloqueada. El bloqueo dura 15 minutos desde el quinto intento fallido."));
        return;
      }
      if (rateLimited && (!problem?.codigo || problem.codigo === "SOLICITUD_RECHAZADA")) {
        setMessage(fallback);
        return;
      }
      setMessage(firstError && sections ? "Revisa el campo indicado." : problem?.detail ?? problem?.title ?? fallback);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || done || formState.isSubmitting) return;
    if (canContinue) {
      setMessage("");
      const valid = await trigger(activeFields.map(({ name }) => name), { shouldFocus: true });
      if (valid) setSection(section + 1);
      return;
    }
    await handleSubmit(submitAll, (errors) => {
      const invalid = fields.find(({ name }) => errors[name]);
      if (invalid) setSection(invalid.section ?? 0);
    })(event);
  }

  return (
    <form className="space-y-4" method="post" noValidate onSubmit={onSubmit} aria-busy={formState.isSubmitting}>
      {progress && <Stepper steps={progress} current={done ? progress.length : section} label="Progreso del formulario" />}
      {(!done || !sections) && <fieldset disabled={!ready || formState.isSubmitting} className="space-y-4"
        aria-labelledby={sections ? sectionId : undefined}>
        {sections && <h2 id={sectionId} ref={sectionHeading} tabIndex={-1} className="text-lg font-semibold">{sections[section]}</h2>}
        {activeFields.map(({ name, label, type = "text", autoComplete, document, hint }) => type === "hidden"
          ? <Input key={name} type="hidden" {...register(name)} />
          : <FormField key={name} control={control} name={name} label={label} hint={hint}>
            {(field) => document ? <CedulaInput {...field} value={String(field.value ?? "")} />
              : <Input {...field} type={type} autoComplete={autoComplete} />}
          </FormField>)}
        <div className="flex flex-wrap gap-2">
          {section > 0 && <Button type="button" variant="secondary" size="touch" onClick={() => setSection(section - 1)}>Atrás</Button>}
          <Button type="submit" size={sections ? "touch" : "default"} disabled={done}>
            {sections && formState.isSubmitting ? "Registrando…" : canContinue ? "Continuar" : label}
          </Button>
        </div>
      </fieldset>}
      {message && <AlertBanner variant={done ? "notice" : "error"}>{message}</AlertBanner>}
    </form>
  );
}

const email = { name: "correo", label: "Correo electrónico", type: "email", autoComplete: "email" } as const;
const password = { name: "contrasena", label: "Contraseña", type: "password" } as const;

export function LoginForm({ renew }: { renew: boolean }) {
  const { login, revalidate } = useSession();

  useEffect(() => {
    if (!renew) return;
    let active = true;
    void revalidate().then((profile) => {
      if (!active || !profile) return;
      window.location.replace(roleHome[profile.rol]);
    });
    return () => { active = false; };
  }, [renew, revalidate]);

  return (
    <>
      <IdentityForm<z.infer<typeof loginSchema>> resolver={zodResolver(loginSchema)}
        defaults={{ correo: "", contrasena: "" }}
        fields={[email, { ...password, autoComplete: "current-password" }]}
        label="Iniciar sesión" steps={["Credenciales", "Acceso"]}
        submit={async (body) => {
          const profile = await login(body);
          // A new document uses the just-committed session cookies for the portal.
          window.location.replace(roleHome[profile.rol]);
        }} />
      <Link href="/recuperacion">Recuperar contraseña</Link>
    </>
  );
}

export function RegistrationForm() {
  return <IdentityForm<z.infer<typeof registrationSchema>> resolver={zodResolver(registrationSchema)}
    defaults={{ nombre: "", cedula: "", correo: "", contrasena: "" }}
    fields={[
      { name: "nombre", label: "Nombre", autoComplete: "name" },
      { name: "cedula", label: "Cédula", document: true, hint: "Escribe los 11 dígitos. Los guiones se agregan automáticamente." },
      { ...email, section: 1 },
      { ...password, autoComplete: "new-password", section: 1 },
    ]}
    label="Registrarme" sections={["Datos personales", "Datos de acceso"]}
    submit={async (body) => {
      const result = await sessionAction("registro", body);
      return result.estado === "PENDIENTE_CONFIRMACION"
        ? "Confirma tu correo para iniciar sesión." : "Cuenta activa. Ya puedes iniciar sesión.";
    }} />;
}

export function RecoveryForm() {
  return <IdentityForm<z.infer<typeof recoverySchema>> resolver={zodResolver(recoverySchema)}
    defaults={{ correo: "" }} fields={[email]} label="Solicitar recuperación"
    submit={async (body) => (await sessionAction("recuperacion", body)).mensaje} />;
}

export function ResetForm({ token }: { token: string }) {
  const { clear } = useSession();

  return <IdentityForm<z.infer<typeof resetSchema>> resolver={zodResolver(resetSchema)}
    defaults={{ token, nuevaContrasena: "" }}
    fields={[
      { name: "token", label: "Código de recuperación", type: token ? "hidden" : "text", autoComplete: "off" },
      { name: "nuevaContrasena", label: "Nueva contraseña", type: "password", autoComplete: "new-password" },
    ]}
    label="Restablecer contraseña"
    submit={async (body) => {
      await sessionAction("restablecimiento", body);
      clear();
      window.history.replaceState(null, "", "/restablecimiento");
      return "Contraseña restablecida. Inicia sesión de nuevo.";
    }} />;
}
