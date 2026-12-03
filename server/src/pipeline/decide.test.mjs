import { describe, expect, it } from "vitest";
import { amountPaiseFromLlm, decide } from "./decide.js";

describe("amountPaiseFromLlm", () => {
  it("prefers integer amountPaise and falls back to rupees or amount", () => {
    expect(amountPaiseFromLlm({ amountPaise: 25000, amountRupees: 100 })).toBe(25000);
    expect(amountPaiseFromLlm({ amountRupees: 150.5 })).toBe(15050);
    expect(amountPaiseFromLlm({ amount: 75 })).toBe(7500);
    expect(amountPaiseFromLlm({})).toBeNull();
  });
});

describe("decide", () => {
  it("auto-applies high-confidence transactions below bigAmountPaise", () => {
    const result = decide({
      sttConf: 0.96,
      llm: { intent: "ADD_CREDIT", amountRupees: 200, confidence: 0.94 },
      parserAmountPaise: 20000,
      match: { candidates: [{ contact: { _id: "1", name: "Raman" }, score: 0.98 }], ambiguous: false },
      settings: { confThreshold: 0.75, bigAmountPaise: 500000 },
    });
    expect(result.needsConfirm).toBe(false);
    expect(result.reasons).toEqual([]);
    expect(result.amountPaise).toBe(20000);
  });

  it("flags low confidence, big amounts, ambiguous names, and amount mismatches", () => {
    const result = decide({
      sttConf: 0.6,
      llm: { intent: "PAYMENT_RECEIVED", amountRupees: 6000, confidence: 0.7 },
      parserAmountPaise: 550000,
      match: {
        candidates: [
          { contact: { _id: "1", name: "Raman" }, score: 0.81 },
          { contact: { _id: "2", name: "Naman" }, score: 0.79 },
        ],
      },
      settings: { confThreshold: 0.75, bigAmountPaise: 500000 },
    });
    expect(result.needsConfirm).toBe(true);
    expect(result.ambiguous).toBe(true);
    expect(result.reasons).toEqual(
      expect.arrayContaining(["LOW_CONFIDENCE", "BIG_AMOUNT", "AMBIGUOUS_NAME", "AMOUNT_MISMATCH"])
    );
  });

  it("always requires confirmation for sensitive, contact-change, or unknown intents", () => {
    expect(decide({ llm: { intent: "UNDO_LAST", confidence: 1 } }).reasons).toContain("SENSITIVE_INTENT");
    expect(decide({ llm: { intent: "ADD_CONTACT", confidence: 1 } }).reasons).toContain("CONTACT_CHANGE");
    expect(decide({ llm: { intent: "UNKNOWN", confidence: 1 } }).reasons).toContain("UNKNOWN_INTENT");
  });
});
