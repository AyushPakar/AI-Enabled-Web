### Part 1: Theory (about 60 minutes)

Read this slowly. Everything in the next 16 weeks builds on it.

#### 1. What an LLM is (developer view)

An LLM (Large Language Model) is a function:

```
text in → predicted text out
```

It reads your input and predicts the most likely next piece of text, one piece at a time. It doesn't "look up" facts or "think" like a database query. It generates plausible text based on patterns learned in training. This explains hallucinations (below).

#### 2. Tokens

Models don't read words or letters. They read **tokens**, chunks of text.

- "Hello" → 1 token
- "Unbelievable" → maybe 3 tokens (`Un`, `believ`, `able`)
- Rough rule for English: **1 token ≈ 4 characters ≈ ¾ of a word**. 100 tokens ≈ 75 words.
- Hindi and other non-English text usually costs **more tokens per word**.
- Code, JSON, and numbers can also be token-heavy.

**Why you care:** you are billed per token, and limits are measured in tokens.

#### 3. Context window

The **context window** is the maximum amount of tokens the model can see at once: your system prompt + the conversation history + your new message + the model's reply, all together.

- The model has **no memory** between API calls. Each request is a fresh start.
- A "chat" is an illusion. Your app re-sends the whole conversation every time.
- If the conversation exceeds the window, you must trim or summarize it. (This is why Week 3 covers history management.)

#### 4. Input tokens vs output tokens

- **Input tokens:** everything you send.
- **Output tokens:** everything the model generates.
- Output tokens usually cost **several times more** than input tokens.

Cost formula (use it daily):

```
cost = (input_tokens / 1,000,000 × input_price) + (output_tokens / 1,000,000 × output_price)
```

Prices are listed "per million tokens" on the provider's pricing page.

#### 5. Roles: system vs user (vs assistant)

Messages have roles:

| Role          | Who writes it                             | Purpose                                                                              |
| ------------- | ----------------------------------------- | ------------------------------------------------------------------------------------ |
| **system**    | You (the developer)                       | Sets behavior, tone, rules, format. "You are a strict code reviewer. Reply in JSON." |
| **user**      | The end user                              | The actual question or task                                                          |
| **assistant** | The model (or you, to fake earlier turns) | Previous replies in the conversation                                                 |

Think of the **system prompt as the job description** and the **user message as today's task**. In Anthropic's API, the system prompt is a separate `system` parameter, not a message in the array.

#### 6. Temperature

Controls randomness in token choice, usually from 0 to 1.

- **0 (low):** more predictable and consistent. Use for data extraction, classification, code, JSON.
- **1 (high):** more varied and creative. Use for brainstorming, writing.

Even at 0, outputs are _mostly_ but not _perfectly_ identical every time.

#### 7. max_tokens

A cap on the length of the **reply**. If the model hits it, the answer gets **cut off mid-sentence** (`stop_reason: "max_tokens"`). It's also a cost safety net.

#### 8. Hallucinations

The model sometimes states false things confidently, such as fake facts, fake library functions, or fake citations. Why: it generates _plausible_ text, not _verified_ text.

How you will fight this in later weeks: give it real data (RAG, Week 5), force structured output (Week 2), allow "I don't know", and run evals (Week 10).

#### 9. Why prompts fail

This is today's checkpoint skill. A prompt usually fails because it is:

