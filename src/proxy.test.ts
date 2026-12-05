import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const TOKEN = "A".repeat(43);

function visit(pathname: string): Response {
  return proxy(new NextRequest(new URL(pathname, "http://localhost")));
}

describe("proxy: public sale pages", () => {
  const previousSecret = process.env.AUTH_SECRET;

  beforeAll(() => {
    process.env.AUTH_SECRET = "x".repeat(48);
  });

  afterAll(() => {
    process.env.AUTH_SECRET = previousSecret;
  });

  it("lets /s/<token> through without a session, with private headers", () => {
    const response = visit(`/s/${TOKEN}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("keeps every other page and API route behind authentication", () => {
    for (const pathname of ["/collection", "/account", "/s", "/sale", "/shipments"]) {
      const response = visit(pathname);
      expect(response.status, pathname).toBeGreaterThanOrEqual(300);
      expect(response.status, pathname).toBeLessThan(400);
    }
    for (const pathname of ["/api/share-links", "/api/cards", "/api/s/x", "/api/card-photos/x/front.jpg"]) {
      expect(visit(pathname).status, pathname).toBe(401);
    }
  });
});
