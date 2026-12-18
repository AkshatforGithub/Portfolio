---
title: Waypoint
order: 5
kind: code
label: Code · Live app
blurb: "Delivery dispatch on a live map. Routes plan around time windows, bad GPS never moves a van, and a delay agent waits for a dispatcher's OK."
tagline: "Fleet dispatch and live tracking that stays correct when the GPS feed, the network and the model don't."
cover: ../../assets/projects/waypoint.png
coverAlt: "Waypoint dispatcher screen: a dark map of Chicago with two vans on their planned routes, the dispatch queue on the right and a GPS event stream flagging an out-of-order point and a rejected 0,0 point"
live: https://routesphere-nine.vercel.app
liveNote: "Pick a demo account on the sign-in page; there's no password. Try the dispatcher's 'Inject bad events' and 'Simulate GPS tick'."
github: https://github.com/AkshatforGithub/routesphere
source: https://github.com/AkshatforGithub/routesphere/blob/main/docs/RouteSphere.pdf
role: "Solo builder: data model, route optimizer, GPS pipeline, assistant, agent and UI"
stack: [Next.js, TypeScript, Postgres (Neon), Leaflet + OpenStreetMap, AI SDK, Groq, Vitest, Vercel]
pipeline: [GPS event, dedupe + sanity checks, forward-only position, ETA + delay check, triage proposal, dispatcher approves]
highlight: dispatcher approves
metrics:
  - value: "53"
    label: tests against a freshly seeded database
  - value: "14/14"
    label: assistant eval cases, 0 leaks across tenants
  - value: "≤10%"
    label: from the brute-force optimal route on small sets
  - value: "1"
    label: winner when two dispatchers grab the same shipment
metricsNote: "Evals run against a deterministic stand-in model, so they check retrieval, refusals, citations and leakage, not live model quality. The repo still uses the project's working name, routesphere."
---

## The problem

A delivery company runs on a few fragile signals. GPS units send duplicates, arrive out of order or report a van at 0,0 in the Atlantic. Two dispatchers click "assign" on the same parcel at the same moment. A notification provider goes down mid-shift. Customers still expect an honest ETA. Most dispatch demos assume clean data; Waypoint is built for the messy version.

## What I built

Six roles share one system. **Dispatchers** watch a live map, plan and assign routes, and triage delays. **Drivers** work their stops one at a time and record proof of delivery with a signature and an optional photo, or a failed attempt. **Warehouse** staff receive, scan loads and print labels. **Customers** see only their own shipments, and anyone with a code can follow a public tracking page. **Fleet admins** flip integrations into outage mode, roll back the assistant's prompt and read the audit log.

The **assistant** answers questions about shipments and the fleet with cited records, using the same visibility rules as the API. The **delay triage agent** tests a "move this stop next" what-if, proposes a re-sequence or a customer notification, and waits for a dispatcher to approve it.

## How it works

- **A lifecycle the database enforces.** Shipments move created → received → assigned → picked up → in transit → out for delivery → delivered or failed. Allowed moves live in a table, and a trigger rejects anything else, even from raw SQL.
- **A route optimizer that respects the clock.** It fills the van by earliest deadline up to its weight capacity, orders stops with a time-window-aware nearest neighbour, then runs 2-opt passes that never add lateness. It returns arrival times, minutes late per stop and anything that didn't fit, with a reason.
- **A GPS pipeline that only moves forward.** Every event id is stored once. Late events go into history but never move the van backwards. Out-of-range points, 0,0, future timestamps, impossible speeds and jumps are rejected, and each event reports whether it was accepted, late, a duplicate or rejected.
- **ETAs from the real remaining route.** They come from the live position plus the remaining stops, with a road factor, service time and window openings. The delay check queues one customer notice per shipment window, not one per tick.

## Built to fail safely

- **One winner per race.** Assignment locks the vehicle, driver and shipment rows in one transaction and checks capacity, service due dates and open routes. Two dispatchers racing for one shipment produce exactly one assignment.
- **Integrations that degrade, not crash.** Notifications go through an outbox with timeouts and backoff (10 s, 20 s, 40 s), then a dead-letter queue an admin can requeue. When the geocoder is down, new orders get a clear 503 asking for coordinates. Carrier labels need an idempotency key, so a retry returns the same label.
- **Location privacy.** Vehicle history is visible only to dispatchers and admins, and every read is audited. Public tracking shows the van only while that shipment is out for delivery, rounded to about 100 m.
- **An assistant that can't wander.** Customer-written notes are wrapped as untrusted data and contact details are redacted. Requests for prompts, phone numbers or SQL-like actions are refused. If the model fails, it answers from the matching records, and an admin switch turns it off without touching anything else.
- **Agent actions run once.** The triage agent's tools come from an allowlist with JSON schemas, each step is checkpointed under a step budget, and approved actions run under their own idempotency key. Two simultaneous approvals produce one execution.

## Measured, not guessed

| Suite | Tests |
|---|---|
| Routing (capacity, windows, 2-opt, benchmark vs brute force) | 7 |
| Shipments (geocoding fallback, visibility, trigger rejects bad moves) | 8 |
| Dispatch (concurrent assignment, capacity rollback, proof and failure flow) | 7 |
| GPS (duplicates, late events, every rejection reason, tracking privacy) | 9 |
| Integrations (retries, dead letters, idempotent labels, geocoder outage) | 9 |
| AI (scoped retrieval, guards, fallback, kill switch, single execution) | 12 |
| Assistant eval (14 cases) | 1 run |

The eval fails the run below its thresholds: retrieval recall ≥ 0.9, zero cross-tenant leakage, and 100% refusal accuracy and citation validity. The latest run scored 1.0 on all four. Failure drills for each outage (notifications, geocoder, bad GPS, model, kill switch, prompt rollback) are listed in the README and can be run from the live app.

## Deployment

One Next.js app on Vercel serves both the screens and the REST API, with Postgres on Neon. Every response carries a request id, errors share one shape, and an OpenAPI 3.1 reference and a Postman collection ship with the repo.

## Known limits

Sign-in is a demo account picker, not real authentication. The geocoder, carrier labels and notification provider are sandboxes, and vehicle movement comes from a simulator rather than real devices. The optimizer is a fast heuristic: it stays within 10% of the optimum on small benchmark sets, but isn't proven optimal on large ones.
