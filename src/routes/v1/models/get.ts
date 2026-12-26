import type { Request, Response } from 'express';
import env from '@/configs/env';
import { capCutLegacySpeakers } from '@/models/capcutLegacySpeakers';
import {
  parseLanguageFilter,
  speakerLanguageMatches,
} from '@/lib/speechLanguage';

/**
 * ### get
 * `/v1/models` を処理する
 *
 * @param req - Express リクエスト
 * @param res - Express レスポンス
 */
export const get = async (req: Request, res: Response): Promise<void> => {
  void req;

  const languageFilter = parseLanguageFilter(env.CAPCUT_VOICE_LANGUAGES);

  res.status(200).json(
    capCutLegacySpeakers
      .filter((model) =>
        speakerLanguageMatches(model.language, languageFilter)
      )
      .map((model) => ({
        id: model.id,
        name: model.title,
        description: model.description,
        language: model.language,
        type: model.type,
      }))
  );
};
