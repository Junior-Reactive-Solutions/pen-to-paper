import { healthSchema, type Health } from "@ptp/shared";

/** Thrown when the API cannot be reached or answers with something unexpected. */
export class ApiUnreachableError extends Error {
  constructor(message = "The API isn't answering yet.") {
    super(message);
    this.name = "ApiUnreachableError";
  }
}

/**
 * Calls `/api/health`. A 503 still carries a valid body (status "degraded"), so we read the body
 * whatever the status; only a network failure or a malformed body counts as unreachable.
 */
export async function fetchHealth(signal?: AbortSignal): Promise<Health> {
  let res: Response;
  try {
    res = await fetch("/api/health", { headers: { accept: "application/json" }, signal });
  } catch {
    throw new ApiUnreachableError();
  }
  const json: unknown = await res.json().catch(() => null);
  const parsed = healthSchema.safeParse(json);
  if (!parsed.success) throw new ApiUnreachableError();
  return parsed.data;
}
