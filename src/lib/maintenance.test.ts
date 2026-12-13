import { describe, expect, it } from "vitest";
import { isMaintenanceResponse, shouldShowMaintenance } from "./maintenance";

describe("shouldShowMaintenance", () => {
  it("never shows while maintenance mode is off", () => {
    expect(shouldShowMaintenance({ on: false, role: "student", pathname: "/dashboard" })).toBe(false);
    expect(shouldShowMaintenance({ on: false, role: null, pathname: "/" })).toBe(false);
  });

  it("shows to visitors and students on site pages", () => {
    expect(shouldShowMaintenance({ on: true, role: null, pathname: "/" })).toBe(true);
    expect(shouldShowMaintenance({ on: true, role: "student", pathname: "/dashboard/tests" })).toBe(true);
    expect(shouldShowMaintenance({ on: true, role: null, pathname: "/authors" })).toBe(true);
  });

  it("never shows to admins", () => {
    expect(shouldShowMaintenance({ on: true, role: "admin", pathname: "/" })).toBe(false);
  });

  it("leaves the sign-in page and the admin dashboard open", () => {
    expect(shouldShowMaintenance({ on: true, role: null, pathname: "/auth" })).toBe(false);
    expect(shouldShowMaintenance({ on: true, role: "student", pathname: "/admin-dashboard" })).toBe(false);
    expect(shouldShowMaintenance({ on: true, role: null, pathname: "/admin-dashboard/settings" })).toBe(false);
  });
});

describe("isMaintenanceResponse", () => {
  it("matches only a 503 flagged as maintenance", () => {
    expect(isMaintenanceResponse(503, { maintenance: true })).toBe(true);
    expect(isMaintenanceResponse(503, { message: "Bad gateway" })).toBe(false);
    expect(isMaintenanceResponse(500, { maintenance: true })).toBe(false);
    expect(isMaintenanceResponse(undefined, null)).toBe(false);
  });
});
