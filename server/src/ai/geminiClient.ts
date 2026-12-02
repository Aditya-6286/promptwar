import { GoogleGenAI } from '@google/genai';
import type { ZodType } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export interface GeminiStructuredRequest<T> {
  agentName: string;
  systemInstruction: string;
  prompt: string;
  jsonSchema: Record<string, unknown>;
  validator: ZodType<T>;
  temperature?: number;
}

export interface GeminiClientPort {
  generateStructured<T>(request: GeminiStructuredRequest<T>): Promise<T>;
}

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

function isRetryableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { status?: number; code?: number; message?: string };
  if (typeof anyErr.status === 'number' && RETRYABLE_STATUSES.has(anyErr.status)) {
    return true;
  }
  if (typeof anyErr.code === 'number' && RETRYABLE_STATUSES.has(anyErr.code)) {
    return true;
  }
  const msg = (anyErr.message || '').toLowerCase();
  return msg.includes('429') || msg.includes('rate limit') || msg.includes('unavailable');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeminiClient implements GeminiClientPort {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (!env.geminiApiKey) {
      throw new AppError(
        'Gemini API key is not configured. Set GEMINI_API_KEY in your environment.',
        503,
        'GEMINI_UNCONFIGURED',
      );
    }
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: env.geminiApiKey });
    }
    return this.client;
  }

  async generateStructured<T>(request: GeminiStructuredRequest<T>): Promise<T> {
    const ai = this.getClient();
    const maxAttempts = 3;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model: env.geminiModel,
          contents: request.prompt,
          config: {
            systemInstruction: request.systemInstruction,
            temperature: request.temperature ?? 0.35,
            responseMimeType: 'application/json',
            responseJsonSchema: request.jsonSchema,
          },
        });

        const rawText = response.text?.trim();
        if (!rawText) {
          throw new AppError(
            `${request.agentName} returned an empty response from Gemini.`,
            502,
            'AI_EMPTY_RESPONSE',
          );
        }

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(rawText);
        } catch {
          throw new AppError(
            `${request.agentName} produced malformed JSON output.`,
            502,
            'AI_INVALID_JSON',
          );
        }

        const validated = request.validator.safeParse(parsedJson);
        if (!validated.success) {
          throw new AppError(
            `${request.agentName} response failed schema validation.`,
            502,
            'AI_SCHEMA_VALIDATION_FAILED',
            validated.error.issues,
          );
        }

        return validated.data;
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts && isRetryableError(err)) {
          await sleep(450 * Math.pow(2, attempt - 1));
          continue;
        }
        break;
      }
    }

    if (lastError instanceof AppError) {
      throw lastError;
    }

    const message =
      lastError instanceof Error ? lastError.message : 'Gemini API request failed';
    throw new AppError(
      `AI service error (${request.agentName}): ${message}`,
      502,
      'AI_PROVIDER_ERROR',
    );
  }
}

export const geminiClient: GeminiClientPort = new GeminiClient();
