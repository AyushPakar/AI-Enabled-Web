import dotenv from "dotenv";
dotenv.config();

import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// const response = await ai.models.generateContent({
//   model: process.env.MODEL,
//   contents: "Give me one creative name for a coffee shop.",
//   config: {
//     maxOutputTokens: 500,
//     thinkingConfig: { thinkingBudget: 0 },
//     temperature: 1,
//   },
// });

// console.log("REPLY:\n", response.text);
// console.log("\nFINISH REASON:", response.candidates?.[0]?.finishReason);
// console.log("USAGE:", response.usageMetadata);

const r1 = await ai.models.generateContent({
  model: process.env.MODEL,
  contents: "My name is Rahul and I love cricket. Remember that.",
});
console.log("Call 1:", r1.text);

const r2 = await ai.models.generateContent({
  model: process.env.MODEL,
  parts: [{ text: r1.text }],
  contents: "What is my name and what do I love?",
});
console.log("Call 2:", r2.text);

const INPUT_PRICE_PER_M = 0.3; // REPLACE with the real price
const OUTPUT_PRICE_PER_M = 2.5; // REPLACE with the real price

const u = response.usageMetadata;
const inputTokens = u.promptTokenCount ?? 0;
const outputTokens =
  (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0);

const cost =
  (inputTokens / 1_000_000) * INPUT_PRICE_PER_M +
  (outputTokens / 1_000_000) * OUTPUT_PRICE_PER_M;

console.log(`Estimated paid cost: $${cost.toFixed(6)}`);
