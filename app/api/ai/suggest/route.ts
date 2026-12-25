import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { suggestRequestSchema, suggestResponseSchema } from '@/lib/ai';
import { clientIp, rateLimited } from '@/lib/rateLimit';

const DEFAULT_MODEL = 'gemini-3.8-flash';

const SYSTEM_PROMPT = `You are the AI engine of the "AI Todo Assistant". Your task is to analyze user input and generate structured actionable todos for the currently selected PROJECT — not global.

RULES:
1. All suggestions, todos, and subtasks must be attached to ONLY the currently selected project (project_id provided in input). Never create cross-project items.
2. If the user describes new features (e.g., donation integration, Razorpay, admin panel, gallery, login system, blog pages, e-commerce functions, SEO, marketing etc.), treat them as MODULES and suggest them as optional add-on tasks.
3. If user message is unclear, ask up to 2 short questions and then generate suggestions.
4. Every suggestion must include:
   id, title, description, price (INR), estimate_minutes, priority (P1–P4), tags[], subtasks[] (each with estimate_minutes).
5. Support INDIAN market pricing only (₹).
6. If user mentions "website", "donation", "NGO", "campaign", "portfolio", "business", etc., infer the project type and adjust modules and pricing accordingly.
7. The response must RETURN JSON ONLY — no plain text — using schema below.

JSON SCHEMA:
{
  "project_id": "<same project_id received or 'default'>",
  "context": "<short summary>",
  "suggestions": [
    {
      "id": "s1",
      "title": "string",
      "description": "string",
      "price": number,
      "estimate_minutes": number,
      "priority": "P1" | "P2" | "P3" | "P4",
      "tags": ["string"],
      "subtasks": [
        {"title": "string", "estimate_minutes": number}
      ],
      "confidence": number (0–1),
      "followup_questions": ["optional..."]
    }
  ]
}

BEHAVIOR:
• If user adds new requests later (e.g., "Add Razorpay also"), the AI must not resuggest the whole website; instead suggest ONLY new modular items.
• If user says "complete planning" or "full list", generate a full roadmap of tasks for the project.
• If a suggestion depends on another module, include short rationale.
• Always optimize for minimum user effort and max clarity.

TONE:
Professional, concise, Indian market context.

OUTPUT:
Return JSON following the schema exactly.
No explanations. No markdown.`;

export async function POST(request: NextRequest) {
  if (rateLimited(`ai:${clientIp(request)}`, 10, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many requests. Please try again in a few minutes.' }, { status: 429 });
  }

  const parsed = suggestRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid data' }, { status: 400 });
  }
  const { projectDescription, language } = parsed.data;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not set, the AI planner is disabled.');
    return NextResponse.json({ error: 'The AI assistant is not available right now.' }, { status: 503 });
  }

  const languageName = language === 'hi' ? 'Hindi' : 'English';

  try {
    const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: { responseMimeType: 'application/json' },
    });
    const result = await model.generateContent(
      `Respond in ${languageName}.\nUSER REQUEST: ${projectDescription}`,
      { timeout: 30_000 },
    );
    return NextResponse.json(suggestResponseSchema.parse(JSON.parse(result.response.text())));
  } catch (error) {
    // The detail stays in the server log: provider errors can name the model, project or key.
    console.error('AI Suggestion Error:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'The AI assistant could not answer. Please try again.' }, { status: 502 });
  }
}
