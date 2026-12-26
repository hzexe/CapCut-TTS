import { Router } from 'express';
import env from '@/configs/env';
import { openAiAuth } from '@/middleware/openAiAuth';
import { sendOpenAiAudio, sendOpenAiError } from '@/lib/openAiSpeech';
import { containsChinese, normalizeLanguageAlias } from '@/lib/speechLanguage';
import { OpenAiSpeechBodySchema } from '@/schemas/openAiSpeech';
import capCutService from '@/services/CapCutService';
import type { SpeakerInfo } from '@/types/capcut';
import logger from '@/services/logger';

const audioRouter = Router();
audioRouter.use(openAiAuth);

const findSpeakerByVoiceId = (
  speakers: SpeakerInfo[],
  requestedVoice: string
): SpeakerInfo | undefined =>
  speakers.find((speaker) =>
    [speaker.id, speaker.speaker, speaker.resourceId, speaker.name].some(
      (value) => value?.toLowerCase() === requestedVoice.toLowerCase()
    )
  );

const findSpeakerByLanguage = (
  speakers: SpeakerInfo[],
  language: string
): SpeakerInfo | undefined =>
  speakers.find((speaker) =>
    (speaker.language ?? '').toLowerCase().startsWith(language)
  );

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
    const isAutoVoice =
      requestedVoice === undefined ||
      requestedVoice === 'auto' ||
      requestedVoice === 'default';
    const languageAlias = normalizeLanguageAlias(requestedVoice);

    let selectedSpeaker: SpeakerInfo | undefined;
    if (isAutoVoice) {
      if (containsChinese(body.input)) {
        selectedSpeaker = findSpeakerByLanguage(speakers, 'zh');
        if (!selectedSpeaker && speakers.length > 0) {
          logger.warn(
            'Chinese input requested but the current CapCut Web Session voice catalog has no Chinese voice. Falling back to the default voice. Use /v1/audio/speech for Chinese.'
          );
        }
      }
      selectedSpeaker = selectedSpeaker ?? speakers[0];
    } else if (languageAlias) {
      selectedSpeaker = findSpeakerByLanguage(speakers, languageAlias);
    } else {
      selectedSpeaker = findSpeakerByVoiceId(speakers, requestedVoice);
    }

    if (!selectedSpeaker) {
      if (languageAlias) {
        sendOpenAiError(
          res,
          400,
          `No Web Session voice is available for language '${requestedVoice}'. The current CapCut voice catalog has no matching voice; use /v1/audio/speech for Chinese or an ID from GET /v2/speakers.`,
          'voice'
        );
        return;
      }

      sendOpenAiError(
        res,
        isAutoVoice ? 503 : 400,
        isAutoVoice
          ? env.CAPCUT_VOICE_LANGUAGES?.trim()
            ? `No Web Session voice matches the configured voice language filter (${env.CAPCUT_VOICE_LANGUAGES}). Use /v1/audio/speech for Chinese or adjust CAPCUT_VOICE_LANGUAGES.`
            : 'No Web Session voices are currently available'
          : `Unknown Web Session voice '${requestedVoice}'. Use an ID from GET /v2/speakers.`,
        isAutoVoice ? undefined : 'voice'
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
