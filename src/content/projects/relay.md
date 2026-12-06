---
title: Relay
order: 3
kind: n8n
label: n8n workflow
blurb: "A Telegram support agent. A second model checks every drafted answer, and anything it can't solve becomes a tracked Slack ticket."
tagline: "A self-healing, multi-agent support system on Telegram, built in n8n."
cover: ../../assets/projects/relay.png
coverAlt: "The full Relay workflow on the n8n canvas, with the ticket-resolution workflow at the bottom left"
coverFit: contain
github: https://github.com/AkshatforGithub/Relay-support-bot
templates:
  - label: n8n template
    url: https://n8n.io/workflows/19501-route-telegram-support-with-groq-pinecone-supabase-and-slack/
badge:
  label: n8n Library Accepted
  url: https://n8n.io/workflows/19501-route-telegram-support-with-groq-pinecone-supabase-and-slack/
source: https://github.com/AkshatforGithub/Relay-support-bot/blob/main/docs/case-study.md
role: "Solo builder: architecture, prompt engineering and implementation"
stack: [n8n, Groq (gpt-oss-120b), Gemini embeddings, Pinecone, Supabase, Telegram, Slack]
pipeline: [dedupe, rate limit, memory, Brain agent, Critic, reply or Slack ticket]
highlight: Critic
metrics:
  - value: "~1 in 6"
    label: drafts caught by the Critic
  - value: "0%"
    label: silent no-reply failures
  - value: "96%"
    label: out-of-scope questions refused
  - value: "4.8s"
    label: median reply time
metricsNote: "Figures come from a simulated load-test bench, not live production traffic."
---

## The problem

Most support bots are a single LLM call wrapped around a knowledge base. That looks fine in a demo and falls apart in real use: the model answers questions it has no grounding for, one bad answer has no safety net, and there's no path to a human once a conversation needs one.

## What I built

Relay answers from a real knowledge base, looks up live order data, and knows when to stop and hand off to a human, with a tracked ticket a teammate can resolve from Slack.

- **Brain + Critic.** The Brain agent gets exactly four tools (knowledge-base search, order lookup, open-ticket check and structured output) and is forbidden from answering outside what they return. A separate Critic re-checks each draft against the same evidence. It sees the evidence and the claim, never the Brain's confidence, so it can't rubber-stamp the answer.
- **Closing prompt loopholes.** An exact refusal sentence for out-of-scope questions, a check for an existing ticket before announcing an escalation, email verification before any order lookup, and a hard list of callable tools so the model can't invent one.

## Built to fail safely

- Telegram can redeliver the same update, so every message is checked against a `processed_updates` table and marked *before* processing starts. A crash mid-run can't cause a duplicate reply.
- Per-user rate limiting stops one user from burning API budget or flooding Slack.
- Every branch that can fail falls back to an apology message, so a backend error never leaves the customer staring at silence.
- Supabase reads and writes retry twice with a one-second backoff.

## Hand-off to a human

When a conversation needs a person, Relay checks for an open ticket, creates one if needed and posts it to Slack. A teammate closes it with a `/resolve-ticket` slash command, which runs its own small workflow and confirms in Slack. No admin panel needed.

## Results (test bench)

The Critic approved 83% of drafts on the first pass and caught 17%. 61% of conversations were resolved without escalation, and escalations produced zero duplicate tickets.

## What's next

Summarised long-context memory instead of a fixed 10-message window, a third opinion on genuinely ambiguous cases, and reranking on retrieval, since most of the Critic's rejections came from weak vector matches.