1. **Vague** ("Write something about dogs")
2. **Missing context** (the model doesn't know what you know)
3. **Missing format instructions** (you wanted JSON, got an essay)
4. **Ambiguous or conflicting** instructions
5. **Asking for facts the model can't know**

#### Quick self-check (answer in your head or in notes)

1. Why does a chatbot "forget" if you don't resend history?
2. Which costs more, input or output tokens?
3. What temperature would you use for an invoice-to-JSON extractor?

#### Setup (30 minutes)

1. Check Node with `node -v`. You want v20 or higher.
2. Go to **aistudio.google.com**, sign in, and click **Get API key** to create a key.
3. In AI Studio's model list, pick a stable **Flash** model and copy its exact name. Examples you may see are `gemini-2.5-flash` or newer. Use whatever AI Studio shows.
4. Create the project:

bash

```bash
mkdir ai-week1-gemini
cd ai-week1-gemini
npm init -y
npm install @google/genai
git init
```

5. In `package.json`, add `"type": "module",`.
6. Create `.env`:

```
GEMINI_API_KEY=your-key-here
MODEL=paste-exact-model-name-here
```

7. Create `.gitignore`:

```
node_modules
.env
```

Never commit `.env`.

#### Build: first API call (45 minutes)

Create `index.js`:

js

```js
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const response = await ai.models.generateContent({
  model: process.env.MODEL,
  contents: "Explain what a token is in an LLM, in 3 short sentences.",
  config: {
    maxOutputTokens: 500,
  },
});

console.log("REPLY:\n", response.text);
console.log("\nFINISH REASON:", response.candidates?.[0]?.finishReason);
console.log("USAGE:", response.usageMetadata);
```

Run it:

bash

```bash
node --env-file=.env index.js
```

**What to look at:**

- `response.text` is the answer.
- `finishReason` is `STOP` when the model finished normally, and `MAX_TOKENS` when it was cut off.
- `usageMetadata` has `promptTokenCount` (input), `candidatesTokenCount` (output), and possibly `thoughtsTokenCount` (hidden thinking). Thinking tokens are billed as output on paid plans.

Commit: `git add . && git commit -m "Day 1: first Gemini call"`

#### Experiments (60 to 75 minutes)

Record observations in `notes.md`.

**Experiment 1: max tokens cutoff (with a thinking trap).**  
Set `maxOutputTokens: 20` and run it. Two outcomes are possible:

- The text is cut off and `finishReason` is `MAX_TOKENS`.
- The text is empty or very short because thinking tokens used up the budget. Check `thoughtsTokenCount` in the usage.

If you see the second outcome, you've learned something many developers hit. To fix it, disable thinking for simple tasks:

js

```js
config: { maxOutputTokens: 20, thinkingConfig: { thinkingBudget: 0 } }
```

Some models don't allow a budget of 0 or use a different thinking setting. If you get an error, remove that line and just raise `maxOutputTokens`. Record what your model did.

**Experiment 2: system prompt changes behavior.**

js

```js
config: {
  systemInstruction: "You are a sarcastic senior developer. Answer in at most 2 sentences.",
  maxOutputTokens: 500,
},
```

Ask "What is a REST API?" with each of these system prompts:

- `"You are a patient teacher explaining to a 10-year-old."`
- `"Answer only in Hinglish."`
- `"Answer only with valid JSON: {\"definition\": string, \"example\": string}"`

**Experiment 3: temperature.**  
Add `temperature: 0` inside `config` and run this 3 times: `"Give me one creative name for a coffee shop."` Then use `temperature: 1` and run it 3 times. Compare variety.

**Experiment 4: no memory.**

js

```js
const r1 = await ai.models.generateContent({
  model: process.env.MODEL,
  contents: "My name is Rahul and I love cricket. Remember that.",
});
console.log("Call 1:", r1.text);

const r2 = await ai.models.generateContent({
  model: process.env.MODEL,
  contents: "What is my name and what do I love?",
});
console.log("Call 2:", r2.text);
```

The model doesn't know. Now send history in the second call. Note that the role is `model`, not `assistant`:

js

```js
contents: [
  { role: "user", parts: [{ text: "My name is Rahul and I love cricket. Remember that." }] },
  { role: "model", parts: [{ text: r1.text }] },
  { role: "user", parts: [{ text: "What is my name and what do I love?" }] },
],
```

This is the mechanism behind every chatbot, and the core of Project 1.

**Experiment 5: hallucination.**  
Ask: `"Summarize the research paper 'Quantum Banana Networks for Cricket Prediction' by Dr. Ramesh Iyer, 2019."` Then repeat with `systemInstruction: "If you are not sure something exists, say you don't know. Never invent facts."` and compare.

**Experiment 6: cost calculation.**  
The free tier costs $0, but you still need to understand paid cost, because production apps use it. Find your model's paid price per million input and output tokens on the Gemini pricing page, then:

js

```js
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
```

Those prices are placeholders, so replace them with the real ones.

**Experiment 7 (new): English vs Hindi token cost.**

js

```js
const en = await ai.models.countTokens({
  model: process.env.MODEL,
  contents: "I love playing cricket with my friends on Sunday.",
});
const hi = await ai.models.countTokens({
  model: process.env.MODEL,
  contents: "मुझे रविवार को अपने दोस्तों के साथ क्रिकेट खेलना पसंद है।",
});
console.log("English:", en.totalTokens, "Hindi:", hi.totalTokens);
```

The two sentences mean the same thing, so compare the counts. Gemini's tokenizer may handle Hindi better than others, so note what you find.

#### Wrap-up

Write `notes.md` in your own words covering:

1. What tokens are and why they matter.
2. Why there is no memory, and how chats work around it.
3. What the system prompt changed.
4. Temperature 0 vs 1.
5. The hallucination result.
6. The thinking-token behavior you saw (new).

Final commit: `git add . && git commit -m "Day 1: experiments and notes"`

#### Checklist

- [ ] Node 20+
- [ ] Gemini key in `.env`, with `.env` in `.gitignore`
- [ ] First call works
- [ ] All 7 experiments done
- [ ] `notes.md` written
- [ ] Committed

#### Practice questions (unchanged except Q3)

1. A user's chat has 40 messages, and your app sends only the newest one each time. What problem appears, and how do you fix it?
2. Your extractor returns "Sure! Here is the JSON: {...}" and `JSON.parse` crashes. Name two fixes.
3. A reply ends mid-sentence. Which field do you check first (hint: the Gemini name), and what's the likely cause? Also, what else could cause a very short or empty reply on newer Gemini models?
4. 2,000 input tokens and 500 output tokens at $3/M input and $15/M output. What is the cost? Show the math.
5. Why use temperature near 0 for an invoice extractor but higher for a poem generator?
