/**
 * log.ts — the Guestbook's one way to write to Workers Logs: a single JSON line per
 * event, so a failed sign-in can be traced afterwards. Callers pass codes and
 * hostnames only, never names, tokens or cookies.
 */

/** Logs one warning event as a JSON line. */
export function logWarning(event: string, details: Record<string, string | number>): void {
	// eslint-disable-next-line no-console -- Workers Logs reads console output; this is the one sanctioned call.
	console.warn(JSON.stringify({ event, ...details }));
}
