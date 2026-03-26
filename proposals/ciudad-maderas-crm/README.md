# Ciudad Maderas CRM — Unified AI-First Blueprint (Phase 0 → Phase 1)

This document defines a practical starting implementation plan for a **national-scale CRM** for Ciudad Maderas, focused on:

- unified pre-sale + post-sale operations,
- department-based access and focused UI,
- internal cross-department messaging,
- AI copilots/agents for sales, marketing, service, and operations,
- automation for higher close rates and scalable annual growth.

## 1) Business Objectives

1. Increase lead-to-close conversion.
2. Reduce response times across all customer touchpoints (WhatsApp, calls, email, social).
3. Standardize post-sale follow-up and contract lifecycle visibility.
4. Give each department a clean, role-based workspace (only relevant tools/data).
5. Add AI assistance safely (human-in-the-loop for high-impact steps).

## 2) Organization Model (Initial Departments)

- Sales (inside sales, field advisors, closers)
- Marketing (content, paid media, campaign ops)
- Contact Center / Calls
- Legal / Contracts
- Post-Sale / Customer Success
- Finance / Collections
- Land Operations / Project Ops
- HR / Talent
- Leadership / BI
- IT / Security / Admin

## 3) Core Platform Architecture

### 3.1 Main product surfaces

- **Command Center**: KPI dashboard by role.
- **Leads & Pipeline**: lead scoring, assignment, qualification, nurture, close.
- **Omnichannel Inbox**: WhatsApp, email, social DM, web chat.
- **Telephony Hub**: call logging, recordings, summaries, coaching insights.
- **Contracts & Post-Sale**: reservation, contract milestones, payments, handoffs.
- **Internal Collaboration**: department chat, case threads, mentions, approvals.
- **AI Copilot**: contextual assistant embedded in each module.

### 3.2 High-level services

- Identity + SSO + RBAC/ABAC service.
- CRM core service (accounts, contacts, opportunities, activities).
- Workflow/orchestration service (state machines + SLA timers).
- AI orchestration service (routing to transcription, summarization, generation, agent tasks).
- Communication service (voice, email, messaging APIs).
- Data platform (event bus + warehouse + semantic metrics layer).
- Governance service (audits, consent, policy checks, model guardrails).

## 4) Department-Based Access (Role-Scoped UI)

- Every user gets a **role profile** and optional **territory scope**.
- The home screen renders only role-relevant modules (ex: Sales sees Leads, Calls, Agenda; Legal sees Contracts, Compliance queue).
- Sensitive fields (pricing exceptions, legal docs, commission rules) are masked unless role permission is explicit.
- Action-level control: view/edit/approve/export by object type.

See machine-readable matrix: [`rbac-matrix.json`](./rbac-matrix.json).

## 5) Inter-Department Messaging

- Real-time channels by process (e.g., `#deal-<id>`, `#escalations-postsale`, `#legal-approvals`).
- Entity-linked threads from any lead/opportunity/contract.
- Mention + handoff templates (`/handoff sales->legal`).
- SLA timers and escalation bots for unanswered handoffs.
- Full audit trail retained per case.

## 6) AI Agent System (Human-Safe)

### 6.1 Agents requested in scope

1. **Messaging Agent**
   - drafts/replies for chat/email/social,
   - tone + policy checks,
   - bilingual templates (ES/EN).

2. **Call Agent / Virtual Reception**
   - inbound call answering,
   - intent detection + routing,
   - post-call summary to CRM timeline.

3. **Live Call Coaching Agent**
   - real-time prompts (next-best-question, objection handling),
   - risk signals (compliance keywords, sentiment drop).

4. **AI Sales Agent (Overflow)**
   - handles qualified inbound volume when advisors are busy,
   - books appointments and pre-qualifies leads.

5. **AI Closer Assistant**
   - deal readiness checklist,
   - objection-response library,
   - contract preparation draft packets for legal review.

6. **Lead Generation Agent**
   - campaign intake, audience hypotheses, enrichment workflows,
   - duplicate detection and lead-source attribution hygiene.

7. **Content + Marketing Agent**
   - ad copy variants, landing drafts, social calendars,
   - campaign performance summaries with recommended actions.

8. **Navigation Copilot**
   - in-app assistant for users (“Where do I upload this contract?”, “Show pending follow-ups”).

### 6.2 AI safety controls

- Human approval required for: legal commitments, pricing exceptions, contract finalization.
- Agent action logs with replay capability.
- Prompt/response redaction for PII.
- Model fallback policy and outage handling.

## 7) Pre-Sale + Post-Sale Automation

### 7.1 Pre-sale pipeline automation

- Lead capture from web/social/partners/events.
- Auto dedupe + enrichment + score.
- Routing by geography, product, campaign, advisor capacity.
- Cadence automation (multichannel touch sequences).
- Meeting scheduling + reminders + next-step enforcement.

### 7.2 Post-sale automation

- Auto-create onboarding case after close.
- Contract/document checklist progression with alerts.
- Payment follow-up automation and exception queues.
- Delivery milestone notifications (customer + internal).
- Churn/complaint early-warning scoring.

## 8) Growth Features to Increase Close Rates

- Next-best-action engine per opportunity stage.
- Objection intelligence from call transcripts.
- A/B testing framework for scripts and messaging.
- Territory heatmaps + response-time scorecards.
- Referral and reactivation playbooks.
- Leaderboards with quality-weighted metrics (not just volume).

## 9) Initial Data Inputs for Ciudad Maderas Discovery

This repository includes a starter source map in [`crm-data-sources.md`](./crm-data-sources.md) to catalog:

- official website sections,
- app/customer program references,
- official social profiles,
- open hiring/process signals,
- internal systems to connect.

## 10) Technical Delivery Phases

### Phase 0 (2–4 weeks)

- Discovery workshops (per department).
- Data map and integration inventory.
- KPI baseline and SLA definitions.
- Security/compliance requirements.

### Phase 1 (6–10 weeks)

- Identity + RBAC foundation.
- Leads/pipeline + omnichannel inbox MVP.
- Internal messaging and handoff workflows.
- AI copilot (read-only + draft actions).

### Phase 2 (8–12 weeks)

- Telephony + call transcription/coaching.
- Pre-sale and post-sale end-to-end automation.
- Marketing and content agent workflows.
- BI semantic model and executive dashboards.

### Phase 3 (ongoing)

- AI overflow sales agent + advanced close assistant.
- Continuous model quality, prompt evals, and compliance hardening.
- Regional expansion and yearly scale planning.

## 11) Immediate Build Backlog (Suggested)

1. Implement SSO + role provisioning (department + territory).
2. Build canonical objects: Lead, Contact, Opportunity, ContractCase, HandoffTask.
3. Create omnichannel conversation timeline per lead/opportunity.
4. Add messaging + mention workflow linked to deals.
5. Ship assistant panel with retrieval over SOPs.
6. Add pre-sale automation builder and post-sale milestone templates.
7. Integrate call recording/transcription and coaching hints.
8. Stand up executive funnel dashboard with conversion + SLA metrics.

## 12) Notes on external installers / merged CRMs

If evaluating third-party installers (including one-line shell installers), use a controlled review process:

- security review,
- dependency inventory,
- legal/compliance approval,
- sandbox validation,
- and only then production integration.

Do not run unknown remote scripts directly in production environments.
