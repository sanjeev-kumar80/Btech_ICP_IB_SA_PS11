const { shouldProcess, getMessageType } = require("./filters");
const { hasVoiceNote } = require("./dedupe");
const { downloadVoice } = require("./media");
const { enqueueByOwner } = require("./queue");
const { processJob } = require("../orchestrator");

const PROCESSING_ERROR_REPLY = "AI band hai, thodi der baad try karein";

function getWaMessageId(msg) {
    const id = typeof msg?.id === "string" ? msg.id : msg?.id?._serialized;
    if (!id) {
        throw new Error("WhatsApp message is missing its serialized message ID");
    }

    return id;
}

async function createJob(msg, owner, dependencies = {}) {
    if (!shouldProcess(msg, owner)) return null;

    const type = getMessageType(msg);
    if (!type) return null;

    const checkDuplicate = dependencies.hasVoiceNote || hasVoiceNote;
    const saveVoice = dependencies.downloadVoice || downloadVoice;
    const waMessageId = getWaMessageId(msg);
    const chatId = msg.fromMe && msg.to ? msg.to : msg.from;
    const from = msg.author || msg.from;

    if (type === "TEXT") {
        return {
            type,
            waMessageId,
            chatId,
            from,
            text: msg.body
        };
    }

    if (await checkDuplicate(waMessageId)) return null;

    const mediaPath = await saveVoice(msg, waMessageId);
    return {
        type,
        waMessageId,
        chatId,
        from,
        mediaPath
    };
}

async function handleMessage(msg, owner, waClient, dependencies = {}) {
    const buildJob = dependencies.createJob || createJob;
    const enqueue = dependencies.enqueueByOwner || enqueueByOwner;
    const runJob = dependencies.processJob || processJob;
    const logError = dependencies.logError || console.error;

    let job;
    try {
        job = await buildJob(msg, owner, dependencies);
    } catch (error) {
        logError("WhatsApp message could not be converted to a Job:", error);
        return null;
    }

    if (!job) return null;

    const ownerKey = job.from || job.chatId;
    try {
        return await enqueue(ownerKey, async () => {
            let replyText;
            try {
                const result = await runJob(job);
                if (typeof result?.replyText !== "string") {
                    throw new Error("orchestrator.processJob must return a string replyText");
                }
                replyText = result.replyText;
            } catch (error) {
                logError("WhatsApp Job processing failed:", error);
                replyText = PROCESSING_ERROR_REPLY;
            }

            await waClient.sendMessage(job.chatId, replyText);
            return replyText;
        });
    } catch (error) {
        logError("WhatsApp reply could not be sent:", error);
        return null;
    }
}

function registerMessageHandler(waClient, owner, dependencies = {}) {
    waClient.on("message", (msg) => {
        handleMessage(msg, owner, waClient, dependencies).catch((error) => {
            (dependencies.logError || console.error)("WhatsApp message handler failed:", error);
        });
    });
}

module.exports = {
    createJob,
    getWaMessageId,
    handleMessage,
    registerMessageHandler,
    PROCESSING_ERROR_REPLY
};