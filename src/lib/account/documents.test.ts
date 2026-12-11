// @vitest-environment node

import { describe, expect, it } from "vitest";
import { MAX_DOCUMENT_BYTES, documentLabel, validateDocument } from "./documents";

describe("document validation", () => {
  it("detects the file format from its signature", async () => {
    const document = new File(["%PDF-1.7"], "statement.pdf");
    await expect(validateDocument(document)).resolves.toEqual({ contentType: "application/pdf", extension: "pdf" });
    expect(documentLabel("address-a.pdf")).toBe("Proof of address");
  });

  it("rejects a file with only a claimed MIME type", async () => {
    const document = new File(["<html>"], "fake.pdf", { type: "application/pdf" });
    await expect(validateDocument(document)).rejects.toThrow("Choose a valid PDF, JPEG, or PNG file.");
  });

  it("rejects empty and oversized uploads", async () => {
    await expect(validateDocument(new File([], "empty.png"))).rejects.toThrow("up to 5 MB");
    const oversized = new File([new Uint8Array(MAX_DOCUMENT_BYTES + 1)], "large.png");
    await expect(validateDocument(oversized)).rejects.toThrow("up to 5 MB");
  });
});
