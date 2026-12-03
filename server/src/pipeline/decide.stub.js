export const decide = ({ sttConf, llm, parserAmountPaise, settings = {} }) => {
  const llmConfidence = Number.isFinite(llm?.confidence) ? llm.confidence : 0;
  const llmAmountPaise = Number.isFinite(llm?.amountRupees)
    ? Math.round(llm.amountRupees * 100)
    : null;
  const amountMismatch = parserAmountPaise != null
    && llmAmountPaise != null
    && parserAmountPaise !== llmAmountPaise;
  const checks = amountMismatch ? 0.6 : 1;
  const confidence = 0.35 * sttConf + 0.35 * llmConfidence + 0.3 * checks;
  const amountPaise = parserAmountPaise ?? llmAmountPaise;
  const needsConfirm = confidence < (settings.confThreshold ?? 0.75)
    || (amountPaise != null && amountPaise >= (settings.bigAmountPaise ?? 500000))
    || llm?.intent === "UNDO_LAST"
    || llm?.intent === "UNKNOWN"
    || !llm?.name
    || amountPaise == null;

  return { confidence, checks, needsConfirm };
};
