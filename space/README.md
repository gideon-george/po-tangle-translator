---
title: Po Tangle Translator
emoji: 🌿
colorFrom: green
colorTo: blue
sdk: gradio
sdk_version: 5.49.1
python_version: 3.10
app_file: app.py
pinned: false
license: cc-by-nc-4.0
short_description: English ↔ Po Tangle community research translator
---

# Po Tangle Translator

Research preview by Gideon George. English ↔ Po Tangle(Tangale Language), specifically Tangale West; this system does not claim to support Po Mamu (Tangale East).

The web app calls this public Space directly. Submitted text is processed on Hugging Face. Translation requests are not intentionally persisted by this app; hosting services may retain technical logs. Do not submit sensitive personal information.

Both released NLLB models are pinned to immutable revisions in app.py. Inference uses full float32 weights, four beams, deterministic generation, a 128-token input limit and up to 128 new output tokens. `hau_Latn` is a technical proxy tag, not a statement that Po Tangle is Hausa.

The default translation endpoint runs on CPU and does not request GPU time. An optional GPU endpoint is subject to daily quotas. Both use the same float32 model weights and decoding configuration. Free hosting can queue or sleep. No paid upgrade is enabled by this repository.

API `/translate` returns a signed receipt. API `/public_key` returns the current public verification key. Keys reset when the Space restarts; old receipts may then require a fresh translation. Optional research reviews are collected separately by the Vercel app in private storage.

Models: [English to Po Tangle](https://huggingface.co/gideongeorge/english-to-tangale-translations), [Po Tangle to English](https://huggingface.co/gideongeorge/tangale-to-english-translations). Model and base-model licence restrictions apply, including non-commercial use.
