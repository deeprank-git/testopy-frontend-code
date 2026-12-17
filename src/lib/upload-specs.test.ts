import { describe, expect, it } from "vitest";
import { UPLOAD_SPECS } from "./upload-specs";

describe("UPLOAD_SPECS", () => {
  it("fills in every row for every upload field", () => {
    for (const [key, s] of Object.entries(UPLOAD_SPECS)) {
      for (const field of ["title", "shape", "size", "format", "fileSize"] as const) {
        expect(s[field].trim(), `${key}.${field}`).not.toBe("");
      }
      expect(s.fileSize, key).toContain("20 MB"); // the server's limit (middleware/upload.js)
    }
  });
});
