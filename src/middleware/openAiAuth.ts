import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import env from '@/configs/env';
import { sendOpenAiError } from '@/lib/openAiSpeech';

/** Optional Bearer-token authentication for the OpenAI-compatible endpoints. */
export const openAiAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const expectedKey = env.OPENAI_API_KEY;
  if (!expectedKey) {
    next();
    return;
  }

  const authorization = req.header('authorization') ?? '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  const providedKey = match?.[1] ?? '';
  const expected = Buffer.from(expectedKey);
  const provided = Buffer.from(providedKey);

  if (
    !match ||
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    sendOpenAiError(res, 401, 'Invalid or missing API key');
    return;
  }

  next();
};
