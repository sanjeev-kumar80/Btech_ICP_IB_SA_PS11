export const analyze = async (job) => ({
  transcript: "",
  sttConf: 0,
  llm: { intent: "UNKNOWN", name: null, amountRupees: null, note: null, phone: null, confidence: 0 },
  parserAmountPaise: null,
  latencyMs: { stt: 0, llm: 0 }
});
