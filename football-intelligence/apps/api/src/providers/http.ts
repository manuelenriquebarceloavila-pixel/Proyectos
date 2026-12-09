export class ProviderConfigurationError extends Error {
  constructor(provider: string, variable: string) {
    super(`${provider} is not configured: missing ${variable}`);
    this.name = "ProviderConfigurationError";
  }
}

export class ProviderRequestError extends Error {
  constructor(provider: string, status: number, message: string) {
    super(`${provider} request failed (${status}): ${message}`);
    this.name = "ProviderRequestError";
  }
}

export async function requestJson<T>(
  provider: string,
  url: URL,
  headers: Record<string, string>,
  timeoutMs = 10_000
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      throw new ProviderRequestError(provider, response.status, detail || response.statusText);
    }
    return await response.json() as T;
  } finally {
    clearTimeout(timeout);
  }
}

export function requiredEnv(name: string, provider: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new ProviderConfigurationError(provider, name);
  return value;
}
