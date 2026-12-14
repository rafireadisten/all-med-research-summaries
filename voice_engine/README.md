# AM Voice v0.1

Independent local neural TTS research prototype. Not a trained proprietary AM model, not a clone of ChatGPT, not connected to the public website.

Candidate: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache-2.0 weights; its model card describes the training provenance. Confirm the exact checkpoint, selected voice, dependencies and redistribution rights before release. [Piper](https://github.com/OHF-Voice/piper1-gpl) is a secondary candidate (GPL engine; voice-specific terms).

## Local evaluation (Linux CPU)
Install ffmpeg and espeak-ng using your OS package manager. Use an isolated Python environment. Install kokoro and its dependencies after checking the package and model licenses. The adapter forces Hugging Face offline mode, so provision the model and the chosen voice in the local cache beforehand with explicit authorization. Pin and checksum the actual dependencies and weights before repeatable benchmarking. No API key is needed.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install 'kokoro>=0.9.2' numpy soundfile
python voice_engine/engine.py voice_engine/evaluation.txt /tmp/am-voice-v01.mp3
```

The command produces an MP3 and JSON integrity/runtime report. It requires a provisioned local checkpoint; absent weights should fail rather than call a paid endpoint. No model installation or inference has been executed in the repository by this initial development step. Human listening and pronunciation testing are mandatory. Compare eSpeak and neural output against the same source. Record word errors, critical number/unit/negation errors, naturalness 1–5 by blinded listeners, continuity, runtime, RAM and file size. Proposed acceptance: zero critical clinical errors in held-out listening review; all inputs rendered without omission; repeatable offline generation and a material improvement in naturalness over eSpeak. Do not treat the thresholds as validated.

See AGENTS.md for scope and release gates. No production integration or paid compute.
