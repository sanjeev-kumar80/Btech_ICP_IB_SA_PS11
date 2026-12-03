async function processJob(job) {
    throw new Error(`No Job processor is configured for ${job.type} Jobs`);
}

module.exports = { processJob };
