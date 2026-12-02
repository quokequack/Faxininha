export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly submissionId?: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      data?.message ??
        "Não foi possível concluir a solicitação. Tente novamente.",
      response.status,
      typeof data?.submissionId === "string" ? data.submissionId : undefined,
    );
  return data as T;
}

export function readDraft(id: string): string | null {
  try {
    return localStorage.getItem(`faxininha:draft:${id}`);
  } catch {
    return null;
  }
}

export function writeDraft(id: string, code: string): boolean {
  try {
    localStorage.setItem(`faxininha:draft:${id}`, code);
    return true;
  } catch {
    return false;
  }
}
