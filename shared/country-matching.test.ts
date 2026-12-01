import { describe, expect, it } from "vitest";
import { getCountryAliases, getCountrySearchPatterns, isZambiaCountry, normalizeCountry } from "./country-matching";

describe("country matching", () => {
  it("normalizes case, punctuation, whitespace, and diacritics", () => {
    expect(normalizeCountry("  Côte d’Ivoire  ")).toBe("cote d ivoire");
    expect(normalizeCountry("United-States")).toBe("united states");
  });

  it("matches common aliases and ISO codes for canonical countries", () => {
    expect(getCountryAliases("USA")).toEqual(expect.arrayContaining(["United States", "USA", "US"]));
    expect(getCountryAliases("UAE")).toEqual(expect.arrayContaining(["United Arab Emirates", "AE", "ARE"]));
    expect(getCountryAliases("DRC")).toEqual(expect.arrayContaining(["Democratic Republic of the Congo", "CD", "COD"]));
    expect(getCountryAliases("Zambia")).toEqual(expect.arrayContaining(["Zambia", "ZM", "ZMB"]));
  });

  it("provides ISO codes for ordinary worldwide country selections", () => {
    expect(getCountrySearchPatterns("Canada")).toEqual(expect.arrayContaining(["Canada", "CA", "CAN"]));
    expect(getCountrySearchPatterns("Türkiye")).toEqual(expect.arrayContaining(["Turkey", "Türkiye", "TR", "TUR"]));
  });

  it("recognizes Zambia names and ISO codes inside free-form locations", () => {
    expect(isZambiaCountry("Lusaka, Zambia")).toBe(true);
    expect(isZambiaCountry("Lusaka, ZM")).toBe(true);
    expect(isZambiaCountry("ZMB")).toBe(true);
    expect(isZambiaCountry("Nairobi, Kenya")).toBe(false);
  });
});
