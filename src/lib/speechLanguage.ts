/**
 * Language helpers for OpenAI-compatible speech requests.
 */

const CJK_PATTERN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

/** True when the text contains any CJK (Chinese) ideographs. */
export const containsChinese = (text: string): boolean => CJK_PATTERN.test(text);

/**
 * Normalise a spoken language alias such as "zh", "zh-CN" or "中文" to
 * a short language code. Returns null when the value is not a language alias.
 */
export const normalizeLanguageAlias = (value?: string): string | null => {
  if (!value) {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  if (
    [
      'zh',
      'zh-cn',
      'zh_cn',
      'zh-hans',
      'cn',
      'chinese',
      'mandarin',
      '中文',
      '普通话',
    ].includes(normalized)
  ) {
    return 'zh';
  }

  if (['ja', 'jp', 'japanese', '日本語', '日语'].includes(normalized)) {
    return 'ja';
  }

  if (['en', 'en-us', 'en_us', 'english', '英语'].includes(normalized)) {
    return 'en';
  }

  return null;
};

/** Map short prefixes used by CapCut speaker ids to ISO-like codes. */
const canonicalLanguageAliases: Record<string, string> = {
  jp: 'ja',
  cn: 'zh',
};

const canonicalLanguage = (value: string): string => {
  const normalized = value.trim().toLowerCase();
  return canonicalLanguageAliases[normalized] ?? normalized;
};

/**
 * Parse `CAPCUT_VOICE_LANGUAGES` (e.g. "zh" or "zh,ja") into a canonical
 * language allow-list. An empty result means "no filter".
 */
export const parseLanguageFilter = (raw?: string | null): string[] => {
  if (!raw) {
    return [];
  }

  return Array.from(
    new Set(
      raw
        .split(/[,\s]+/)
        .map((value) => canonicalLanguage(normalizeLanguageAlias(value) ?? value))
        .filter(Boolean)
    )
  );
};

/** True when `language` is allowed by the configured language allow-list. */
export const speakerLanguageMatches = (
  language: string | undefined,
  filter: string[]
): boolean => {
  if (filter.length === 0) {
    return true;
  }

  const candidate = canonicalLanguage(language ?? '');
  if (!candidate) {
    return false;
  }

  return filter.some(
    (code) =>
      candidate === code ||
      candidate.startsWith(`${code}-`) ||
      candidate.startsWith(`${code}_`)
  );
};
