import { Router } from 'express';
import { openAiAuth } from '@/middleware/openAiAuth';
import { capCutLegacySpeakers } from '@/models/capcutLegacySpeakers';
import { sendOpenAiAudio, sendOpenAiError } from '@/lib/openAiSpeech';
import { containsChinese, normalizeLanguageAlias } from '@/lib/speechLanguage';
import { OpenAiSpeechBodySchema } from '@/schemas/openAiSpeech';
import legacyCapCutService from '@/services/LegacyCapCutService';
import logger from '@/services/logger';

const audioRouter = Router();
audioRouter.use(openAiAuth);

const DEFAULT_LEGACY_VOICE = 0;

const findLegacyVoiceIndex = (selector: string): number => {
  if (/^\d+$/.test(selector)) {
    const index = Number(selector);
    return capCutLegacySpeakers[index] ? index : -1;
  }

  return capCutLegacySpeakers.findIndex((speaker) => speaker.id === selector);
};

const findLegacyVoiceByLanguage = (language: string): number =>
  capCutLegacySpeakers.findIndex((speaker) => speaker.language === language);

/** OpenAI-compatible Legacy TTS: POST /v1/audio/speech */
audioRouter.post('/speech', async (req, res) => {
  const validation = OpenAiSpeechBodySchema.safeParse(req.body);
  if (!validation.success) {
    const issue = validation.error.issues[0];
    sendOpenAiError(
      res,
      400,
      issue?.message ?? 'Invalid speech request',
      issue?.path.join('.')
    );
    return;
  }

  const body = validation.data;
  const requestedVoice = body.voice;
  const isAutoVoice =
    requestedVoice === undefined ||
    requestedVoice === 'auto' ||
    requestedVoice === 'default';
  const languageAlias = normalizeLanguageAlias(requestedVoice);

  let voiceIndex: number;
  if (isAutoVoice) {
    // 中文テキストは中国語（普通話）音色を既定にする
    voiceIndex = containsChinese(body.input)
      ? findLegacyVoiceByLanguage('zh')
      : DEFAULT_LEGACY_VOICE;
    if (voiceIndex < 0) {
      voiceIndex = DEFAULT_LEGACY_VOICE;
    }
  } else if (languageAlias) {
    voiceIndex = findLegacyVoiceByLanguage(languageAlias);
  } else {
    voiceIndex = findLegacyVoiceIndex(requestedVoice);
  }

  if (!Number.isInteger(voiceIndex) || voiceIndex < 0 || !capCutLegacySpeakers[voiceIndex]) {
    sendOpenAiError(
      res,
      400,
      `Unknown Legacy voice '${requestedVoice}'. Use a voice index (0-${capCutLegacySpeakers.length - 1}), a voice ID from GET /v1/models, or a language alias such as 'zh-CN'.`,
      'voice'
    );
    return;
  }

  const options = {
    text: body.input,
    type: voiceIndex,
    pitch: 10,
    speed: Math.round(body.speed * 10),
    volume: 10,
  };

  try {
    const audio = body.stream
      ? await legacyCapCutService.synthesizeStream(options)
      : await legacyCapCutService.synthesizeBuffer(options);
    sendOpenAiAudio(res, audio);
  } catch (error) {
    logger.error('OpenAI-compatible Legacy TTS request failed', error);
    sendOpenAiError(res, 502, 'Legacy TTS synthesis failed');
  }
});

export default audioRouter;
