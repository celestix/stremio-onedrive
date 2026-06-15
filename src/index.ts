export default {
  async fetch(_request: Request, _env: unknown, _ctx: unknown): Promise<Response> {
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
};
