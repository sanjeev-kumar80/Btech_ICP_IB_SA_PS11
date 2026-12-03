import { describe, expect, it, vi } from "vitest";
import { createJob, handleMessage, PROCESSING_ERROR_REPLY } from "./message.handler.js";
import { enqueueByOwner } from "./queue.js";

describe("createJob", () => {
    const owner = ["15551234567"];

    it("filters a message before checking duplicates or downloading media", async () => {
        const hasVoiceNote = vi.fn();
        const downloadVoice = vi.fn();
        const job = await createJob({
            type: "ptt",
            from: "15550000000@c.us",
            id: { _serialized: "message-id" },
            downloadMedia: vi.fn()
        }, owner, { hasVoiceNote, downloadVoice });

        expect(job).toBeNull();
        expect(hasVoiceNote).not.toHaveBeenCalled();
        expect(downloadVoice).not.toHaveBeenCalled();
    });

    it("does not download duplicate voice messages", async () => {
        const hasVoiceNote = vi.fn().mockResolvedValue(true);
        const downloadVoice = vi.fn();
        const msg = {
            type: "audio",
            from: "15551234567@c.us",
            id: { _serialized: "message-id" },
            downloadMedia: vi.fn()
        };

        expect(await createJob(msg, owner, { ownerId: "owner-id", hasVoiceNote, downloadVoice })).toBeNull();
        expect(hasVoiceNote).toHaveBeenCalledWith("message-id", "owner-id");
        expect(downloadVoice).not.toHaveBeenCalled();
    });

    it("builds a voice Job after saving its media", async () => {
        const hasVoiceNote = vi.fn().mockResolvedValue(false);
        const downloadVoice = vi.fn().mockResolvedValue("/server/storage/audio/message.ogg");
        const msg = {
            type: "ptt",
            from: "15551234567@c.us",
            id: { _serialized: "message-id" }
        };

        await expect(createJob(msg, owner, {
            ownerId: "owner-id",
            hasVoiceNote,
            downloadVoice
        })).resolves.toEqual({
            kind: "VOICE",
            ownerId: "owner-id",
            waMessageId: "message-id",
            chatId: "15551234567@c.us",
            from: "15551234567@c.us",
            requiresApproval: false,
            audioPath: "/server/storage/audio/message.ogg"
        });
        expect(downloadVoice).toHaveBeenCalledWith(msg, "message-id");
    });

    it("maps chat messages to TEXT Jobs", async () => {
        const hasVoiceNote = vi.fn();
        const downloadVoice = vi.fn();
        await expect(createJob({
            type: "chat",
            from: "15551234567@c.us",
            id: { _serialized: "text-id" },
            body: "hello"
        }, owner, { ownerId: "owner-id", hasVoiceNote, downloadVoice })).resolves.toEqual({
            kind: "TEXT",
            ownerId: "owner-id",
            waMessageId: "text-id",
            chatId: "15551234567@c.us",
            from: "15551234567@c.us",
            requiresApproval: false,
            text: "hello"
        });
        expect(hasVoiceNote).not.toHaveBeenCalled();
        expect(downloadVoice).not.toHaveBeenCalled();
    });

    it("forwards confirmation replies as normal TEXT Jobs and replies with the result", async () => {
        const msg = {
            type: "chat",
            from: "15551234567@c.us",
            id: { _serialized: "confirmation-id" },
            body: "haan"
        };
        const processJob = vi.fn().mockResolvedValue({ replyText: "Confirmed" });
        const waClient = { sendMessage: vi.fn().mockResolvedValue(undefined) };

        await handleMessage(msg, owner, waClient, { ownerId: "owner-id", processJob });

        expect(processJob).toHaveBeenCalledWith({
            kind: "TEXT",
            ownerId: "owner-id",
            waMessageId: "confirmation-id",
            chatId: "15551234567@c.us",
            from: "15551234567@c.us",
            requiresApproval: false,
            text: "haan"
        });
        expect(waClient.sendMessage).toHaveBeenCalledExactlyOnceWith(
            "15551234567@c.us",
            "Confirmed"
        );
    });

    it("replies once with the fallback when processJob throws", async () => {
        const msg = {
            type: "chat",
            from: "15551234567@c.us",
            id: { _serialized: "failed-id" },
            body: "hello"
        };
        const processJob = vi.fn().mockRejectedValue(new Error("processor unavailable"));
        const waClient = { sendMessage: vi.fn().mockResolvedValue(undefined) };
        const logError = vi.fn();

        await handleMessage(msg, owner, waClient, { ownerId: "owner-id", processJob, logError });

        expect(waClient.sendMessage).toHaveBeenCalledExactlyOnceWith(
            "15551234567@c.us",
            PROCESSING_ERROR_REPLY
        );
        expect(logError).toHaveBeenCalledOnce();
    });

    it("processes jobs sequentially for each sender while allowing other senders through", async () => {
        const started = [];
        let releaseFirst;
        const firstGate = new Promise((resolve) => {
            releaseFirst = resolve;
        });
        const first = enqueueByOwner("15551234567", async () => {
            started.push("first");
            await firstGate;
        });
        const second = enqueueByOwner("15551234567", async () => {
            started.push("second");
        });
        const otherSender = enqueueByOwner("15557654321", async () => {
            started.push("other");
        });

        await new Promise((resolve) => setImmediate(resolve));
        expect(started).toEqual(["first", "other"]);

        releaseFirst();
        await Promise.all([first, second, otherSender]);
        expect(started).toEqual(["first", "other", "second"]);
    });
});
