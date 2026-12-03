import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import ffmpeg from "fluent-ffmpeg";
import { env } from "../config/env.js";

const MAX_DURATION_SECONDS = env.MAX_AUDIO_SECONDS;

function pipelineError(message, code, cause) {
  const error = new Error(message, cause ? { cause } : undefined);
  error.code = code;
  return error;
}

function probeDuration(inputPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (error, metadata) => {
      if (error) {
        reject(pipelineError("Unable to read audio metadata", "AUDIO_CONVERSION_FAILED", error));
        return;
      }

      const duration = Number(metadata.format && metadata.format.duration);
      if (!Number.isFinite(duration) || duration <= 0) {
        reject(pipelineError("Audio duration is missing or invalid", "AUDIO_INVALID"));
        return;
      }
      if (duration > MAX_DURATION_SECONDS) {
        reject(pipelineError("Audio must be 60 seconds or shorter", "AUDIO_TOO_LONG"));
        return;
      }

      resolve(duration);
    });
  });
}

function isEntirelySilent(stderrLines, duration) {
  const events = [];
  const expression = /silence_(start|end):\s*(-?\d+(?:\.\d+)?)/g;

  for (const line of stderrLines) {
    for (const match of line.matchAll(expression)) {
      events.push({ type: match[1], time: Number(match[2]) });
    }
  }

  let silenceStart = null;
  let silentDuration = 0;
  for (const event of events) {
    if (event.type === "start") {
      silenceStart = event.time;
    } else if (silenceStart !== null) {
      silentDuration += Math.max(0, event.time - silenceStart);
      silenceStart = null;
    }
  }
  if (silenceStart !== null) {
    silentDuration += Math.max(0, duration - silenceStart);
  }

  return silentDuration / duration >= 0.99;
}

export async function convertToWav(inputPath) {
  if (typeof inputPath !== "string" || inputPath.trim() === "") {
    throw pipelineError("An audio file path is required", "AUDIO_INVALID");
  }

  await fs.access(inputPath).catch((error) => {
    throw pipelineError("Audio file is unavailable", "AUDIO_INVALID", error);
  });
  const duration = await probeDuration(inputPath);
  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "khata-stt-"));
  const wavPath = path.join(tempDirectory, "audio.wav");

  try {
    const stderrLines = await new Promise((resolve, reject) => {
      const lines = [];
      ffmpeg(inputPath)
        .noVideo()
        .audioChannels(1)
        .audioFrequency(16000)
        .audioFilters("silencedetect=noise=-50dB:d=0.25")
        .format("wav")
        .on("stderr", (line) => lines.push(line))
        .on("error", (error) => {
          reject(pipelineError("Unable to convert audio to WAV", "AUDIO_CONVERSION_FAILED", error));
        })
        .on("end", () => resolve(lines))
        .save(wavPath);
    });

    if (isEntirelySilent(stderrLines, duration)) {
      throw pipelineError("Audio contains only silence", "AUDIO_SILENT");
    }

    return {
      wavPath,
      duration,
      cleanup: () => fs.rm(tempDirectory, { recursive: true, force: true })
    };
  } catch (error) {
    await fs.rm(tempDirectory, { recursive: true, force: true });
    throw error;
  }
}
