import { describe, expect, it } from "vitest";
import { jaroWinkler, normalizeName, rankContacts } from "./nameMatch.js";

describe("normalizeName", () => {
  it("normalizes unicode, punctuation, and extra whitespace", () => {
    expect(normalizeName("  Rakesh   Sharma! ")).toBe("rakesh sharma");
    expect(normalizeName("Priya—Stores.")).toBe("priya stores");
  });
});

describe("jaroWinkler", () => {
  it("returns 1 for identical normalized names and 0 when empty or disjoint", () => {
    expect(jaroWinkler("Naman", "naman")).toBe(1);
    expect(jaroWinkler("", "Naman")).toBe(0);
    expect(jaroWinkler("abc", "xyz")).toBe(0);
  });
});

describe("rankContacts", () => {
  const contacts = [
    { _id: "1", name: "Raman Kumar", aliases: ["Ramu"] },
    { _id: "2", name: "Naman Gupta", aliases: ["Naman"] },
  ];

  it("ranks exact alias matches at the top", () => {
    const ranked = rankContacts("Ramu", contacts);
    expect(ranked[0].contact._id).toBe("1");
    expect(ranked[0].score).toBe(1);
  });

  it("scores close spellings higher than distant contacts", () => {
    const ranked = rankContacts("Naman", contacts);
    expect(ranked[0].contact._id).toBe("2");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });
});
