import { Router } from 'express';
import { openAiAuth } from '@/middleware/openAiAuth';
import { sendOpenAiAudio, sendOpenAiError } from '@/lib/openAiSpeech';
import { OpenAiSpeechBodySchema } from '@/schemas/openAiSpeech';
import capCutService from '@/services/CapCutService';
import logger from '@/services/logger';

const audioRouter = Router();
audioRouter.use(openAiAuth);

/** OpenAI-compatible Web Session TTS: POST /v2/audio/speech */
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

  try {
    const speakers = await capCutService.listSpeakers();
    const requestedVoice = body.voice;
    const selectedSpeaker = requestedVoice
      ? speakers.find((speaker) =>
          [speaker.id, speaker.speaker, speaker.resourceId, speaker.name].some(
            (value) => value?.toLowerCase() === requestedVoice.toLowerCase()
          )
        )
      : speakers[0];

    if (!selectedSpeaker) {
      sendOpenAiError(
        res,
        requestedVoice ? 400 : 503,
        requestedVoice
          ? `Unknown Web Session voice '${requestedVoice}'. Use an ID from GET /v2/speakers.`
          : 'No Web Session voices are currently available',
        requestedVoice ? 'voice' : undefined
      );
      return;
    }

    const options = {
      text: body.input,
      type: 0,
      speaker: selectedSpeaker.speaker ?? selectedSpeaker.id,
      pitch: 10,
      speed: Math.round(body.speed * 10),
      volume: 10,
    };

    const audio = body.stream
      ? await capCutService.synthesizeStream(options)
      : await capCutService.synthesizeBuffer(options);
    sendOpenAiAudio(res, audio);
  } catch (error) {
    logger.error('OpenAI-compatible Web Session TTS request failed', error);
    sendOpenAiError(res, 502, 'Web Session TTS synthesis failed');
  }
});

export default audioRouter;
