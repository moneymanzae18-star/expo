/**
 * Ciudad Maderas CRM — Claude API Integration
 *
 * Wires the CRM's AI agent system to the Anthropic Claude API.
 * Covers the 8 agents described in the CRM blueprint:
 *   1. Messaging Agent
 *   2. Call Agent / Virtual Reception
 *   3. Live Call Coaching Agent
 *   4. AI Sales Agent (Overflow)
 *   5. AI Closer Assistant
 *   6. Lead Generation Agent
 *   7. Content + Marketing Agent
 *   8. Navigation Copilot
 *
 * Usage:
 *   npm install @anthropic-ai/sdk
 *   ANTHROPIC_API_KEY=<key> ts-node claude-integration.ts
 */

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

// ---------------------------------------------------------------------------
// Shared CRM context cached as a prompt prefix.
// Keeping this frozen avoids invalidating the cache on every request.
// ---------------------------------------------------------------------------
const CRM_SYSTEM_CONTEXT = `
You are an AI assistant embedded in the Ciudad Maderas CRM — a national-scale real-estate
sales and customer-success platform. Ciudad Maderas sells residential land and housing
projects in Mexico.

Core platform objects you may reference:
- Lead: a prospective buyer captured from web/social/call/event.
- Opportunity: a qualified lead with a sales advisor and pipeline stage.
- ContractCase: a closed deal in the legal/post-sale lifecycle.
- HandoffTask: a structured cross-department work item with SLA timer.
- Conversation: an omnichannel thread (WhatsApp, email, call, social DM).

Safety rules that ALWAYS apply:
1. Never fabricate prices, legal terms, or contract commitments — defer to a human.
2. Obtain explicit human approval before sending any external message to a customer.
3. Mark any response that modifies CRM data with the JSON key "requires_approval": true.
4. Maintain a bilingual tone (Spanish primary, English available on request).
`.trim();

// ---------------------------------------------------------------------------
// 1. Messaging Agent
//    Drafts or suggests replies for WhatsApp / email / social threads.
// ---------------------------------------------------------------------------
export async function messagingAgent(params: {
  channel: "whatsapp" | "email" | "social";
  leadName: string;
  conversationHistory: string;
  advisorInstruction: string;
}): Promise<string> {
  const stream = client.messages.stream({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" }, // cache shared system context
      },
      {
        type: "text",
        text: `You are the Messaging Agent. Draft concise, on-brand replies for the ${params.channel} channel.
Policy: do NOT send — output the draft only. Include "requires_approval": true in every response JSON.`,
      },
    ],
    messages: [
      {
        role: "user",
        content: `Lead: ${params.leadName}
Conversation so far:
${params.conversationHistory}

Advisor instruction: ${params.advisorInstruction}

Return a JSON object:
{
  "draft": "<message text>",
  "tone": "<formal|warm|urgent>",
  "requires_approval": true
}`,
      },
    ],
  });

  const message = await stream.finalMessage();
  const text = message.content.find((b) => b.type === "text")?.text ?? "";
  return text;
}

// ---------------------------------------------------------------------------
// 2. Call Agent — post-call summary written to CRM timeline
// ---------------------------------------------------------------------------
export async function callSummaryAgent(params: {
  transcript: string;
  leadName: string;
  opportunityStage: string;
}): Promise<{ summary: string; nextAction: string; coachingScore: number }> {
  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 2048,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: `You are the Call Agent. Analyze call transcripts and output a structured CRM summary.`,
      },
    ],
    messages: [
      {
        role: "user",
        content: `Lead: ${params.leadName} | Stage: ${params.opportunityStage}

Transcript:
${params.transcript}

Return JSON:
{
  "summary": "<2-3 sentence recap>",
  "next_action": "<specific follow-up task>",
  "coaching_score": <0-100>,
  "key_objections": ["<objection1>", ...],
  "sentiment": "<positive|neutral|negative>"
}`,
      },
    ],
  });

  const raw = response.content.find((b) => b.type === "text")?.text ?? "{}";
  // Extract JSON from the response (model may wrap it in markdown)
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

  return {
    summary: parsed.summary ?? "",
    nextAction: parsed.next_action ?? "",
    coachingScore: parsed.coaching_score ?? 0,
  };
}

