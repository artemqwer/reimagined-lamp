const mockGetUser = jest.fn();
let demo = false;

jest.mock("@supabase/ssr", () => ({
  createServerClient: jest.fn(() => ({ auth: { getUser: mockGetUser } })),
}));
jest.mock("next/headers", () => ({
  cookies: jest.fn(async () => ({
    get: (key: string) => (key === "mf_demo" && demo ? { value: "1" } : undefined),
    getAll: () => [],
  })),
}));

import { NextRequest } from "next/server";
import { GET } from "@/app/api/data/[dimension]/route";

function requestDimension(connector = "ga4", start = "2026-11-11", end = "2026-11-24") {
  const params = new URLSearchParams({ connector, date_from: start, date_to: end });
  return GET(new NextRequest(`http://localhost/api/data/device?${params}`), {
    params: Promise.resolve({ dimension: "device" }),
  });
}

beforeEach(() => {
  demo = false;
  mockGetUser.mockReset().mockResolvedValue({ data: { user: null } });
});

it("populates the audience tables in demo mode even without a live connector", async () => {
  demo = true;
  const response = await requestDimension();
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.source).toBe("demo");
  expect(body.total).toBe(3);
  expect(body.data.map((row: { dimension: string }) => row.dimension)).toEqual(
    expect.arrayContaining(["Desktop", "Mobile", "Tablet"]),
  );
  expect(mockGetUser).not.toHaveBeenCalled();
});

it("still requires authentication for live dimensions", async () => {
  expect((await requestDimension()).status).toBe(401);
  expect(mockGetUser).toHaveBeenCalled();
});

it("rejects invalid periods and unknown connectors in demo mode", async () => {
  demo = true;
  expect((await requestDimension("ga4", "2026-11-24", "2026-11-11")).status).toBe(400);
  expect((await requestDimension("invalid-source")).status).toBe(400);
});
