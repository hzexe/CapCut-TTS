import { Router } from 'express';
import { apiError, ErrorCode } from '@/lib/apiError';
import { sendOpenAiError } from '@/lib/openAiSpeech';
import capCutService from '@/services/CapCutService';
import audioRouter from '@/routes/v2/audio';
import { fallback } from '@/routes/v2/fallback';
import speakersRouter from '@/routes/v2/speakers';
import synthesizeRouter from '@/routes/v2/synthesize';

const v2Router = Router();

// v2（Web Session）は CapCut アカウント認証情報が必須。
// 未設定の場合は v1-only（匿名）モードとして v2 系を即座に 503 で拒否する
v2Router.use((req, res, next) => {
  if (capCutService.hasCredentials()) {
    next();
    return;
  }

  const message =
    'CapCut account credentials are not configured; use /v1 endpoints';

  if (req.path.startsWith('/audio')) {
    sendOpenAiError(res, 503, message);
    return;
  }

  next(apiError(ErrorCode.SERVICE_UNAVAILABLE, message));
});

v2Router.use('/speakers', speakersRouter);
v2Router.use('/synthesize', synthesizeRouter);
v2Router.use('/audio', audioRouter);
v2Router.use(fallback);

export default v2Router;
