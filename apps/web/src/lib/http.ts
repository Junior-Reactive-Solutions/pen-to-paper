/** An answer from the API that was not a success. `status` 0 means the network failed. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface Init {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  /** A file sent as it is, instead of a JSON body. */
  file?: Blob;
  signal?: AbortSignal;
}

export async function api<T>(
  path: string,
  { method = "GET", body, file, signal }: Init = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      headers: file
        ? { "content-type": file.type || "application/octet-stream" }
        : body !== undefined
          ? { "content-type": "application/json" }
          : undefined,
      body: file ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, "The studio could not be reached.");
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : "Something went wrong.";
    throw new ApiError(res.status, message, data);
  }
  return data as T;
}