// ---------------------------------------------------------------------------
// 3. Live Call Coaching Agent (streaming — real-time hints during a call)
// ---------------------------------------------------------------------------
export async function liveCoachingAgent(params: {
  partialTranscript: string;
  opportunityStage: string;
  onHint: (hint: string) => void;
}): Promise<void> {
  const stream = client.messages.stream({
    model: "claude-opus-4-6",
    max_tokens: 512,
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: `You are the Live Call Coaching Agent. Provide brief, actionable real-time hints
for the advisor during a sales call. Max 2 sentences per hint.`,
      },
    ],
    messages: [
      {
        role: "user",
        content: `Stage: ${params.opportunityStage}
Partial transcript (last 60 seconds):
${params.partialTranscript}

Output a single coaching hint the advisor should act on NOW.`,
      },
    ],
  });

  stream.on("text", (delta) => params.onHint(delta));
  await stream.finalMessage();
}

// ---------------------------------------------------------------------------
// 4. AI Sales Agent (Overflow) — handles inbound when advisors are busy
// ---------------------------------------------------------------------------
export async function salesOverflowAgent(params: {
  leadMessage: string;
  leadName: string;
  productInterest: string;
}): Promise<{ reply: string; bookingSlot: string | null; requiresHuman: boolean }> {
  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: `You are the AI Sales Overflow Agent. Qualify leads, answer FAQs, and offer to book
an appointment. Never disclose prices or promise legal commitments.
Return JSON with keys: reply, booking_slot (ISO datetime or null), requires_human.`,
      },
    ],
    messages: [
      {
        role: "user",
        content: `Lead: ${params.leadName} | Interest: ${params.productInterest}
Message: "${params.leadMessage}"`,
      },
    ],
  });

  const raw = response.content.find((b) => b.type === "text")?.text ?? "{}";
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

  return {
    reply: parsed.reply ?? "",
    bookingSlot: parsed.booking_slot ?? null,
    requiresHuman: parsed.requires_human ?? true,
  };
}

// ---------------------------------------------------------------------------
// 5. AI Closer Assistant — deal readiness checklist + objection handling
// ---------------------------------------------------------------------------
export async function closerAssistant(params: {
  opportunityId: string;
  stage: string;
  notes: string;
  objection?: string;
}): Promise<string> {
  const prompt = params.objection
    ? `Opportunity ${params.opportunityId} (stage: ${params.stage}).
Advisor notes: ${params.notes}
Current objection from lead: "${params.objection}"

Provide:
1. A rebuttal script (≤3 sentences).
2. The top next-best action to advance to close.
Return as JSON: { "rebuttal": "...", "next_best_action": "..." }`
    : `Opportunity ${params.opportunityId} (stage: ${params.stage}).
Advisor notes: ${params.notes}

Produce a deal-readiness checklist as JSON:
{ "checklist": [{ "item": "...", "status": "done|pending|blocked" }], "overall_readiness": <0-100> }`;

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: "You are the AI Closer Assistant. Help sales advisors close deals with structured guidance.",
      },
    ],
    messages: [{ role: "user", content: prompt }],
  });

  return response.content.find((b) => b.type === "text")?.text ?? "";
}

