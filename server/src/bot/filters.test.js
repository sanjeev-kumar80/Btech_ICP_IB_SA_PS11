import { describe, expect, it } from "vitest";
import filters from "./filters.js";

const { getMessageType, shouldProcess } = filters;

describe("shouldProcess", () => {
    const owner = ["15551234567", "15557654321@c.us"];

    it("allows direct chats from numbers on the owner whitelist", () => {
        expect(shouldProcess({ from: "15551234567@c.us" }, owner)).toBe(true);
        expect(shouldProcess({ from: "15557654321@c.us" }, owner)).toBe(true);
    });

    it("allows the owner's own messages even when their chat is not whitelisted", () => {
        expect(shouldProcess({ from: "15550000000@c.us", fromMe: true }, owner)).toBe(true);
    });

    it("ignores groups and the status broadcast", () => {
        expect(shouldProcess({ from: "12345-67890@g.us" }, owner)).toBe(false);
        expect(shouldProcess({ from: "status@broadcast", fromMe: true }, owner)).toBe(false);
    });

    it("ignores direct chats from numbers not on the owner whitelist", () => {
        expect(shouldProcess({ from: "15550000000@c.us" }, owner)).toBe(false);
        expect(shouldProcess({ from: "15550000000@c.us" }, [])).toBe(false);
    });

    it("rejects malformed messages", () => {
        expect(shouldProcess(null, owner)).toBe(false);
        expect(shouldProcess({ from: "15551234567@c.us" }, null)).toBe(false);
    });
});

describe("getMessageType", () => {
    it.each([
        ["chat", "TEXT"],
        ["ptt", "VOICE"],
        ["audio", "VOICE"]
    ])("maps %s messages to %s", (messageType, expected) => {
        expect(getMessageType({ type: messageType })).toBe(expected);
    });

    it("returns null for unsupported message types", () => {
        expect(getMessageType({ type: "image" })).toBeNull();
    });
});
