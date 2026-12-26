import { z } from 'zod';

/**
 * OpenAI-compatible audio speech request.
 * CapCut currently supports MP3 output and playback speeds up to 2x.
 */
export const OpenAiSpeechBodySchema = z.object({
  model: z.string().trim().min(1, 'model is required'),
  input: z.string().trim().min(1, 'input is required'),
  voice: z.string().trim().min(1).optional(),
  response_format: z.enum(['mp3']).default('mp3'),
  speed: z.number().min(0.25).max(2).default(1),
  stream: z.boolean().default(false),
});

export type OpenAiSpeechBody = z.infer<typeof OpenAiSpeechBodySchema>;
