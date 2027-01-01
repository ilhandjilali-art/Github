#!/usr/bin/env python3
"""Transcrit le son d'une video, sur la machine. python3 transcrire.py VIDEO [langue=fr] [modele=large-v3-turbo]
Necessite : pip install --break-system-packages faster-whisper
Le modele se telecharge une fois depuis huggingface.co et us.aws.cdn.hf.co (a autoriser dans l'environnement)."""
import os, subprocess, sys
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")  # un seul serveur de telechargement a autoriser
import numpy as np
from faster_whisper import WhisperModel

video, langue, modele = (sys.argv[1:] + ["fr", "large-v3-turbo"][len(sys.argv) - 2:])[:3]
# decodage par ffmpeg : certaines versions de PyAV sont incompatibles avec faster-whisper
r = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True)
if not r.stdout:
    sys.exit("Pas de piste audio lisible. " + r.stderr.decode()[-300:])
segments, _ = WhisperModel(modele, device="cpu", compute_type="int8").transcribe(np.frombuffer(r.stdout, np.float32), language=langue, vad_filter=True)
for s in segments:
    print(f"[{int(s.start // 60):02d}:{s.start % 60:04.1f}] {s.text.strip()}")
