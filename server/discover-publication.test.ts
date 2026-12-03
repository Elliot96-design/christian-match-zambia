import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

vi.mock("./db", () => ({
  getDiscoverableProfile: vi.fn(),
  getUserById: vi.fn(),
  recordSwipe: vi.fn(),
  createNotification: vi.fn(),
}));

import * as db from "./db";

function makeCtx(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "viewer-1",
      email: "viewer@example.com",
      name: "Viewer",
      loginMethod: "password",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
      age: 30,
      gender: "male",
      location: "Lusaka, Zambia",
      church: "UCZ",
      bio: "A profile",
      photoUrl: null,
      photoKey: null,
      profileComplete: true,
      isBanned: false,
      phone: null,
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const publishedProfile = {
  id: 2,
  name: "Published Member",
  age: 28,
  gender: "female" as const,
  location: "Kitwe, Zambia",
  church: "UCZ",
  bio: "A public profile",
  photoUrl: "https://example.com/profile.jpg",
  isPremium: false,
  denomination: null,
  faithLevel: null,
  bibleVersion: null,
  prayerFrequency: null,
  lookingFor: null,
  ageRangeMin: null,
  ageRangeMax: null,
  preferredLocation: null,
  isOnline: true,
  occupation: null,
  isVerified: false,
  createdAt: new Date(),
};

describe("profile publication and blocking enforcement", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns only the safe public projection for another user's profile", async () => {
    vi.mocked(db.getDiscoverableProfile).mockResolvedValue(publishedProfile);

    const result = await appRouter.createCaller(makeCtx()).profile.get({ userId: 2 });

    expect(result).toEqual(publishedProfile);
    expect(result).not.toHaveProperty("email");
    expect(result).not.toHaveProperty("phone");
    expect(result).not.toHaveProperty("passwordHash");
    expect(db.getDiscoverableProfile).toHaveBeenCalledWith(1, 2);
  });

  it.each([
    ["incomplete", undefined],
    ["photo-less", undefined],
    ["hidden", undefined],
    ["banned or inactive", undefined],
    ["blocked in either direction", undefined],
  ])("rejects a %s target from public profile access", async (_reason, profile) => {
    vi.mocked(db.getDiscoverableProfile).mockResolvedValue(profile);

    await expect(appRouter.createCaller(makeCtx()).profile.get({ userId: 2 })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects like and swipe actions when the target is no longer discoverable", async () => {
    vi.mocked(db.getDiscoverableProfile).mockResolvedValue(undefined);
    const caller = appRouter.createCaller(makeCtx());

    await expect(caller.browse.recordLike({ targetId: 2 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller.browse.recordAction({ targetId: 2, action: "like" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(db.recordSwipe).not.toHaveBeenCalled();
  });
});
