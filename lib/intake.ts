import { z } from 'zod';
import { inferredKeys, lineSchema, models, type Line } from './engine';

// What the LLM returns. `inferred` is not requested: finalizeIntake() works it out from the text.
// `model` is a free string on purpose. The LLM sometimes makes up an ID such as "gemini-4-flash", and with an enum
// Groq answers HTTP 400 instead of picking a listed one. finalizeIntake() maps unknown IDs onto the catalog.
export const extractionSchema = z.object({
  lines: z.array(lineSchema.extend({ model: z.string().min(1).max(100) })).min(1).max(12),
}).strict();

type Field = keyof Line;
type Quantity = { value: number; percent: boolean; before: string; after: string };

const multipliers: Record<string, number> = {
  k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, m: 1e6, mn: 1e6, million: 1e6, crore: 1e7, crores: 1e7, b: 1e9, billion: 1e9,
};

// Numbers in the text with the words around them, up to the next number or clause boundary.
function quantities(text: string): Quantity[] {
  const pattern = /(?<![\w.-])(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakhs?|mn?|million|crores?|b|billion)?(?![\w-])\s*(%|percent)?/g;
  const matches = [...text.matchAll(pattern)];
  return matches.map((match, index) => {
    const end = match.index + match[0].length;
    const previous = index ? matches[index - 1].index + matches[index - 1][0].length : 0;
    return {
      value: Math.round(Number(match[1].replaceAll(',', '')) * (multipliers[match[2]] ?? 1) * 1e6) / 1e6,
      percent: Boolean(match[3]),
      before: text.slice(previous, match.index).split(/[,;.\n]/).at(-1)!,
      after: text.slice(end, matches[index + 1]?.index).split(/[,;.\n]/)[0],
    };
  });
}

// Things that take several LLM calls each, such as "booking" in "15 tool calls per booking". Their count is not the request count.
const multiCallUnits = (text: string) =>
  [...text.matchAll(/\b(?:calls|requests|steps|turns|messages|prompts)\s+(?:per|an?|each|for (?:each|every))\s+([a-z]+)/g)]
    .map(match => match[1])
    .filter(unit => !/^(?:second|minute|hour|day|week|month|year)$/.test(unit));

// Which field a number describes, or undefined when the text does not make it clear.
function fieldOf({ percent, before, after }: Quantity, units: string[]): Field | undefined {
  const near = before.slice(-40) + ' ' + after.slice(0, 40);
  if (percent) {
    if (/batch|overnight|nightly|offline/.test(near)) return 'batch';
    return /cache|prefix|shared|repeat|system prompt/.test(near) ? 'prefix' : undefined;
  }
  const direction = /^\s*(?:tokens?\s*)?(in|out)(?:put)?\b/.exec(after)?.[1];
  if (direction) return direction === 'out' ? 'output' : 'input';
  if (/^\s*(?:[a-z]+\s+)?tokens?\b/.test(after)) return /output|answer|repl(?:y|ies)|response|completion/.test(near) ? 'output' : 'input';
  if (units.some(unit => new RegExp(`^\\s*${unit}s?\\b`).test(after))) return undefined;
  // Daily and weekly volumes are converted with an assumed month length, so they stay marked for review.
  return /\b(?:day|daily|week|weekly|hour|hourly)\b/.test(near) ? undefined : 'requests';
}

const sizeWords: [provider: string, words: RegExp, tier: number][] = [
  ['Google', /\bgemini[\w.\s-]{0,12}?\bflash\b/, 1],
  ['Google', /\bgemini[\w.\s-]{0,12}?\b(?:pro|ultra)\b/, 3],
  ['Anthropic', /\bhaiku\b/, 1],
  ['Anthropic', /\bsonnet\b/, 2],
  ['Anthropic', /\bopus\b/, 3],
];

const names = (text: string, id: string) =>
  new RegExp(`(?<![\\w.-])${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\.\\d)`).test(text);

const providerWords: [provider: string, words: RegExp][] = [
  ['OpenAI', /\bopenai\b(?!\/)|\bgpt\b(?!-oss)/],
  ['Anthropic', /\b(?:anthropic|claude|haiku|sonnet|opus)\b/],
  ['Google', /\bgemini\b/],
  ['Mistral', /\bmistral\b/],
  ['DeepSeek', /\bdeepseek\b/],
  ['Groq', /\b(?:groq|gpt-oss|qwen|llama)\b/],
];

const providersIn = (text: string) => providerWords.filter(([, words]) => words.test(text)).map(([provider]) => provider);
const sizesIn = (text: string, provider: string) =>
  [...new Set(sizeWords.filter(([owner, words]) => owner === provider && words.test(text)).map(([, , tier]) => tier))];
// The provider's current model closest to a tier. DeepSeek and Groq do not have one in every tier.
const pick = (provider: string, tier: number) => models
  .filter(model => model.provider === provider && !model.legacy)
  .sort((a, b) => Math.abs(a.tier - tier) - Math.abs(b.tier - tier))[0];

// The catalog entry for an ID, or the closest match on provider and size for an ID the LLM made up.
function resolve(id: string) {
  const known = models.find(model => model.id === id);
  if (known) return known;
  const provider = providersIn(id.toLowerCase())[0] ?? 'OpenAI';
  return pick(provider, sizesIn(id.toLowerCase(), provider)[0] ?? 3);
}

// Corrects a model whose provider or size contradicts the user's words, and only when the wording is unambiguous.
function correctModel(text: string, lines: Line[], line: Line) {
  const chosen = resolve(line.model);
  if (names(text, chosen.id)) return chosen.id;
  const named = providersIn(text);
  const provider = named.length === 1 ? named[0] : chosen.provider;
  const providerOf = (item: Line) => named.length === 1 ? provider : resolve(item.model).provider;
  const sizes = sizesIn(text, provider);
  // With several workloads on one provider, the text does not say which one a size word describes.
  const only = lines.filter(item => providerOf(item) === provider).length === 1;
  const tier = only && sizes.length === 1 ? sizes[0] : chosen.tier;
  if (provider === chosen.provider && tier === chosen.tier) return chosen.id;
  return pick(provider, tier).id;
}

export function finalizeIntake(description: string, extracted: Line[]) {
  const text = description.toLowerCase();
  const units = multiCallUnits(text);
  const found = quantities(text).map(quantity => ({ value: quantity.value, field: fieldOf(quantity, units) }));
  const lines = extracted.map(line => ({ ...line, model: correctModel(text, extracted, line) }));

  const stated = (line: Line, field: Field) => {
    const value = line[field];
    if (field === 'model') return names(text, line.model);
    if (typeof value === 'string') return names(text, value.toLowerCase());
    // One mention cannot vouch for two workloads that share the same number.
    const mentions = found.filter(quantity => quantity.field === field && quantity.value === value).length;
    return mentions > 0 && mentions >= lines.filter(other => other[field] === value).length;
  };

  return { lines: lines.map(line => ({ ...line, inferred: inferredKeys.filter(field => !stated(line, field)) })) };
}
