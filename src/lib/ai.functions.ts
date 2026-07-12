import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText, NoObjectGeneratedError } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";

// function getModel() {
//   const key = process.env.LOVABLE_API_KEY;
//   if (!key) throw new Error("LOVABLE_API_KEY is not configured");
//   return createGateway(key)(CHAT_MODEL);
// }

// function getModel() {
//   if (!process.env.GEMINI_API_KEY) {
//     throw new Error("GEMINI_API_KEY is not configured");
//   }

//   return google("gemini-1.5-flash");
// }
function getModel() {
  const key = process.env.GEMINI_API_KEY;

  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  return createGateway(key)(CHAT_MODEL);
}

function truncate(text: string, max = 12000) {
  return text.length > max ? text.slice(0, max) + "\n...[truncated]" : text;
}

function extractJSON<T>(raw: string): T {
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  const first = cleaned.indexOf("{");
  const firstArr = cleaned.indexOf("[");
  const start = firstArr !== -1 && (first === -1 || firstArr < first) ? firstArr : first;
  const last = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  const slice = start >= 0 && last > start ? cleaned.slice(start, last + 1) : cleaned;
  return JSON.parse(slice) as T;
}

/* ---------- SUMMARY ---------- */
export const generateSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ content: z.string().min(20), title: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const { text } = await generateText({
      model: getModel(),
      prompt: `You are an expert study companion. Read the following study material and produce a beautifully formatted MARKDOWN study summary with sections:

# ${data.title}
## Topic Overview
## Important Concepts
## Key Definitions
## Key Principles
## Revision Notes
## Important Points

Be concise, clear, use bullet points and bold key terms.

MATERIAL:
${truncate(data.content)}`,
    });
    return { markdown: text };
  });

/* ---------- FLASHCARDS ---------- */
const flashcardSchema = z.array(z.object({
  question: z.string(),
  answer: z.string(),
  topic: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
}));

export const generateFlashcards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    content: z.string().min(20), title: z.string(), count: z.number().min(4).max(30).default(12),
  }).parse(d))
  .handler(async ({ data }) => {
    try {
      const { text } = await generateText({
        model: getModel(),
        prompt: `Generate ${data.count} high-quality study flashcards from the material below.
Return ONLY a JSON array. Each item: { "question": string, "answer": string, "topic": string, "difficulty": "easy"|"medium"|"hard" }.
Cover a variety of topics and difficulties. Be accurate and concise.

MATERIAL:
${truncate(data.content)}`,
      });
      const parsed = flashcardSchema.parse(extractJSON(text));
      return { cards: parsed };
    } catch (e) {
      if (e instanceof NoObjectGeneratedError) throw new Error("Could not generate flashcards");
      throw e;
    }
  });

/* ---------- QUIZ ---------- */
const quizSchema = z.array(z.object({
  question: z.string(),
  type: z.enum(["mcq", "tf", "short"]),
  options: z.array(z.string()).default([]),
  answer: z.string(),
  explanation: z.string(),
  topic: z.string(),
}));

export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    content: z.string().min(20),
    title: z.string(),
    quizType: z.enum(["mcq", "tf", "short"]),
    count: z.number().min(5).max(20),
  }).parse(d))
//   .handler(async ({ data }) => {
//     const typeInstr = data.quizType === "mcq"
//       ? `Multiple choice — 4 options each, "answer" must exactly match one option.`
//       : data.quizType === "tf"
//       ? `True/False — options = ["True","False"], "answer" is "True" or "False".`
//       : `Short answer — options = [], "answer" is a short expected answer (1-8 words).`;
//     const { text } = await generateText({
//       model: getModel(),
//       prompt: `Create a ${data.count}-question ${data.quizType.toUpperCase()} quiz on the material below.
// ${typeInstr}
// Return ONLY a JSON array. Each item: { "question": string, "type": "${data.quizType}", "options": string[], "answer": string, "explanation": string, "topic": string }.

// MATERIAL:
// ${truncate(data.content)}`,
//     });
//     const parsed = quizSchema.parse(extractJSON(text));
//     return { questions: parsed.map((q) => ({ ...q, type: data.quizType })) };
//   });
.handler(async ({ data }) => {
  const { GoogleGenerativeAI } = await import("@google/generative-ai");

  const genAI = new GoogleGenerativeAI(
    process.env.GOOGLE_GENERATIVE_AI_API_KEY!
  );

  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
  });

  const prompt = `
Generate ${data.count} ${data.quizType} questions from the study material below.

Return ONLY JSON in this format:

[
{
"question":"...",
"type":"${data.quizType}",
"options":["A","B","C","D"],
"answer":"...",
"explanation":"...",
"topic":"..."
}
]

Material:
${data.content}
`;

  const result = await model.generateContent(prompt);

  const text = result.response.text();

  const questions = JSON.parse(
    text.replace(/```json/g, "").replace(/```/g, "")
  );

  return { questions };
});

/* ---------- EVALUATE SHORT ANSWER ---------- */
export const evaluateAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    question: z.string(), expected: z.string(), given: z.string(),
  }).parse(d))
  .handler(async ({ data }) => {
    const { text } = await generateText({
      model: getModel(),
      prompt: `Question: ${data.question}
Expected answer: ${data.expected}
Student answer: ${data.given}

Is the student answer essentially correct? Reply with ONLY "YES" or "NO".`,
    });
    return { correct: /yes/i.test(text.trim().split(/\s/)[0] ?? "") };
  });

/* ---------- STUDY PLAN ---------- */
const planSchema = z.object({
  days: z.array(z.object({
    day: z.number(),
    title: z.string(),
    motivation: z.string(),
    sessions: z.array(z.object({
      slot: z.enum(["Morning", "Afternoon", "Night"]),
      topics: z.array(z.string()),
      tasks: z.array(z.string()),
      estimated_minutes: z.number(),
      tip: z.string(),
    })),
  })).length(7),
});

export const generateSchedule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    materials: z.array(z.string()), weakTopics: z.array(z.string()).default([]), avgScore: z.number().default(0),
  }).parse(d))
  .handler(async ({ data }) => {
    const { text } = await generateText({
      model: getModel(),
      prompt: `Build a personalized 7-day study plan.
Materials the student has uploaded: ${data.materials.join(", ") || "General notes"}
Weak topics: ${data.weakTopics.join(", ") || "None specified"}
Average quiz score so far: ${data.avgScore}%

Return ONLY a JSON object shaped: { "days": [{ "day": 1..7, "title": string, "motivation": string, "sessions": [{ "slot": "Morning"|"Afternoon"|"Night", "topics": string[], "tasks": string[], "estimated_minutes": number, "tip": string }] }] }.
Every day MUST have exactly 3 sessions: Morning, Afternoon, Night. Focus heavier on weak topics. Include revision & practice quizzes on days 4 and 7.`,
    });
    return { plan: planSchema.parse(extractJSON(text)) };
  });
