import { describe, expect, it } from "vitest";
import { canListen, isPremiumBook } from "./access";

describe("access", () => {
  it("keeps Genesis free and Exodus for Premium, as the shelf says", () => {
    expect(isPremiumBook("Genesis")).toBe(false);
    expect(isPremiumBook("Exodus")).toBe(true);
  });

  it("keeps both story series for Premium members", () => {
    expect(isPremiumBook("Women of the Bible")).toBe(true);
    expect(isPremiumBook("Bedtime Bible Stories")).toBe(true);
    expect(canListen({ book: "Bedtime Bible Stories" }, false)).toBe(false);
    expect(canListen({ book: "Bedtime Bible Stories" }, true)).toBe(true);
  });

  it("treats books not on the shelf as Premium", () => {
    expect(isPremiumBook("Psalm")).toBe(true);
  });

  it("lets Premium members hear everything and everyone hear Genesis", () => {
    expect(canListen({ book: "Exodus" }, true)).toBe(true);
    expect(canListen({ book: "Exodus" }, false)).toBe(false);
    expect(canListen({ book: "Genesis" }, false)).toBe(true);
  });
});

describe("books named differently in the data", () => {
  it("finds Psalms by its data name, Psalm, and keeps it Premium", () => {
    expect(isPremiumBook("Psalm")).toBe(true);
    expect(canListen({ book: "Psalm" }, false)).toBe(false);
    expect(canListen({ book: "Psalm", chapter: 1 }, false)).toBe(false);
    expect(canListen({ book: "Psalm" }, true)).toBe(true);
  });

  it("lets everyone hear the free Psalms", () => {
    for (const n of [4, 23, 27, 34, 46, 62, 63, 91, 121, 139]) expect(canListen({ book: "Psalm", chapter: n }, false)).toBe(true);
    expect(canListen({ book: "Exodus", chapter: 23 }, false)).toBe(false);
    expect(canListen({ book: "Bedtime Bible Stories", chapter: 4, kind: "story" }, false)).toBe(false);
  });
});

describe("Walk is free", () => {
  it("lets anyone hear any chapter of Scripture in Walk", () => {
    expect(canListen({ book: "Exodus", chapter: 3 }, false, "walk")).toBe(true);
    expect(canListen({ book: "Psalm", chapter: 13 }, false, "walk")).toBe(true);
    expect(canListen({ book: "John", chapter: 1 }, false, "walk")).toBe(true);
  });
  it("keeps Sleep and the stories behind Premium", () => {
    expect(canListen({ book: "Exodus", chapter: 3 }, false, "sleep")).toBe(false);
    expect(canListen({ book: "Exodus", chapter: 3 }, false)).toBe(false);
    expect(canListen({ book: "Women of the Bible", chapter: 1, kind: "story" }, false, "walk")).toBe(false);
    expect(canListen({ book: "Genesis", chapter: 1 }, false, "sleep")).toBe(true);
    expect(canListen({ book: "Psalm", chapter: 23 }, false, "sleep")).toBe(true);
    expect(canListen({ book: "Exodus", chapter: 3 }, true, "sleep")).toBe(true);
  });
});
