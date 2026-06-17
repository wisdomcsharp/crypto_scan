import type { ScreenResult } from "../core/types";

/** Call our own backend (which holds the Alchemy key) to screen an address. */
export async function screenAddress(address: string): Promise<ScreenResult> {
  const res = await fetch(`/api/screen?address=${encodeURIComponent(address)}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json();
}

/** URL that streams the same result as a CSV download. */
export function csvDownloadUrl(address: string): string {
  return `/api/screen?address=${encodeURIComponent(address)}&format=csv`;
}
