/**
 * Browser-side PKCE-like proof, kept in the destination tab's sessionStorage.
 * No JWT or verifier travels in a redirect URL. Not wired to login until the
 * backend exchange endpoints and workspace-scoped authorization are ready.
 */
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const PREFIX = "orvilo.workspace.transfer.";
const MAX_AGE = 5 * 60 * 1000;
function base64url(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function randomToken(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function createWorkspaceProof(storage: Storage = sessionStorage) {
  const state = randomToken();
  const verifier = randomToken();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  storage.setItem(PREFIX + state, JSON.stringify({ verifier, createdAt: Date.now() }));
  return { state, challenge: base64url(new Uint8Array(digest)) };
}

/** State is read once; invalid or expired callbacks cannot access another tab's proof. */
export function consumeWorkspaceProof(state: string, storage: Storage = sessionStorage): string | null {
  if (!TOKEN.test(state)) return null;
  const key = PREFIX + state;
  const raw = storage.getItem(key);
  storage.removeItem(key);
  if (!raw) return null;
  try {
    const entry = JSON.parse(raw);
    const age = Date.now() - entry.createdAt;
    return typeof entry.verifier === "string" && TOKEN.test(entry.verifier)
      && Number.isFinite(age) && age >= 0 && age <= MAX_AGE ? entry.verifier : null;
  } catch {
    return null;
  }
}
