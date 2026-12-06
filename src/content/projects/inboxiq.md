---
title: InboxIQ
order: 1
kind: code
label: Code · Live app
blurb: "An email triage agent that sorts your inbox, drafts only the replies you pick, and never sends without your approval."
tagline: "An approval-gated email triage agent, served as a multi-user web app."
cover: ../../assets/projects/inboxiq.png
coverAlt: "InboxIQ sign-in page beside a sample email with a drafted reply and Approve and Reject buttons"
live: https://inboxiq-gamma.vercel.app
liveNote: "The API runs on Render's free tier, so the first request after a quiet spell can take up to a minute."
github: https://github.com/AkshatforGithub/InboxIQ
source: https://github.com/AkshatforGithub/InboxIQ#readme
role: "Solo builder: agent, API, dashboard and deployment"
stack: [LangGraph, Langfuse, FastAPI, React, TypeScript, Postgres (Neon), Groq, Gmail API]
pipeline: [Gmail sync, bulk-mail filter, classify, draft on request, human approves, Gmail draft]
highlight: human approves
metrics:
  - value: "9"
    label: graph nodes, 5 categories
  - value: "0"
    label: LLM calls for bulk mail
  - value: "~$0.0003"
    label: estimated cost per drafted email
  - value: "0"
    label: sends without opt-in
---

## The problem

Routine email eats the day, but a bot that replies on its own is risky. InboxIQ sits in between: it reads and sorts everything, and it writes a reply only when you ask for one.

## What I built

People sign in with Google, and the Inbox view shows their mail from the last 7 days, read and unread, up to 50 emails. Each email gets a category label (support, invoice, lead, spam or other) but no draft. You tick the emails you want answered, and InboxIQ writes drafts to approve, edit, revise or reject. An approved reply becomes a Gmail draft.

You can also **monitor a conversation**. New mail in that thread is then drafted automatically, or sent automatically if you choose that for the thread.

## How it works

- **A LangGraph state machine.** One typed state flows through 9 nodes: a classifier, four drafters, approval, save-draft and an opt-in send node.
- **Routing in code, not in the model.** A plain Python function picks the branch from the classifier's category, and each branch has its own small prompt with its own guardrails (no refund promises, no prices, no payment confirmations).
- **Two stages to save calls.** Syncing only classifies, and bulk mail (newsletters, no-reply senders, detected from headers) gets no LLM call at all. The full graph runs only when you ask for a draft.
- **Pause and resume.** `interrupt()` stops the graph while a human decides, and a Postgres checkpointer holds its state.

## Built to fail safely

- Each email row is claimed before the graph runs, so the background worker and "Check now" never process the same email twice.
- Auto-send is opt-in per conversation, never by category. `send_reply` claims the row atomically before calling Gmail, because a double send is worse than a duplicate draft.
- Refresh tokens are encrypted at rest, sessions are signed httpOnly cookies, and every query is scoped to the signed-in user.
- Every email is traced in Langfuse, and every human decision is logged as a score.

## Deployment

The React dashboard is on Vercel and proxies `/api` and `/auth` to a FastAPI service on Render, backed by Neon Postgres. A GitHub Actions schedule wakes the free instance every 10 minutes and polls every inbox.

## Known limits

New mail arrives by polling, not push. A crash between creating a Gmail draft and checkpointing could leave a duplicate draft. Routing was checked on 10 hand-labelled emails, not a held-out eval set, because this project is about the production side: state, approval and observability.
