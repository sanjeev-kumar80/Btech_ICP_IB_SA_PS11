import mongoose from "mongoose";
import IncomingJob from "../models/IncomingJob.js";
import { processJob } from "../orchestrator.js";

const ownerQueues = new Map();
const activeJobs = new Set();

export function enqueueByOwner(owner, task) {
    if (typeof task !== "function") {
        throw new TypeError("A queue task function is required");
    }

    const ownerKey = String(owner || "").trim();
    if (!ownerKey) {
        throw new TypeError("An owner key is required to queue a job");
    }

    const previous = ownerQueues.get(ownerKey) || Promise.resolve();
    const current = previous.catch(() => {}).then(task);
    ownerQueues.set(ownerKey, current);

    return current.finally(() => {
        if (ownerQueues.get(ownerKey) === current) {
            ownerQueues.delete(ownerKey);
        }
    });
}

async function processPersisted(record, waClient, runJob = processJob) {
    const id = String(record._id);
    if (activeJobs.has(id)) return null;
    activeJobs.add(id);
    try {
        await IncomingJob.updateOne({ _id: record._id }, { $set: { status: "PROCESSING" }, $inc: { attempts: 1 } });
        let result = record.processingComplete
            ? { status: record.resultStatus, replyText: record.replyText }
            : null;
        let thrownError;
        if (!record.processingComplete) {
            try {
                result = await runJob(record.payload);
            } catch (error) {
                thrownError = error;
                result = { status: "FAILED", replyText: "AI band hai, thodi der baad try karein" };
            }
        }
        const replyText = typeof result?.replyText === "string" ? result.replyText : "Samajh nahi aaya, dobara bolein";
        const shouldRetryProcessing = result?.status === "FAILED" || Boolean(thrownError);
        await IncomingJob.updateOne({ _id: record._id }, { $set: {
            processingComplete: !shouldRetryProcessing,
            resultStatus: result?.status || "FAILED",
            replyText,
        } });
        try {
            await waClient.sendMessage(record.payload.chatId, replyText);
        } catch (error) {
            await IncomingJob.updateOne({ _id: record._id }, { $set: {
                status: "RETRY", nextAttemptAt: new Date(Date.now() + 15000),
                lastError: error.message, replyText,
            } });
            return null;
        }
        if (shouldRetryProcessing) {
            await IncomingJob.updateOne({ _id: record._id }, { $set: {
                status: "RETRY", failureNotified: true,
                nextAttemptAt: new Date(Date.now() + 30000), lastError: thrownError?.message || result?.replyText,
                replyText,
            } });
        } else {
            await IncomingJob.updateOne({ _id: record._id }, { $set: {
                status: "COMPLETED", replyText, lastError: null,
            } });
        }
        return replyText;
    } finally {
        activeJobs.delete(id);
    }
}

export async function enqueuePersistedJob(job, waClient, { runJob = processJob, enqueue = enqueueByOwner } = {}) {
    if (!mongoose.isValidObjectId(job.ownerId)) throw new TypeError("A valid ownerId is required for the durable queue");
    const record = await IncomingJob.findOneAndUpdate(
        { ownerId: job.ownerId, waMessageId: job.waMessageId },
        { $setOnInsert: { ownerId: job.ownerId, waMessageId: job.waMessageId, payload: job, status: "QUEUED", nextAttemptAt: new Date() } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    if (record.status === "COMPLETED" || record.status === "PROCESSING" || activeJobs.has(String(record._id))) return record.replyText || null;
    return enqueue(job.ownerId, () => processPersisted(record, waClient, runJob));
}

export async function resumePendingJobs(waClient, runJob = processJob) {
    if (mongoose.connection.readyState !== 1) return 0;
    const records = await IncomingJob.find({
        status: { $in: ["QUEUED", "RETRY", "PROCESSING"] },
        nextAttemptAt: { $lte: new Date() },
    }).sort({ createdAt: 1 }).limit(100);
    for (const record of records) {
        if (activeJobs.has(String(record._id))) continue;
        enqueueByOwner(record.ownerId, () => processPersisted(record, waClient, runJob)).catch((error) => {
            console.error("Persistent WhatsApp job could not be resumed:", error.message);
        });
    }
    return records.length;
}
