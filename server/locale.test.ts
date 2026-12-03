import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const { fakeDb, drizzleMock } = vi.hoisted(() => {
  const fakeDb = {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  };
  return { fakeDb, drizzleMock: vi.fn(() => fakeDb) };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: drizzleMock }));

import {
  getDefaultLocaleForCountryCode,
  getDefaultLocaleForLocation,
  isSupportedLocale,
  translate,
} from "../shared/i18n";
import { getCountryCodeFromLocation } from "../shared/country-matching";
import { setUserLocalePreference } from "./db";
import { appRouter } from "./routers";

function limitResult<T>(value: T[]) {
  return {
    from: () => ({
      where: () => ({
        limit: async () => value,
      }),
    }),
  };
}

function createContext(): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: 99,
      openId: "locale-test-user",
      email: "locale-test@example.com",
      name: "Locale Test User",
      loginMethod: "password",
      role: "user",
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("country-dependent locale resolution", () => {
  it("extracts ISO alpha-2 codes from free-form locations and aliases", () => {
    expect(getCountryCodeFromLocation("Nairobi, Kenya")).toBe("KE");
    expect(getCountryCodeFromLocation("Lusaka, ZMB")).toBe("ZM");
    expect(getCountryCodeFromLocation("Côte d’Ivoire")).toBe("CI");
    expect(getCountryCodeFromLocation("A location without a country")).toBeNull();
  });

  it("selects the configured locale for mapped countries and honest English fallback elsewhere", () => {
    expect(getDefaultLocaleForCountryCode("KE")).toBe("sw");
    expect(getDefaultLocaleForCountryCode("BR")).toBe("pt");
    expect(getDefaultLocaleForCountryCode("BD")).toBe("bn");
    expect(getDefaultLocaleForCountryCode("ZM")).toBe("en");
    expect(getDefaultLocaleForCountryCode("XX")).toBe("en");
    expect(getDefaultLocaleForLocation("Mwanza, Tanzania")).toEqual({ locale: "sw", countryCode: "TZ" });
  });

  it("rejects unsupported locales and falls back when a catalog entry is unavailable", () => {
    expect(isSupportedLocale("fr")).toBe(true);
    expect(isSupportedLocale("xx")).toBe(false);
    expect(translate("fr", "home")).toBe("Accueil");
    expect(translate("hi", "home")).toBe("Home");
  });
});

describe("locale preference persistence contract", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://locale-test";
    fakeDb.select.mockReset();
    fakeDb.insert.mockReset();
    fakeDb.update.mockReset();
    drizzleMock.mockClear();
  });

  it("persists a manual locale while retaining the detected country", async () => {
    fakeDb.select
      .mockReturnValueOnce(limitResult([{ id: 99, location: "Nairobi, Kenya" }]))
      .mockReturnValueOnce(limitResult([]));
    const values = vi.fn().mockResolvedValue(undefined);
    fakeDb.insert.mockReturnValue({ values });

    const result = await setUserLocalePreference(99, { locale: "fr", source: "manual" });

    expect(result).toEqual({ locale: "fr", countryCode: "KE", source: "manual" });
    expect(values).toHaveBeenCalledWith({ userId: 99, countryCode: "KE", locale: "fr", source: "manual" });
  });

  it("uses the detected country locale when the user restores country-based selection", async () => {
    fakeDb.select
      .mockReturnValueOnce(limitResult([{ id: 99, location: "Nairobi, Kenya" }]))
      .mockReturnValueOnce(limitResult([{ userId: 99 }]));
    const set = vi.fn().mockResolvedValue(undefined);
    fakeDb.update.mockReturnValue({ set: () => ({ where: set }) });

    const result = await setUserLocalePreference(99, { locale: "fr", source: "country" });

    expect(result).toEqual({ locale: "sw", countryCode: "KE", source: "country" });
    expect(set).toHaveBeenCalled();
  });

  it("does not accept an unsupported manual locale", async () => {
    fakeDb.select.mockReturnValueOnce(limitResult([{ id: 99, location: "Lusaka, Zambia" }]));

    await expect(setUserLocalePreference(99, { locale: "xx", source: "manual" })).rejects.toThrow("Unsupported locale");
    expect(fakeDb.insert).not.toHaveBeenCalled();
    expect(fakeDb.update).not.toHaveBeenCalled();
  });
});

describe("locale router validation", () => {
  it("rejects unsupported locale values before reaching persistence", async () => {
    const caller = appRouter.createCaller(createContext());

    await expect(
      caller.locale.set({ locale: "xx" as never, source: "manual" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
