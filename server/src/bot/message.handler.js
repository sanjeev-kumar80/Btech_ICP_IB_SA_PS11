import Owner from "../models/Owner.js";
import { getMessageType, shouldProcess } from "./filters.js";
import { hasVoiceNote } from "./dedupe.js";
import { downloadVoice } from "./media.js";
import { enqueueByOwner } from "./queue.js";
import { enqueuePersistedJob, resumePendingJobs } from "./queue.js";
import { processJob } from "../orchestrator.js";

export const PROCESSING_ERROR_REPLY = "AI band hai, thodi der baad try karein";

function getWaMessageId(msg) {
    const id = typeof msg?.id === "string" ? msg.id : msg?.id?._serialized;
    if (!id) {
        throw new Error("WhatsApp message is missing its serialized message ID");
    }

    return id;
}

function normalizeNumber(value) {
    return String(value || "").replace(/@.*$/, "").replace(/\D/g, "");
}

async function findOwnerId(msg) {
    const number = normalizeNumber(msg.author || (msg.fromMe && msg.to ? msg.to : msg.from));
    if (!number) throw new Error("WhatsApp message has no resolvable sender number");

    const variants = [number, `+${number}`];
    const owner = await Owner.findOne({
        $or: [
            { waNumber: { $in: variants } },
            { "whitelist.number": { $in: variants } }
        ]
    }).select("_id");

    if (!owner) throw new Error(`No Munim owner is configured for WhatsApp number ${number}`);
    return String(owner._id);
}

async function findOwnerDocument(msg) {
    const number = normalizeNumber(msg.author || (msg.fromMe && msg.to ? msg.to : msg.from));
    if (!number) return null;
    const variants = [number, `+${number}`];
    return Owner.findOne({
        $or: [
            { waNumber: { $in: variants } },
            { "whitelist.number": { $in: variants } }
        ]
    });
}

export async function createJob(msg, owner, dependencies = {}) {
    if (!shouldProcess(msg, owner)) return null;

    const kind = getMessageType(msg);
    if (!kind) return null;

    const waMessageId = getWaMessageId(msg);
    const chatId = msg.fromMe && msg.to ? msg.to : msg.from;
    const from = msg.author || chatId;
    const ownerId = dependencies.ownerId || await (dependencies.resolveOwnerId || findOwnerId)(msg);
    const requiresApproval = dependencies.staffRequiresApproval === true;

    if (kind === "TEXT") {
        return {
            kind,
            ownerId,
            waMessageId,
            chatId,
            from,
            requiresApproval,
            text: msg.body
        };
    }

    const checkDuplicate = dependencies.hasVoiceNote || hasVoiceNote;
    if (await checkDuplicate(waMessageId, ownerId)) return null;

    const saveVoice = dependencies.downloadVoice || downloadVoice;
    const audioPath = await saveVoice(msg, waMessageId);
    return {
        kind,
        ownerId,
        waMessageId,
        chatId,
        from,
        requiresApproval,
        audioPath
    };
}

export async function handleMessage(msg, owner, waClient, dependencies = {}) {
    const buildJob = dependencies.createJob || createJob;
    const enqueue = dependencies.enqueueByOwner || enqueueByOwner;
    const runJob = dependencies.processJob || processJob;
    const logError = dependencies.logError || console.error;

    let job;
    try {
        let ownerId = dependencies.ownerId;
        let allowedNumbers = owner;
        let staffRequiresApproval = false;
        if (dependencies.resolveOwner) {
            const ownerDocument = await (dependencies.findOwnerDocument || findOwnerDocument)(msg);
            if (!ownerDocument) return null;
            ownerId = ownerDocument._id;
            allowedNumbers = ownerDocument.whitelist.map((item) => item.number);
            const senderNumber = normalizeNumber(msg.author || (msg.fromMe && msg.to ? msg.to : msg.from));
            const staffEntry = ownerDocument.whitelist.find((item) => normalizeNumber(item.number) === senderNumber);
            staffRequiresApproval = staffEntry?.role === "staff" && staffEntry.requiresApproval === true;
        }
        if (!shouldProcess(msg, allowedNumbers)) return null;
        job = await buildJob(msg, allowedNumbers, { ...dependencies, ownerId, staffRequiresApproval });
    } catch (error) {
        logError("WhatsApp message could not be converted to a Job:", error);
        return null;
    }

    if (!job) return null;

    const persistQueue = dependencies.persistQueue ?? true;
    if (persistQueue && (await import("mongoose")).default.connection.readyState === 1) {
        return enqueuePersistedJob(job, waClient, { runJob, enqueue });
    }

    try {
        return await enqueue(job.ownerId || job.from || job.chatId, async () => {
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

export function registerMessageHandler(waClient, owner, dependencies = {}) {
    const onMessage = (msg) => {
        handleMessage(msg, owner, waClient, { ...dependencies, resolveOwner: true }).catch((error) => {
            (dependencies.logError || console.error)("WhatsApp message handler failed:", error);
        });
    };
    waClient.on("message", onMessage);
    waClient.on("message_create", (msg) => { if (msg.fromMe) onMessage(msg); });
    const resume = () => {
        resumePendingJobs(waClient, dependencies.processJob || processJob).catch((error) => {
            (dependencies.logError || console.error)("Persistent WhatsApp queue could not be resumed:", error);
        });
    };
    waClient.on("ready", resume);
    const retryTimer = setInterval(resume, 15000);
    retryTimer.unref?.();
}
