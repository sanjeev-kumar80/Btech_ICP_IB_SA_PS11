const ownerQueues = new Map();

function enqueueByOwner(owner, task) {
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

module.exports = { enqueueByOwner };