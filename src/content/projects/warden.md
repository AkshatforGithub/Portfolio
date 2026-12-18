---
title: Warden
order: 3
kind: code
label: Code · Live app
blurb: "A platform for running AI agents safely: every tool call is checked, every run has a budget, and side effects wait for a second person."
tagline: "A multi-tenant agent platform that treats model output as untrusted."
cover: ../../assets/projects/warden.png
coverAlt: "Warden run trace: model and tool steps with tokens and latency, paused on a send_email step that is waiting for someone else's approval"
live: https://agentsphere-three.vercel.app
liveNote: "Pick a demo account on the start page. Someone other than the person who started a run has to approve its side effects, so try it with two accounts."
github: https://github.com/AkshatforGithub/agentsphere
source: https://github.com/AkshatforGithub/agentsphere#readme
role: "Solo builder: run engine, console, public API and deployment"
stack: [Next.js, TypeScript, Postgres + pgvector, AI SDK, Groq, zod, Vitest, Neon, Vercel]
pipeline: [model plans, allowlist, schema check, step and cost budget, second-person approval, tool runs once]
highlight: second-person approval
metrics:
  - value: "2"
    label: people for every side effect (four-eyes)
  - value: "3"
    label: budgets on each run (steps, time, cost)
  - value: "1×"
    label: each tool action runs, even on retry
  - value: "10"
    label: test suites, from engine to billing
metricsNote: "These are guarantees enforced in code and covered by the test suites, not benchmark scores. The repo still uses the project's working name, agentsphere."
---

## The problem

Letting a model call tools is easy. Letting a company do it safely is not: a model can ask for a tool it shouldn't have, pass arguments that don't fit, loop forever, burn the budget, read another customer's documents or send the same email twice. Warden is where organizations build agents, and it assumes every one of those will happen.

## What I built

Organizations build agents, version their prompts, register tools, upload knowledge and chain agents into workflows. Each organization is a tenant with its own plan, limits and roles: owner, builder, operator and auditor, plus a platform admin who runs operations.

- **Prompt changes are reviewed.** A builder submits a new prompt version, and someone else approves and publishes it. Each release records the prompt and tool schema versions.
- **Runs stream a live trace.** Every model step shows provider, tokens and latency, and every tool call shows its validated input and result.
- **Side effects pause the run.** When an agent wants a tool like `send_email`, the run waits in an approvals queue. The person who started it can't approve it.
- **Workflows** combine agent, approval and tool steps, so a run can wait for a lead's sign-off before it opens a ticket.

## How it works

- **The model only proposes.** It must answer with a JSON action, `tool` or `final`, parsed with zod. Malformed output gets one repair attempt, then the run fails safely.
- **Allowlist first, schema second.** A tool outside the agent's allowlist is blocked and logged, whatever the prompt says. Arguments are validated against the tool's published schema.
- **Budgets checked before every model call:** cancellation, deadline, step budget, cost cap, monthly tokens, daily runs and tenant suspension. Usage is written in the same transaction as the step.
- **Knowledge stays inside its tenant.** Uploads are chunked, embedded and deduplicated by hash. Vector search filters by tenant and by the agent's allowed sources before ranking. Passages that look like prompt injection are flagged and withheld.

## Built to fail safely

- **No double sends.** Tool actions use a `run:{id}:step:{n}` key with a unique constraint, so a retried step never fires twice. Approval rows are locked, so a second decision is refused.
- **No cross-tenant references.** Child tables use composite `(tenant_id, id)` foreign keys, and a cross-tenant lookup returns 404 and records a security event.
- **Secrets never leave the handler.** They are encrypted with AES-256-GCM and bound to tenant and name, and known secret values are redacted from tool results and answers.
- **Loops and outages.** The same call three times trips a loop guard. A failed provider is retried, then the run falls back to the next provider. A lease lock stops two workers from advancing the same run.
- **A kill switch.** Ops can simulate a provider outage, see alerts with runbooks, and suspend a tenant, which stops its runs at the next step.

## Measured, not guessed

Each guarantee has a test against a real database:

| Suite | Covers |
|---|---|
| Engine | allowlist block, schema rejection, malformed output, loop guard, step and cost caps, quota, approval pause and resume, idempotent actions, redaction |
| Knowledge | validation, chunking, dedupe, re-index, injection flagging, cross-tenant search returns nothing |
| Workflows | agent → approval → tool runs once; a rejection fails the workflow |
| Agents | four-eyes prompt review, publish and archive, limits capped by plan |
| Gateway | retry, timeout, fallback on outage, streaming |

Other suites cover tools, API keys, billing, operations, and a check that every route is in the OpenAPI document.

## Deployment

A single Next.js app on Vercel serves the console and a public API with scoped keys. Postgres with pgvector runs on Neon. Agents use Groq when a key is set and fall back to a built-in mock planner otherwise, so the demo always works.

## Known limits

Billing is simulated with monthly invoices and no real payments. Knowledge uploads are text formats up to 200 KB.
