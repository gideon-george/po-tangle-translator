# Po Tangle Translator

English ↔ Po Tangle(Tangale Language), specifically Tangale West. A community-facing research translator by Gideon George, MSc researcher at the Africa Center of Excellence on Technology enhanced learning (ACETEL).

## Architecture

- Vite web interface hosted on Vercel.
- Public Hugging Face Gradio ZeroGPU Space runs the two released models, pinned to immutable revisions.
- Translation requests travel directly from the visitor to Hugging Face.
- Optional adult, consented research reviews are verified using signed translation receipts and stored in **private** Vercel Blob storage.
- Withdrawal receipts allow a review to be marked for exclusion from future analysis and training. Audit copies may remain.

## Develop

Use Node 22 or later. Install dependencies with `pnpm install` or `npm install`, then `npm run dev`. Run `npm test` and `npm run build` before deploying.

## Model service

Upload the files inside `space/` to the root of `gideongeorge/po-tangle-translator` on Hugging Face. Select free ZeroGPU hardware. The default web endpoint runs the full float32 models on the Space's CPU, so it does not request GPU time. An optional GPU endpoint in the Space has daily quotas. All requests can queue, and the host can sleep. No paid hosting is configured by this code. Signed results record `serving_device` for research provenance.

Models:

| Direction | Repository | Revision |
|---|---|---|
| English → Po Tangle | gideongeorge/english-to-tangale-translations | e8f25f76058dbd11cf236f512312584f684a5dfd |
| Po Tangle → English | gideongeorge/tangale-to-english-translations | cecaa5aa45bc553696d5f1d1e7c9c2d0bcd85660 |

The `hau_Latn` tag is a technical proxy, not a claim that Po Tangle is Hausa. Generation uses four beams, no sampling, 128 input tokens maximum, and up to 128 generated tokens.

## Vercel

Import this repository with the Vite preset, root directory `.`, build `npm run build`, output `dist`. Connect a **private** Blob store to this project in production and preview. The Blob SDK uses the connected store's server-only credentials. Never expose Blob tokens in the browser or commit them.

Without private storage, feedback returns a clear unavailable response; translation continues to work. No reviews are written publicly. Receipts expire after 24 hours and may become invalid after the Space restarts; a fresh translation then creates a new receipt.

## Research use

This is a research preview. Models may change meaning, omit words or produce unintended Hausa. Religious material dominates the training corpus. Important translations require a fluent speaker's review. This interface does not establish translation accuracy, user satisfaction, or human evaluation results by itself.

Feedback is not automatically added to benchmark data. Future training permission is separate, optional and unchecked. Exclude all records with `is_test: true` and all records with matching `withdrawals/<review-id>.json` markers when analysing or preparing training material. Messages beginning `[DEPLOYMENT TEST]` identify synthetic deployment checks, not participant observations. The planned retention review is 31 December 2027, subject to institutional requirements.

Do not commit raw corpora, held-out examples, feedback exports or model weights. Model and base-model licences apply, including CC BY-NC 4.0 non-commercial restrictions. This repository does not grant additional rights to model weights or source texts.

## Private researcher workspace

Open `/research` to read full reviews. Set the server-only `RESEARCHER_KEY_HASH` environment variable to the SHA-256 hex digest of a cryptographically random researcher key of at least 32 characters. Keep the key private; it is not committed or stored by the browser. Without configuration, the API denies access. The API verifies every request before reading storage.

Load the full collection before exporting. Paper CSV and summary exports exclude tests, withdrawals and missing consent. A separate CSV includes only records with explicit future-training consent. Full audit JSON retains exclusion labels and must not be used directly as a paper or training dataset. Credential hashes are never returned. Refresh before exporting to check for new withdrawals. Check and anonymise all quoted examples; review observations are not verified unique participants.
