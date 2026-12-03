const mongoose = require("mongoose");

async function hasVoiceNote(waMessageId) {
    if (!waMessageId) {
        throw new TypeError("waMessageId is required to check for duplicate voice notes");
    }

    const database = mongoose.connection.db;
    if (!database) {
        throw new Error("MongoDB must be connected before checking voice-note duplicates");
    }

    const note = await database
        .collection("voicenotes")
        .findOne({ waMessageId }, { projection: { _id: 1 } });

    return note !== null;
}

module.exports = { hasVoiceNote };