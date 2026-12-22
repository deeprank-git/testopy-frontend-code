import { describe, expect, it } from "vitest";
import { DEVICES, deviceSize, fitScale } from "./preview-devices";

describe("deviceSize", () => {
  it("gives each device its screen size, portrait by default", () => {
    expect(deviceSize("desktop", false)).toEqual({ width: 1440, height: 900 });
    expect(deviceSize("mobile", false)).toEqual({ width: 390, height: 844 });
  });

  it("swaps width and height when a phone or tablet is turned sideways", () => {
    expect(deviceSize("mobile", true)).toEqual({ width: 844, height: 390 });
    expect(deviceSize("tablet", true)).toEqual({ width: 1180, height: 820 });
  });

  it("never rotates desktops and laptops", () => {
    expect(deviceSize("laptop", true)).toEqual(deviceSize("laptop", false));
    expect(DEVICES.desktop.rotatable).toBe(false);
  });
});

describe("fitScale", () => {
  it("shrinks a wide screen to the space's width", () => {
    expect(fitScale({ width: 1440, height: 900 }, { width: 720 })).toBe(0.5);
  });

  it("also fits the height when one is given (the whole screen visible)", () => {
    expect(fitScale({ width: 1440, height: 900 }, { width: 1440, height: 450 })).toBe(0.5);
  });

  it("never enlarges past 100%", () => {
    expect(fitScale({ width: 390, height: 844 }, { width: 1200, height: 2000 })).toBe(1);
  });

  it("is a safe small number for an empty space", () => {
    expect(fitScale({ width: 1440, height: 900 }, { width: 0 })).toBeGreaterThan(0);
  });
});
