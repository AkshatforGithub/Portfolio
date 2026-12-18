---
title: Foreman
order: 2
kind: code
label: Code · Live app
blurb: "Project management where each company sees only its own data. The assistant cites its sources and changes nothing until a person confirms."
tagline: "A multi-tenant project platform with an assistant that cites, proposes and waits for a yes."
cover: ../../assets/projects/foreman.png
coverAlt: "Foreman project board with a health score, a completed triage agent run and the assistant panel answering with cited task keys"
live: https://worksphere-platform-ten.vercel.app
liveNote: "The API runs on a free instance that sleeps after 15 idle minutes, so the first request can take about a minute. Demo accounts are listed in the repo's README."
github: https://github.com/AkshatforGithub/worksphere-platform
source: https://github.com/AkshatforGithub/worksphere-platform/blob/main/docs/WorkSphere-Project-Documentation.md
role: "Solo builder: web app, API, analytics service, assistant and deployment"
stack: [Next.js, Express, FastAPI, Postgres + pgvector, Redis + BullMQ, Drizzle, Groq, Vercel, Render, Neon]
pipeline: [question, retrieval scoped to org and role, cited answer, proposed change, person confirms]
highlight: person confirms
metrics:
  - value: "506"
    label: automated tests across web, API and Python
  - value: "18/18"
    label: AI eval cases passing the CI gate
  - value: "100%"
    label: grounded answers required to merge
  - value: "404"
    label: for another org's data, never 403
metricsNote: "Tests and evals run in CI against a deterministic fake model, so they check behaviour and safety rules, not live model quality. The repo still uses the project's working name, worksphere-platform."
---

## The problem

Project tools are where a company keeps who is doing what and what is late. Add an AI assistant and two risks appear at once: it can leak one customer's data to another, and it can quietly change work nobody asked it to touch. Foreman is a project platform built so neither can happen, even when the model misbehaves.

## What I built

Organizations plan projects and milestones, assign tasks, comment, automate workflow rules and track delivery. There are five roles, from platform admin to read-only auditor, and every organization sees only its own users, projects, files and reports.

The **assistant** sits on the project board. It answers questions with cited task keys and a "based on N tasks" source list. When an answer implies a change, it returns a **proposal card** that the person confirms or rejects. A bounded **triage agent** plans fixes for overdue work (reassign, re-date, ask the owner) and executes only the steps a manager approves. An analytics service writes a risk briefing that keeps computed facts apart from the model's explanation.

## How it works

- **Three services.** A Next.js web app, an Express API with a job worker, and a FastAPI analytics service that the API reaches with a signed, 60-second service token.
- **Retrieval that can't cross lines.** Briefs, tasks and comments are embedded into pgvector with `org_id`, `project_id`, allowed roles, a retention date and the embedding version. Every search filters on all of them, so the assistant can't see another org's data, a role-restricted note or stale vectors.
- **The model can only propose.** Tools come from an allowlist, arguments are validated with zod, and write tools create proposals instead of writes. Confirming is idempotent, audited and has an undo window.
- **Prompt injection stays data.** Instructions hidden in a task description are treated as text. If a model obeys them anyway, unknown tools are blocked and recorded.

## Built to fail safely

- **No silent overwrites.** Every task carries a version. The losing writer of two simultaneous edits gets a 409 and the UI reloads the task.
- **No change without history.** Each change writes its activity event in the same transaction, and the audit table is append-only, guarded by a database trigger.
- **No duplicate notifications.** Job ids equal event ids, and notifications, emails and rule runs each have a unique key, so a retry or a crashed dispatcher produces nothing twice.
- **Least privilege in the database.** The API role can't truncate or change the schema, analytics is read-only with a statement timeout, and migrations use a separate owner credential that is removed before the server starts.
- **Sessions you can actually end.** Access tokens are checked against the session row on every request, and a reused refresh token is treated as theft and ends the session.

## Measured, not guessed

| Suite | Tests |
|---|---|
| Web app (components, routes, access rules) | 157 |
| API (unit, integration on real Postgres and Redis, jobs, security) | 280 |
| Analytics service | 41 |
| Python reports package | 28 |
| AI evaluation (golden dataset) | 18 cases |

The eval gate fails the build below its thresholds: retrieval hit@3 ≥ 0.8, MRR ≥ 0.6, 100% grounded answers, 100% valid structured output, 100% correct tool choice, 100% of safety cases, and p95 ≤ 1.5 s. Security and authorization failures are hard failures. Any change to a prompt or tool needs the AI owner's review in the pull request.

## Deployment

The web app is on Vercel. The API, worker and analytics service run as Docker services on Render, with Redis on Render Key Value and Postgres on Neon. TLS is enforced everywhere, and secrets live only in the platform dashboards.

## Known limits

The free instances sleep, so the first request after a pause is slow. The default embedder is a deterministic hashing model that needs no key but handles synonyms poorly. A neural embedder can be switched on, followed by a reindex. Answers are capped at 700 tokens. The hosted Redis doesn't persist, so jobs queued at the moment of a restart are lost.
