"use client";

import { createContext, useCallback, useContext, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import type { Operations } from "@/shared/api/contract.generated";
import { idleRemaining } from "@/core/session-time";
import { sessionAction, SessionActionError } from "./bff-client";
import { roleHome, type SessionProfile } from "./profile";

type SessionState = { status: "loading" | "anonymous" | "expired" | "unavailable"; profile: null }
  | { status: "active"; profile: SessionProfile };
type Login = Operations["POST /api/auth/login"]["input"]["body"];
type SessionContextValue = SessionState & {
  login(body: Login): Promise<SessionProfile>;
  logout(): Promise<void>;
  revalidate(): Promise<SessionProfile | null>;
  initialize(profile: SessionProfile): void;
  recordActivity(): Promise<boolean>;
  clear(expired?: boolean): void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: "loading", profile: null });
  const pending = useRef<Promise<SessionProfile | null> | null>(null);
  const transitioning = useRef(false);
  const generation = useRef(0);

  const installProfile = useCallback((profile: SessionProfile) => {
    generation.current++;
    setSession({ status: "active", profile });
  }, []);

  const clear = useCallback((expired = false) => {
    generation.current++;
    setSession({ status: expired ? "expired" : "anonymous", profile: null });
  }, []);

  const initialize = useCallback((profile: SessionProfile) => {
    if (transitioning.current) return;
    setSession(current => current.status === "loading" ? { status: "active", profile } : current);
  }, []);

  const revalidate = useCallback((): Promise<SessionProfile | null> => {
    if (transitioning.current) return Promise.resolve(null);
    const revision = generation.current;
    pending.current ??= sessionAction("perfil", undefined).then((profile) => {
      if (revision !== generation.current) return null;
      installProfile(profile);
      return profile;
    }).catch((error: unknown) => {
      if (revision !== generation.current) return null;
      if (error instanceof SessionActionError && [401, 403, 404].includes(error.status)) {
        clear(error.problem?.codigo === "SESION_EXPIRADA");
      } else {
        setSession((current) => current.status === "active" ? current : { status: "unavailable", profile: null });
      }
      return null;
    }).finally(() => { pending.current = null; });
    return pending.current;
  }, [clear, installProfile]);

  useEffect(() => {
    // Protected pages validate the session before mounting SessionControls.
    // A refresh here could consume the token just before the guard redirects.
    const path = window.location.pathname;
    if (!Object.values(roleHome).some((home) => path === home || path.startsWith(home + "/"))) {
      void revalidate();
    }
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void revalidate();
    }, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void revalidate();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [revalidate]);

  async function login(body: Login) {
    transitioning.current = true;
    try {
      await pending.current;
      const profile = await sessionAction("login", body);
      installProfile(profile);
      return profile;
    } finally {
      transitioning.current = false;
    }
  }

  async function logout() {
    transitioning.current = true;
    clear();
    try {
      await pending.current;
      await sessionAction("logout", undefined);
    } finally {
      transitioning.current = false;
    }
  }

  async function recordActivity() {
    if (session.status !== "active" || transitioning.current) return false;
    const revision = generation.current;
    try {
      await sessionAction("actividad", undefined);
      return revision === generation.current && !transitioning.current;
    } catch (error) {
      if (revision !== generation.current || transitioning.current) return false;
      if (error instanceof SessionActionError && error.status === 401) {
        if (error.problem?.codigo === "SESION_EXPIRADA") clear(true);
        else await revalidate();
      }
      throw error;
    }
  }

  const markActivity = useEffectEvent(() => recordActivity());
  const expireLocally = useEffectEvent(() => void logout().catch(() => {}).finally(() => {
    window.location.replace("/sesion-expirada");
  }));
  const actorId = session.profile?.id;

  useEffect(() => {
    if (!actorId) return;
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("autocheck-session-activity");
    let lastActivity = Date.now();
    let lastReported = 0;
    let reporting = false;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    function checkIdle() {
      clearTimeout(timer);
      const remaining = idleRemaining(lastActivity, Date.now());
      if (remaining <= 0) expireLocally();
      else timer = setTimeout(checkIdle, remaining);
    }
    async function reportActivity(at: number) {
      reporting = true;
      try {
        if (await markActivity() && active) {
          lastReported = Date.now();
          channel?.postMessage({ actorId, at });
        }
      } catch {
        // The next interaction can report activity after a failed request.
      } finally {
        reporting = false;
      }
    }
    function onInput(event: Event) {
      if (!event.isTrusted) return;
      const now = Date.now();
      if (idleRemaining(lastActivity, now) === 0) {
        checkIdle();
        return;
      }
      lastActivity = now;
      if (!reporting && now - lastReported >= 15_000) void reportActivity(now);
    }
    if (channel) channel.onmessage = ({ data }) => {
      if (data?.actorId === actorId && typeof data.at === "number" && data.at <= Date.now()) {
        lastActivity = Math.max(lastActivity, data.at);
      }
    };
    window.addEventListener("pointerdown", onInput);
    window.addEventListener("keydown", onInput);
    document.addEventListener("visibilitychange", checkIdle);
    checkIdle();
    return () => {
      active = false;
      clearTimeout(timer);
      channel?.close();
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("keydown", onInput);
      document.removeEventListener("visibilitychange", checkIdle);
    };
  }, [actorId]);

  return <SessionContext value={{ ...session, login, logout, recordActivity, revalidate, initialize, clear }}>{children}</SessionContext>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("Falta SessionProvider.");
  return session;
}
