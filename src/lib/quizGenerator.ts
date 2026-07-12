import { model } from "./gemini";

export async function generateQuizFromText(
  text: string,
  type: string,
  count: number
) {
  const prompt = `
Generate ${count} ${type} questions from the following study material.

Return ONLY JSON in this format:

[
 {
   "question": "",
   "options": [],
   "answer": "",
   "explanation": "",
   "topic": ""
 }
]

Study Material:
${text}
`;

  const result = await model.generateContent(prompt);

  const response = await result.response;

  const data = response.text();

  return JSON.parse(
    data.replace(/```json/g, "").replace(/```/g, "")
  );
}