import { describe, expect, it } from "vitest";
import { dayLengthHours, monthlyDaylight } from "./daylight";

describe("daylight from coordinates (pure computation)", () => {
  it("equator is about 12 h all year", () => {
    for (const h of monthlyDaylight(0)) expect(h).toBeGreaterThan(12.0), expect(h).toBeLessThan(12.3);
  });
  it("London (51.5° N): about 16.5 h at the June solstice, about 7.8 h at the December solstice", () => {
    expect(dayLengthHours(51.5, 172)).toBeCloseTo(16.5, 0);
    expect(dayLengthHours(51.5, 355)).toBeCloseTo(7.8, 0);
  });
  it("Sydney (33.9° S) mirrors the seasons: about 14.4 h in December, 9.9 h in June", () => {
    expect(dayLengthHours(-33.9, 355)).toBeCloseTo(14.4, 0);
    expect(dayLengthHours(-33.9, 172)).toBeCloseTo(9.9, 0);
  });
  it("Tromsø (69.6° N): midnight sun in June, polar night in December", () => {
    expect(dayLengthHours(69.6, 172)).toBe(24);
    expect(dayLengthHours(69.6, 355)).toBe(0);
    const m = monthlyDaylight(69.6);
    expect(m[5]).toBe(24);
    expect(m[11]).toBe(0);
  });
  it("high latitudes have a far wider summer–winter range than the tropics", () => {
    const range = (lat: number) => { const m = monthlyDaylight(lat); return Math.max(...m) - Math.min(...m); };
    expect(range(60)).toBeGreaterThan(range(20) * 4);
  });
});
