import { buildContext } from "./context";
import { route } from "./router";
import type { Env } from "./config/config";

export default {
  async fetch(request: Request, env: Env, _ctx?: unknown): Promise<Response> {
    const context = buildContext(request, env);
    return route(context, request);
  },
};
