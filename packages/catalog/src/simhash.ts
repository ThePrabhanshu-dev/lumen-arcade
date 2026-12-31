import { parse as parseYaml } from 'yaml';

export interface SimilarityMatch<T> {
  item: T;
  similarity: number;
  distance: number;
}

const BITS = 128n;
const HALF_BITS = 64n;
const HEX_LENGTH = 32;
const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const MASK_64 = 0xffffffffffffffffn;

const NARRATIVE_FIELDS = [
  'title',
  'pitch',
  'playerVerb',
  'coreLoop',
  'winCondition',
  'scoring',
  'uniqueMechanic',
  'theme',
  'firstMinuteHook',
] as const;

function hash64(value: string): bigint {
  let hash = FNV_OFFSET;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * FNV_PRIME) & MASK_64;
  }
  return hash;
}

/** Lowercase, strip punctuation, collapse whitespace. */
export function normalizeSpecification(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 128-bit SimHash over word unigrams and trigrams. Two independent 64-bit hashes per feature
 * give a sharper separation than a single 64-bit fingerprint for short specifications.
 */
export function simHash(text: string): string {
  const normalized = normalizeSpecification(text);
  if (normalized.length === 0) return '0'.repeat(HEX_LENGTH);
  const words = normalized.split(' ');
  const features: string[] = [...words];
  for (let index = 0; index + 2 < words.length; index += 1) {
    features.push(`${words[index]} ${words[index + 1]} ${words[index + 2]}`);
  }
  const vector = new Array<number>(Number(BITS)).fill(0);
  for (const feature of features) {
    const low = hash64(feature);
    const high = hash64(`lumen-128:${feature}`);
    for (let bit = 0; bit < Number(HALF_BITS); bit += 1) {
      vector[bit] = (vector[bit] ?? 0) + (((low >> BigInt(bit)) & 1n) === 1n ? 1 : -1);
      const upper = bit + Number(HALF_BITS);
      vector[upper] = (vector[upper] ?? 0) + (((high >> BigInt(bit)) & 1n) === 1n ? 1 : -1);
    }
  }
  let result = 0n;
  for (let bit = 0; bit < Number(BITS); bit += 1) {
    if ((vector[bit] ?? 0) > 0) result |= 1n << BigInt(bit);
  }
  return result.toString(16).padStart(HEX_LENGTH, '0');
}

function narrativeValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(narrativeValue).join(' ');
  return '';
}

/**
 * Extract the distinctive narrative of a spec.yaml: pitch, loop, scoring, win/fail rules,
 * unique mechanic, theme, and the ten difficulty changes. Shared template sections such as
 * controls boilerplate, accessibility checklists, GPU budgets, and licence notes are excluded
 * so that unrelated games built from the same template do not look alike.
 */
export function specificationNarrative(specYaml: string): string {
  try {
    const parsed: unknown = parseYaml(specYaml);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return specYaml;
    }
    const record = parsed as Record<string, unknown>;
    const parts: string[] = [];
    for (const field of NARRATIVE_FIELDS) {
      const value = narrativeValue(record[field]);
      if (value) parts.push(value);
    }
    if (Array.isArray(record.difficultyCurve)) {
      for (const level of record.difficultyCurve) {
        if (level !== null && typeof level === 'object' && !Array.isArray(level)) {
          parts.push(narrativeValue((level as Record<string, unknown>).change));
        }
      }
    }
    return parts.join(' ');
  } catch {
    return specYaml;
  }
}

/** Originality hash used in game.json: SimHash of the normalized specification narrative. */
export function simHashSpecification(specYaml: string): string {
  return simHash(specificationNarrative(specYaml));
}

export function hammingDistance(firstHex: string, secondHex: string): number {
  let value = BigInt.asUintN(Number(BITS), BigInt(`0x${firstHex}`) ^ BigInt(`0x${secondHex}`));
  let distance = 0;
  while (value !== 0n) {
    distance += Number(value & 1n);
    value >>= 1n;
  }
  return distance;
}

/** Similarity in [0, 1]. 1 means identical. */
export function similarity(firstHex: string, secondHex: string): number {
  return 1 - hammingDistance(firstHex, secondHex) / Number(BITS);
}

/** Return candidates at or above the threshold, most similar first. */
export function findSimilar<T>(
  targetHash: string,
  candidates: readonly { item: T; hash: string }[],
  threshold = 0.85,
): SimilarityMatch<T>[] {
  const matches: SimilarityMatch<T>[] = [];
  for (const candidate of candidates) {
    const value = similarity(targetHash, candidate.hash);
    if (value >= threshold) {
      matches.push({
        item: candidate.item,
        similarity: value,
        distance: hammingDistance(targetHash, candidate.hash),
      });
    }
  }
  return matches.sort((a, b) => b.similarity - a.similarity);
}
