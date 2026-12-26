import { Router } from 'express';
import { openAiAuth } from '@/middleware/openAiAuth';
import { capCutLegacySpeakers } from '@/models/capcutLegacySpeakers';
import { sendOpenAiAudio, sendOpenAiError } from '@/lib/openAiSpeech';
import { OpenAiSpeechBodySchema } from '@/schemas/openAiSpeech';
import legacyCapCutService from '@/services/LegacyCapCutService';
import logger from '@/services/logger';

const audioRouter = Router();
audioRouter.use(openAiAuth);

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
  const requestedVoice = body.voice ?? '0';
  const voiceIndex = /^\d+$/.test(requestedVoice)
    ? Number(requestedVoice)
    : capCutLegacySpeakers.findIndex((speaker) => speaker.id === requestedVoice);

  if (!Number.isInteger(voiceIndex) || !capCutLegacySpeakers[voiceIndex]) {
    sendOpenAiError(
      res,
      400,
      `Unknown Legacy voice '${requestedVoice}'. Use a voice index (0-${capCutLegacySpeakers.length - 1}) or a voice ID.`,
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
