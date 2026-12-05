import { describe, it, expect } from "vitest";
import { slugify, formatCurrency, formatDate, cn } from "@/lib/utils";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Hello World!")).toBe("hello-world");
    expect(slugify("  Multiple   Spaces  ")).toBe("multiple-spaces");
    expect(slugify("Café & Résumé")).toBe("caf-rsum");
    expect(slugify("already-a-slug")).toBe("already-a-slug");
    expect(slugify("---trim---")).toBe("trim");
  });
});

describe("formatCurrency", () => {
  it("formats USD and ZiG", () => {
    expect(formatCurrency(1234.5, "USD")).toContain("1,234.50");
    expect(formatCurrency("100", "USD")).toContain("100");
    expect(formatCurrency("not-a-number", "USD")).toBe("");
  });
});

describe("formatDate", () => {
  it("returns empty for nullish", () => {
    expect(formatDate(null)).toBe("");
    expect(formatDate(undefined)).toBe("");
  });
  it("formats a date string", () => {
    expect(formatDate("2026-01-15")).toContain("2026");
  });
});

describe("cn", () => {
  it("merges classes", () => {
    expect(cn("a", "b")).toBe("a b");
    expect(cn("px-2", "px-4")).toBe("px-4");
  });
});
