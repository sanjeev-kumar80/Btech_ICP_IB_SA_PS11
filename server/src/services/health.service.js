import mongoose from "mongoose";
import { getStatus } from "../bot/wa.client.js";
import { env } from "../config/env.js";

async function probeJson(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}

export async function checkDependencies() {
  const [ollama, stt] = await Promise.all([
    probeJson(`${env.OLLAMA_URL.replace(/\/$/, "")}/api/tags`),
    probeJson(env.STT_URL.replace(/\/transcribe\/?$/, "/health")),
  ]);
  const modelPresent = Array.isArray(ollama?.models) && ollama.models.some((item) => item.name === env.OLLAMA_MODEL || item.name?.startsWith(`${env.OLLAMA_MODEL}:`));
  const wa = getStatus();
  return {
    status: mongoose.connection.readyState === 1 ? "ready" : "down",
    database: mongoose.connection.readyState === 1 ? "ready" : "down",
    whatsapp: wa.state === "CONNECTED" ? "ready" : wa.state.toLowerCase(),
    ollama: !ollama ? "down" : modelPresent ? "ready" : "model_missing",
    ollamaModel: env.OLLAMA_MODEL,
    stt: stt?.status === "ready" ? "ready" : stt ? "model_missing" : "down",
    sttModel: env.STT_MODEL,
    queueDepth: 0,
  };
}
