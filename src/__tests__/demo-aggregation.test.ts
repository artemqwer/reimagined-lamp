import { mockWindsorRows } from "@/lib/mockWindsorData";

it("uses the same sessions and conversion totals in demo tables and daily charts", () => {
  const from = "2026-11-11";
  const to = "2026-11-24";
  const breakdown = mockWindsorRows("channel", from, to);
  const byDay = mockWindsorRows("date,channel", from, to);
  expect(breakdown.length).toBeGreaterThan(0);
  expect(byDay).toHaveLength(breakdown.length * 14);
  for (const channel of breakdown) {
    const days = byDay.filter((row) => row.dimension === channel.dimension);
    expect(channel.date).toBeNull();
    expect(channel.clicks).toBe(days.reduce((sum, row) => sum + row.clicks, 0));
    expect(channel.conversions).toBe(days.reduce((sum, row) => sum + row.conversions, 0));
    expect(channel.conversion_value).toBeCloseTo(
      days.reduce((sum, row) => sum + row.conversion_value, 0),
    );
  }
});