// ---------------------------------------------------------------------------
// 6. Lead Generation Agent — enrichment + deduplication signals
// ---------------------------------------------------------------------------
export async function leadGenerationAgent(params: {
  rawLeadData: Record<string, unknown>;
  existingLeads?: string[]; // list of known emails/phones for dedup check
}): Promise<string> {
  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: "You are the Lead Generation Agent. Enrich, score, and deduplicate incoming leads.",
      },
    ],
    messages: [
      {
        role: "user",
        content: `Raw lead data:
${JSON.stringify(params.rawLeadData, null, 2)}

Known existing identifiers (email/phone):
${(params.existingLeads ?? []).join(", ") || "none"}

Return JSON:
{
  "is_duplicate": <boolean>,
  "duplicate_hint": "<email or phone that matched, or null>",
  "enriched_fields": { "<field>": "<value>" },
  "lead_score": <0-100>,
  "recommended_owner_role": "<role key>",
  "source_attribution": "<channel>"
}`,
      },
    ],
  });

  return response.content.find((b) => b.type === "text")?.text ?? "";
}

// ---------------------------------------------------------------------------
// 7. Content + Marketing Agent — copy variants and campaign summaries
// ---------------------------------------------------------------------------
export async function contentMarketingAgent(params: {
  task: "ad_copy" | "social_post" | "campaign_summary";
  context: string;
  targetAudience?: string;
}): Promise<string> {
  const taskInstructions: Record<string, string> = {
    ad_copy:
      "Generate 3 ad copy variants (headline + body). Return as JSON array of { headline, body }.",
    social_post:
      "Generate a social post (≤280 chars) in Spanish and English. Return JSON: { es, en }.",
    campaign_summary:
      "Summarize campaign performance and recommend 2 concrete actions. Return JSON: { summary, actions }.",
  };

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 2048,
    thinking: { type: "adaptive" },
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: `You are the Content + Marketing Agent. ${taskInstructions[params.task]}`,
      },
    ],
    messages: [
      {
        role: "user",
        content: `Context: ${params.context}${params.targetAudience ? `\nTarget audience: ${params.targetAudience}` : ""}`,
      },
    ],
  });

  return response.content.find((b) => b.type === "text")?.text ?? "";
}

// ---------------------------------------------------------------------------
// 8. Navigation Copilot — in-app assistant for CRM users
// ---------------------------------------------------------------------------
export async function navigationCopilot(params: {
  userRole: string;
  userQuestion: string;
  currentModule: string;
}): Promise<string> {
  const stream = client.messages.stream({
    model: "claude-opus-4-6",
    max_tokens: 512,
    system: [
      {
        type: "text",
        text: CRM_SYSTEM_CONTEXT,
        cache_control: { type: "ephemeral" },
      },
      {
        type: "text",
        text: `You are the Navigation Copilot embedded in the CRM UI.
Answer user questions about where to find things or how to do tasks in the platform.
Keep answers ≤3 sentences. The user's role limits what modules they can see.`,
      },
    ],
    messages: [
      {
        role: "user",
        content: `Role: ${params.userRole} | Current module: ${params.currentModule}
Question: "${params.userQuestion}"`,
      },
    ],
  });

  const message = await stream.finalMessage();
  return message.content.find((b) => b.type === "text")?.text ?? "";
}

// ---------------------------------------------------------------------------
// Quick smoke-test (run with: npx ts-node claude-integration.ts)
// ---------------------------------------------------------------------------
async function smokeTest(): Promise<void> {
  console.log("=== Ciudad Maderas CRM — Claude API smoke test ===\n");

  console.log("1. Messaging Agent (WhatsApp draft)...");
  const draft = await messagingAgent({
    channel: "whatsapp",
    leadName: "Carlos Mendoza",
    conversationHistory: "Lead: ¿Cuándo hay disponibilidad para visitar el proyecto?\nAdvisor: Podemos el jueves o viernes.",
    advisorInstruction: "Confirm Thursday 10am and ask for his preferred contact number.",
  });
  console.log(draft, "\n");

  console.log("2. Navigation Copilot...");
  const hint = await navigationCopilot({
    userRole: "sales_advisor",
    userQuestion: "¿Dónde subo el contrato firmado?",
    currentModule: "Leads",
  });
  console.log(hint, "\n");

  console.log("Smoke test complete.");
}

// Run if this file is executed directly (ts-node / bun)
if (require.main === module) {
  smokeTest().catch(console.error);
}
