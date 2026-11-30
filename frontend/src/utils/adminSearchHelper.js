/**
 * Flexible search helper for Admin Content & Form Submissions.
 * Supports:
 *  - Full URLs (extracts slug from path, e.g. https://.../content/my-slug -> my-slug)
 *  - Slugs with dashes (my-landing-page-slug)
 *  - Headings / Titles with spaces & symbols (Medical & Practice... | Software Advice)
 *  - Partial multi-word queries in any order
 *  - IDs and grouped table codes (1010, 1050, form_submissions_553)
 */
const normalizeForSearch = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[’‘`']/g, '')
    .replace(/https?:\/\/[^/]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const extractSlugFromUrl = (rawQuery) => {
  const trimmed = String(rawQuery || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('/')) {
    const cleanPath = trimmed.split('?')[0].split('#')[0].replace(/\/+$/, '');
    const segments = cleanPath.split('/').filter(Boolean);
    if (segments.length > 0) {
      return segments[segments.length - 1].toLowerCase();
    }
  }
  return '';
};

export const matchesSmartSearch = (rawQuery, fields) => {
  const trimmed = String(rawQuery || '').trim();
  if (!trimmed) return true;

  const qLower = trimmed.toLowerCase();
  const urlSlug = extractSlugFromUrl(trimmed);

  const combinedRaw = fields
    .filter((f) => f !== null && f !== undefined)
    .map((f) => String(f).toLowerCase())
    .join(' ');

  // 1. Direct substring match on raw query or extracted URL slug
  if (combinedRaw.includes(qLower)) return true;
  if (urlSlug && combinedRaw.includes(urlSlug)) return true;

  // 2. Normalized phrase / token match (handles dashes vs spaces, &, |, etc.)
  const normTarget = normalizeForSearch(combinedRaw);
  const normQuery = normalizeForSearch(urlSlug || trimmed);
  if (!normQuery) return true;
  if (normTarget.includes(normQuery)) return true;

  const STOP_WORDS = new Set(['and', 'or', 'the', 'for', 'of', 'in', 'to', 'a', 'an', 'content', 'lp', 'landing', 'page']);
  const tokens = normQuery.split(/\s+/).filter((t) => t && !STOP_WORDS.has(t));
  const checkTokens = tokens.length > 0 ? tokens : normQuery.split(/\s+/).filter(Boolean);

  return checkTokens.every((tok) => normTarget.includes(tok));
};
