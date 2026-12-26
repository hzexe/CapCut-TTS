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
