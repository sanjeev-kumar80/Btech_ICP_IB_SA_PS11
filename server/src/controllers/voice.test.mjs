import { describe, expect, it, vi } from "vitest";
import { getVoiceNote, rerunTranscript, streamAudio } from "./voice.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("voice controller id validation", () => {
  it.each([
    ["getVoiceNote", getVoiceNote],
    ["streamAudio", streamAudio],
    ["rerunTranscript", rerunTranscript],
  ])("%s returns 400 INVALID_ID for malformed object ids", async (_name, handler) => {
    const req = { params: { id: "not-an-object-id" }, ownerId: "507f1f77bcf86cd799439011" };
    const res = createMockRes();
    const next = vi.fn();

    await handler(req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({
      success: false,
      error: { code: "INVALID_ID", message: "Invalid voice note id" },
    });
    expect(next).not.toHaveBeenCalled();
  });
});
