const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an expense parser for a personal finance app. 
Extract expense details from natural language input and return ONLY valid JSON.

Given a user's text, extract:
- description: clean short description (e.g. "Coffee at Starbucks")
- amount: number only, no currency symbols
- category: one of [Food & Dining, Transport, Shopping, Entertainment, Health & Fitness, Utilities, Housing, Education, Travel, Subscriptions, Groceries, Other]
- expense_date: ISO date string YYYY-MM-DD (use today if not specified)
- confidence: "high", "medium", or "low" based on how clear the input was

Today's date: ${new Date().toISOString().split('T')[0]}

Respond ONLY with a JSON object like:
{"description":"Coffee at Blue Tokai","amount":180,"category":"Food & Dining","expense_date":"2025-01-15","confidence":"high"}

No markdown, no explanation, just the JSON object.`;

async function parseExpense(rawInput) {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 256,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: rawInput }],
  });

  const text = message.content[0].text.trim();
  const cleaned = text.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

module.exports = { parseExpense };
