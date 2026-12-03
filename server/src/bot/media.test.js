import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { downloadVoice } from "./media.js";

const audioDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../storage/audio");
let savedMediaPath;

afterEach(async () => {
    if (savedMediaPath) {
        await fs.rm(savedMediaPath, { force: true });
        savedMediaPath = null;
    }
});

describe("downloadVoice", () => {
    it("writes WhatsApp media to storage/audio/<id>.ogg", async () => {
        const waMessageId = `vitest-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const msg = {
            downloadMedia: async () => ({
                data: Buffer.from("voice note").toString("base64")
            })
        };

        savedMediaPath = await downloadVoice(msg, waMessageId);

        expect(savedMediaPath).toBe(path.join(audioDirectory, `${waMessageId}.ogg`));
        await expect(fs.readFile(savedMediaPath, "utf8")).resolves.toBe("voice note");
    });

    it("fails explicitly when WhatsApp returns no media", async () => {
        await expect(downloadVoice({ downloadMedia: async () => null }, "missing-media"))
            .rejects.toThrow("did not provide downloadable media");
    });
});
