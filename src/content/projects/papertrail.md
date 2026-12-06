---
title: PaperTrail
order: 2
kind: code
label: Code · Live app
blurb: "Research Q&A over 100 arXiv papers that cites every sentence or says it doesn't know. Hybrid search lifted recall from 68.6% to 87.1%."
tagline: "Citation-verified question answering over arXiv computer-science papers."
cover: ../../assets/projects/papertrail.png
coverAlt: "PaperTrail home page with recall, MRR and grounding scores above a question box"
live: https://papertrail-tau-three.vercel.app
liveNote: "The first request after a few idle minutes takes about 20 seconds while the backend wakes up."
github: https://github.com/AkshatforGithub/PaperTrail
source: https://github.com/AkshatforGithub/PaperTrail#readme
role: "Solo builder: retrieval, evaluation, API and UI"
stack: [Python, FastAPI, Postgres + pgvector, Postgres full-text search, bge-small embeddings, cross-encoder reranker, Groq, Modal, Vercel]
pipeline: [vector search, full-text search, rank fusion, rerank, cite or abstain]
highlight: cite or abstain
metrics:
  - value: "87.1%"
    label: top-5 recall (baseline 68.6%)
  - value: "0.812"
    label: MRR@10 (baseline 0.535)
  - value: "96.6%"
    label: cited sentences judged supported
  - value: "0%"
    label: uncited sentences
metricsNote: "Retrieval measured on a frozen, hand-reviewed 70-question eval set. Faithfulness judged on 30 test questions by a different model family, so treat it as a sanity check rather than a benchmark."
---

## The problem

Ask a model about research papers and it will answer confidently, whether or not the papers say so. PaperTrail is built so every claim can be checked: each sentence must cite a retrieved passage, or the system says "I can't find this in the indexed papers."

## What I built

A retrieval pipeline over 100 cs.CL arXiv papers (6,084 chunks), a FastAPI service, and a single-page web UI with clickable citations and a "how retrieved" panel that shows per-stage scores.

## How it works

- **Chunking** never crosses section boundaries. References are cut, and the abstract is stored as chunk 0.
- **Hybrid retrieval.** Dense vector search (`bge-small-en-v1.5`) and Postgres full-text search run side by side and are fused with reciprocal rank fusion.
- **Reranking.** A cross-encoder reorders the fused list, and the top 5 chunks go to the model numbered [1] to [5].
- **Strict citation prompt.** Every sentence needs a `[n]` citation, or the answer must be the exact abstention sentence.

## Measured, not guessed

| Retriever | Recall@5 | MRR@10 |
|---|---|---|
| Vector (baseline) | 68.6% | 0.535 |
| Keyword (full-text) | 68.6% | 0.438 |
| Hybrid (RRF) | 78.6% | 0.619 |
| Hybrid + rerank | **87.1%** | **0.812** |

- Reranking fixed 13 questions the baseline missed and broke none.
- Keyword search alone is no better than vector search, but it gets *different* questions right, which is why fusing them helps.
- Gold labels are (paper, verbatim evidence phrase) rather than chunk IDs, so chunking experiments reuse the same questions. A chunk-size test showed 1,200-character chunks looked best on the 20 dev questions and worst on test, which is why the dev set isn't used for tuning.
- Latency: about 11 ms per query for vector search, about 172 ms for hybrid + rerank.

## Deployment

Vercel proxies to the FastAPI app on Modal, and the database is Neon Postgres with pgvector.

## Known limits

The eval set is small (one question is 1.4 points), faithfulness is judged by a model and only spot-checked by hand, the reranker is a general-purpose MS MARCO model, and the corpus covers 100 cs.CL papers only.
