import type { Response } from 'express';
import type { AudioResult, AudioStreamResult } from '@/types/capcut';

export const sendOpenAiError = (
  res: Response,
  status: number,
  message: string,
  param?: string
): void => {
  res.status(status).json({
    error: {
      message,
      type:
        status === 400
          ? 'invalid_request_error'
          : status === 401
            ? 'authentication_error'
            : 'server_error',
      param: param ?? null,
      code:
        status === 400
          ? 'invalid_request'
          : status === 401
            ? 'invalid_api_key'
            : 'upstream_error',
    },
  });
};

/** Return CapCut audio as an OpenAI-compatible MP3 response. */
export const sendOpenAiAudio = (
  res: Response,
  audio: AudioResult | AudioStreamResult
): void => {
  res.type('audio/mpeg');
  res.setHeader('Content-Disposition', 'attachment; filename="speech.mp3"');

  if ('buffer' in audio) {
    res.setHeader('Content-Length', audio.buffer.byteLength);
    res.status(200).end(audio.buffer);
    return;
  }

  if (audio.contentLength) {
    res.setHeader('Content-Length', audio.contentLength);
  }

  audio.stream.on('error', (error) => {
    if (!res.headersSent) {
      sendOpenAiError(res, 502, 'TTS audio stream failed');
      return;
    }

    res.destroy(error);
  });

  res.on('close', () => {
    if (!audio.stream.destroyed) {
      audio.stream.destroy();
    }
  });

  res.status(200);
  audio.stream.pipe(res);
};
