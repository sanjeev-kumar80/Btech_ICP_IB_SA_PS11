function normalizeWhatsAppId(value) {
    if (typeof value !== "string" && typeof value !== "number") return "";

    const [user] = String(value).trim().toLowerCase().split("@");
    if (!user) return "";

    const digits = user.replace(/\D/g, "");
    return digits || user;
}

function shouldProcess(msg, owner) {
    const chatId = msg?.from;
    if (typeof chatId !== "string") return false;
    if (chatId === "status@broadcast" || chatId.endsWith("@g.us")) return false;
    if (msg.fromMe) return true;

    const senderId = normalizeWhatsAppId(chatId);
    if (!senderId || !Array.isArray(owner)) return false;

    return owner.some((allowedId) => normalizeWhatsAppId(allowedId) === senderId);
}

function getMessageType(msg) {
    switch (msg?.type) {
        case "chat":
            return "TEXT";
        case "ptt":
        case "audio":
            return "VOICE";
        default:
            return null;
    }
}

module.exports = {
    shouldProcess,
    getMessageType
};