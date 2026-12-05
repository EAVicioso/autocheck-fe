import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SessionActionError } from "./bff-client";
import { SessionProvider, useSession } from "./session-context";

const profile = { id: "fixture", rol: "Ciudadano", permisos: [], centroId: null };

afterEach(() => vi.unstubAllGlobals());

async function startActivity() {
  const activity = Promise.withResolvers<Response>();
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(profile))
    .mockReturnValueOnce(activity.promise);
  vi.stubGlobal("fetch", fetcher);
  const { result } = renderHook(useSession, { wrapper: SessionProvider });
  await waitFor(() => expect(result.current.status).toBe("active"));

  const outcome = result.current.recordActivity().catch((error: unknown) => error);
  expect(fetcher).toHaveBeenLastCalledWith("/api/session/actividad", expect.anything());
  const expire = () => activity.resolve(Response.json({ codigo: "SESION_EXPIRADA" }, {
    status: 401, headers: { "Content-Type": "application/problem+json" },
  }));

  return { result, fetcher, outcome, expire };
}

it("conserva el perfil revalidado aunque una actividad anterior responda con sesión expirada", async () => {
  const { result, fetcher, outcome, expire } = await startActivity();
  fetcher.mockResolvedValueOnce(Response.json(profile));
  await act(async () => { await result.current.revalidate(); });

  await act(async () => {
    expire();
    await outcome;
  });

  expect(result.current.status).toBe("active");
  expect(result.current.profile).toEqual(profile);
});

it("marca la sesión actual como expirada si su actividad recibe SESION_EXPIRADA", async () => {
  const { result, outcome, expire } = await startActivity();

  await act(async () => {
    expire();
    expect(await outcome).toBeInstanceOf(SessionActionError);
  });

  expect(result.current.status).toBe("expired");
  expect(result.current.profile).toBeNull();
});
