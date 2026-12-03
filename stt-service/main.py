import importlib
import logging
import math
import os
import statistics
import tempfile
import time
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

app = FastAPI(title="Khata STT Service")
logger = logging.getLogger(__name__)
_model = None
_active_model_name = None
_model_lock = Lock()


class TranscriptionResponse(BaseModel):
    text: str
    confidence: float
    ms: float


@app.get("/health")
def health() -> dict:
    return {
        "status": "ready" if _model is not None else "not_loaded",
        "model": os.getenv("WHISPER_MODEL", "not_configured"),
        "active_model": _active_model_name,
    }


def _unavailable(message: str) -> HTTPException:
    return HTTPException(
        status_code=503,
        detail={"code": "STT_UNAVAILABLE", "message": message},
    )


def _get_model(model_override: str | None = None):
    global _model, _active_model_name

    with _model_lock:
        model_name = model_override or os.getenv("WHISPER_MODEL")
        if not model_name:
            raise _unavailable("WHISPER_MODEL is not configured")

        if _model is not None and model_name == _active_model_name:
            return _model

        try:
            whisper_model = importlib.import_module("faster_whisper").WhisperModel
            loaded_model = whisper_model(
                model_name,
                device=os.getenv("WHISPER_DEVICE", "cpu"),
                compute_type=os.getenv("WHISPER_COMPUTE_TYPE", "int8"),
            )
            _model = loaded_model
            _active_model_name = model_name
        except Exception as error:
            logger.exception("Unable to initialize faster-whisper model")
            raise _unavailable("faster-whisper model could not be initialized") from error

    return _model


@app.post("/transcribe", response_model=TranscriptionResponse)
def transcribe(
    file: UploadFile = File(...),
    model_name: str | None = Form(default=None, alias="model"),
    language: str | None = Form(default=None),
) -> TranscriptionResponse:
    audio = file.file.read()
    if len(audio) < 12 or audio[:4] != b"RIFF" or audio[8:12] != b"WAVE":
        raise HTTPException(
            status_code=400,
            detail={"code": "INVALID_AUDIO", "message": "Upload a valid WAV file"},
        )

    model = _get_model(model_name)
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_file:
            temp_file.write(audio)
            temp_path = Path(temp_file.name)

        started = time.perf_counter()
        language_hint = language or os.getenv("WHISPER_LANGUAGE", "hi")
        if language_hint == "auto":
            language_hint = None
        segments, _ = model.transcribe(str(temp_path), language=language_hint)
        segments = list(segments)
        elapsed_ms = (time.perf_counter() - started) * 1000

        text = " ".join(segment.text.strip() for segment in segments if segment.text.strip())
        log_probabilities = [
            float(segment.avg_logprob)
            for segment in segments
            if math.isfinite(float(segment.avg_logprob))
        ]
        if log_probabilities:
            try:
                confidence = math.exp(statistics.fmean(log_probabilities))
            except OverflowError:
                confidence = 1.0
        else:
            confidence = 0.0

        return TranscriptionResponse(
            text=text,
            confidence=min(1.0, max(0.0, confidence)),
            ms=round(elapsed_ms, 2),
        )
    except HTTPException:
        raise
    except Exception as error:
        logger.exception("faster-whisper transcription failed")
        raise _unavailable("Speech transcription failed") from error
    finally:
        if temp_path is not None:
            temp_path.unlink(missing_ok=True)
