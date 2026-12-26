import { afterEach, expect, it, vi } from "vitest";
import { upstream } from "../api/_lib/upstream.js";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function request(origin, path = "/api/rpc") {
  vi.stubEnv("ADHIKAR_ORIGIN", origin);
  const req = {
    method: "POST",
    headers: { host: "app.example.com", "content-type": "application/json", authorization: "Bearer test" },
    body: { method: "control.report" },
  };
  const res = {
    setHeader: vi.fn(),
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; },
    end(data) { this.body = data; },
  };
  await upstream(req, res, path);
  return res;
}

it.each([undefined, "http://api.example.com", "https://app.example.com", "https://api.example.com/api/rpc"])(
  "keeps credentials local for invalid origin %s", async (origin) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn());
    const res = await request(origin);
    expect(res.statusCode).toBe(503);
    expect(res.body.message).not.toContain("ADHIKAR_ORIGIN");
    expect(fetch).not.toHaveBeenCalled();
  },
);

it("preserves the operator sign-in challenge and forwards authorization", async () => {
  const error = { message: "Sign in" };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(error, { status: 401 })));
  const res = await request(" https://api.example.com/ ");
  const [url, options] = fetch.mock.calls[0];
  expect(url.href).toBe("https://api.example.com/api/rpc");
  expect(options.headers.authorization).toBe("Bearer test");
  expect(res.statusCode).toBe(401);
  expect(JSON.parse(res.body)).toEqual(error);
});

it("returns JSON when an incorrect server serves an HTML page", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html/>")));
  const res = await request("https://api.example.com");
  expect(res.statusCode).toBe(502);
  expect(res.body.code).toBe("unavailable");
});

it("forwards quotation PDFs intact", async () => {
  const bytes = Buffer.from([37, 80, 68, 70, 255]);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(bytes, { headers: { "content-type": "application/pdf" } })));
  const res = await request("https://api.example.com", "/api/quotations");
  expect(res.body).toEqual(bytes);
});
