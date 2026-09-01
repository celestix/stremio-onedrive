import { mergeConfig, type Config, type Env } from "./config/config";
import type { TokenState } from "./onedrive/types";

export interface RequestContext {
  config: Config;
  env: Env;
  baseUrl: string;
  fetch: typeof fetch;
  /** Mutable per-isolate token cache holder, shared across requests via the module cache. */
  tokenCache: { current: TokenState | null };
}

export function buildContext(request: Request, env: Env, fetchImpl: typeof fetch = fetch): RequestContext {
  return {
    config: mergeConfig(env),
    env,
    baseUrl: new URL(request.url).origin,
    fetch: (input, init) => fetchImpl(input, init), 
    tokenCache: getModuleTokenCache(),
  };
}

// Isolate-global token cache so access tokens persist across requests.
const moduleTokenCache: { current: TokenState | null } = { current: null };
function getModuleTokenCache() {
  return moduleTokenCache;
}

/** Test-only: clear the isolate token cache. */
export function resetTokenCache(): void {
  moduleTokenCache.current = null;
}
