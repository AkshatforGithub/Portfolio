---
title: Catalyst
order: 4
kind: n8n
label: n8n workflows
blurb: "A LinkedIn content pipeline that learns from strong posts, writes only from your source material, fact-checks itself, and waits for your approval."
tagline: "A human-approved LinkedIn content pipeline, built as two n8n workflows."
cover: ../../assets/projects/catalyst.png
coverAlt: "The main Catalyst content pipeline on the n8n canvas, from triggers through analysis, strategy, generation, review and publishing"
coverFit: contain
github: https://github.com/AkshatforGithub/Catalyst
templates:
  - label: n8n template · pipeline
    url: https://n8n.io/workflows/19735-generate-fact-checked-linkedin-posts-with-groq-gemini-pinecone-and-slack/
  - label: n8n template · ingestion
    url: https://n8n.io/workflows/19554-ingest-linkedin-posts-from-google-drive-into-pinecone-with-gemini-and-supabase/
badge:
  label: n8n Library Accepted
  url: https://n8n.io/workflows/19735-generate-fact-checked-linkedin-posts-with-groq-gemini-pinecone-and-slack/
source: https://github.com/AkshatforGithub/Catalyst#readme
role: "Solo builder: system design, agents and workflows"
stack: [n8n, Groq (gpt-oss-120b / 20b), Google Gemini, Pinecone, Supabase, Tesseract OCR, Google Drive, Slack, Gmail, LinkedIn]
pipeline: [source, extract facts, plan strategy, write, quality check, Slack approval, LinkedIn]
highlight: Slack approval
metrics:
  - value: "2"
    label: workflows sharing one Pinecone index
  - value: "4"
    label: source formats (screenshot, PDF, URL, text)
  - value: "5"
    label: narrow AI agents, not one big prompt
  - value: "0"
    label: posts published without approval
---

## The problem

Handing "write my LinkedIn post" to one LLM prompt causes four problems: invented specifics, privacy leaks, generic output and loss of control. Each AI node in Catalyst answers one of them, which is why it uses several narrow agents instead of one large prompt.

| Problem | How the system handles it |
|---|---|
| Invented specifics | Posts may only use facts extracted from the source, checked by an independent QA agent |
| Privacy leaks | The analyser flags client names, unreleased information and credentials before anything is written |
| Generic output | A vector store of reference patterns (hooks, structures, tones, CTAs) guides how a post is written |
| Loss of control | Nothing publishes without explicit human approval in Slack |

## What I built

Two workflows that share one Pinecone index and nothing else.

**Workflow 1: learning from reference posts.** It watches a Google Drive folder for strong LinkedIn posts (screenshots or PDFs), runs OCR and an LLM clean-up pass, and has an agent extract only the *patterns*: hook type, structure, tone, formatting, CTA and anti-patterns. The prompt forbids copying the post's own facts. Patterns are embedded and stored, and a Supabase row is written last, so a failed run is never recorded as done.

**Workflow 2: the content pipeline.** It runs on a daily schedule (picking a topic from a Supabase inventory) or when a file lands in a watched folder:

1. **Extraction.** Screenshots, PDFs, URLs and pasted text converge into one text field.
2. **Resource analysis.** Only explicitly stated facts, angles and privacy flags are extracted.
3. **Content strategy.** The angle, format, hook, structure, CTA and length are chosen using the reference patterns from Pinecone.
4. **Generation and QA.** The Post Generator writes the draft, and a Quality Checker verifies facts, strategy, readability and privacy. It never rewrites.
5. **Human review.** Slack shows Approve, Reject or Regenerate with a feedback field. If no one responds, an email reminder goes out with one-click links.
6. **Publish and log.** The post goes to LinkedIn, and its strategy fields are written to Supabase.

## Design principles

- **Patterns, not facts, from RAG.** Retrieval shapes structure and tone, and it never injects claims.
- **AI where judgement is needed, rules everywhere else.** Routing, logging and publishing are deterministic Switch nodes.
- **Resilient.** The two critical agents have Gemini fallback models, and reviewers get reminders.
- **Auditable.** Every stage leaves a record in Supabase.

## Measuring it

No production numbers are claimed yet. The pipeline logs everything needed to measure itself: approval, rejection and regeneration rates, unsupported-claim and privacy flags per draft, which hooks and structures get approved, and the time from source material to an approved draft.
