# AM Voice — v0.1 development charter

Status: prototype; not approved for production. Owner: All Medicine.

Goal: develop an independent natural-speech system for long-form clinical research narration, with local inference and no per-character speech API charges. Start from permissively licensed open weights before considering original model training. The initial model is Kokoro-82M (Apache-2.0 weights; verify exact model and voice provenance before release). Do not imitate ChatGPT's proprietary voice, clone a person without documented consent, or train on third-party recordings without appropriate rights.

## GPT engineering agent roles
- Development lead: choose a bounded milestone; maintain requirements, architecture, acceptance criteria and change log.
- Software engineer: implement local inference adapters, deterministic input/output, validation, reproducible builds, tests and failure recovery.
- AI research engineer: assess open models, pronunciation, prosody, acoustic quality, runtime, dataset/model licenses and eventually a consented original voice dataset.
- QA/release reviewer: inspect diffs, run tests, check clinical meaning and record actual versus pending results. Do not claim listening tests or model execution without evidence.

## Roadmap
1. Offline Kokoro inference adapter, WAV/MP3 output and provenance report; no paid services.
2. Biomedical pronunciation lexicon and long-form segmentation; test drug names, numbers, negation, units, acronyms and pauses without altering meaning.
3. Blind comparison against eSpeak and lawfully available ElevenLabs samples; evaluate intelligibility, naturalness, stability, real-time factor, RAM and duration.
4. Develop an original consented/licensed AM voice corpus and investigate fine-tuning or a trainable architecture; separate train/validation/held-out sets and document rights.
5. Integrate as an optional backup provider only after owner approval, regression and listening acceptance. Keep existing eSpeak fallback until validated.

## Release gates
No patient data, no unauthorized voice cloning, no unapproved external API calls or compute purchases, no production workflow edits from this branch. Record source/audio/model SHA-256 where available. Use synthetic educational test text only. Check exact voice, model weights, dependencies, data and distribution licensing. Require human listening and clinical fidelity review, especially numerical values, safety-critical terms and negation. A low word-error rate alone is not a clinical safety guarantee.

Development agent must work only in am-voice-development or an explicitly approved child branch; commit scoped changes, maintain tests and report blockers. No merge to main without owner approval. No assertion that the neural model has run until actual synthesis succeeds. No auto-deployment.
