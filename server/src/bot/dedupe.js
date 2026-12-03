import VoiceNote from "../models/VoiceNote.js";

export async function hasVoiceNote(waMessageId, ownerId) {
    if (!waMessageId || !ownerId) {
        throw new TypeError("waMessageId and ownerId are required to check duplicate voice notes");
    }

    return Boolean(await VoiceNote.exists({ waMessageId, ownerId }));
}
