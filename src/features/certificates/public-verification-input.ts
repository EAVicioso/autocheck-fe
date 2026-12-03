import { z } from "zod";

export function invalidPublicVerificationInput(id: string, hash?: string) {
  if (!z.guid().safeParse(id).success) return "missing" as const;
  if (hash !== undefined && !/^[0-9a-f]{64}$/.test(hash)) return "integrity" as const;
  return null;
}

export function certificateLink(value: string) {
  try {
    const url = new URL(value.trim(), "https://autocheck.invalid");
    const match = url.pathname.match(/^\/(?:verificar\/([^/]+)|api\/certificados\/([^/]+)\/verificacion)$/);
    const id = match?.[1] ?? match?.[2];
    const hash = url.searchParams.get("hash");
    if (!id || !hash || invalidPublicVerificationInput(id, hash)) return null;
    return "/verificar/" + id + "?hash=" + hash;
  } catch {
    return null;
  }
}
