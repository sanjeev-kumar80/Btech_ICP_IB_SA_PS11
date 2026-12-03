import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AUDIO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../storage/audio");

export async function downloadVoice(msg, waMessageId) {
    if (!waMessageId) {
        throw new TypeError("waMessageId is required to save voice media");
    }

    const media = await msg.downloadMedia();
    if (!media?.data) {
        throw new Error(`WhatsApp message ${waMessageId} did not provide downloadable media`);
    }

    const safeId = waMessageId.replace(/[\\/\0]/g, (character) => encodeURIComponent(character));
    const filename = `${safeId}.ogg`;
    const mediaPath = path.join(AUDIO_DIR, filename);
    await fs.mkdir(AUDIO_DIR, { recursive: true });
    await fs.writeFile(mediaPath, Buffer.from(media.data, "base64"));

    return mediaPath;
}
