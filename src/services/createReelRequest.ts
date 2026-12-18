// ── Open the + menu's "Create a Reel" sheet from outside the dashboard ──────
// The weekly reel reminder opens Home with the same Generate / Upload choice as
// + → Create Reel. The sheet lives in the dashboard layout, which may not be
// mounted yet (cold start, mode switch), so the request waits there.

type Listener = () => void;

const request = { pending: false };
const listeners = new Set<Listener>();

export function requestCreateReelSheet(): void {
  request.pending = true;
  listeners.forEach((listener) => listener());
}

export function hasCreateReelSheetRequest(): boolean {
  return request.pending;
}

/** True once per request; clears it. */
export function consumeCreateReelSheetRequest(): boolean {
  const wasPending = request.pending;
  request.pending = false;
  return wasPending;
}

export function subscribeToCreateReelSheet(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
