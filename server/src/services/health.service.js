import mongoose from "mongoose";
import { getStatus } from "../bot/wa.client.js";
import { env } from "../config/env.js";

async function probeJson(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}

export async function checkDependencies({ ollamaModel = env.OLLAMA_MODEL } = {}) {
  const [ollama, stt] = await Promise.all([
    probeJson(`${env.OLLAMA_URL.replace(/\/$/, "")}/api/tags`),
    probeJson(env.STT_URL.replace(/\/transcribe\/?$/, "/health")),
  ]);
  const modelPresent = Array.isArray(ollama?.models) && ollama.models.some((item) => item.name === ollamaModel || item.name?.startsWith(`${ollamaModel}:`));
  const wa = getStatus();
  return {
    status: mongoose.connection.readyState === 1 ? "ready" : "down",
    database: mongoose.connection.readyState === 1 ? "ready" : "down",
    whatsapp: wa.state === "CONNECTED" ? "ready" : wa.state.toLowerCase(),
    ollama: !ollama ? "down" : modelPresent ? "ready" : "model_missing",
    ollamaModel,
    ollamaModels: (ollama?.models || []).map((item) => item.name).filter(Boolean),
    stt: stt?.status === "ready" ? "ready" : stt ? "model_missing" : "down",
    sttModel: env.STT_MODEL,
    sttActiveModel: stt?.active_model || null,
    queueDepth: 0,
  };
}
