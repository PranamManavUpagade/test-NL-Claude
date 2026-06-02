import { generateText } from '../gemini/client.js';
import { saveTrace } from './traceStore.js';
import { buildCombinedPrompt, parseJsonResponse, EvaluationContext } from './prompt.js';

interface DimensionResult<T> {
  trace_id: string;
  raw: string;
  payload: T;
}

export type VerdictPayload = {
  trust_level: 'low' | 'medium' | 'high';
  action: 'use' | 'revise' | 'discard';
  rationale: string;
  created_at?: string;
};

export interface EvaluationPackage {
  evaluation_id: string;
  status: 'complete';
  model: string;
  created_at: string;
  trace_ids: string[];
  verdict?: VerdictPayload;
  dimensions: {
    correctness: { claims: string[]; warnings: string[]; trace_id: string };
    completeness: { gaps: string[]; risks: string[]; trace_id: string };
    reasoning: { steps: string[]; weaknesses: string[]; trace_id: string };
    usefulness: { alignment: string; rationale: string; trace_id: string };
    uncertainty: { items: string[]; trace_id: string };
  };
}

function buildTraceRecord(dimension: string, prompt: string, raw: string) {
  return saveTrace({ dimension, prompt, raw_response: raw });
}

function getDummyPayload<T>(dimension: 'correctness' | 'completeness' | 'reasoning' | 'usefulness' | 'uncertainty'): T {
  switch (dimension) {
    case 'correctness':
      return {
        claims: ['The provided output appears to be a valid answer, but this is a dummy fallback.'],
        warnings: ['Unable to reach Gemini; using local fallback payload.'],
      } as unknown as T;
    case 'completeness':
      return {
        gaps: ['This is fallback content. No live Gemini evaluation was run.'],
        risks: ['No live AI evaluation due to quota or connectivity.'],
      } as unknown as T;
    case 'reasoning':
      return {
        steps: ['The system could not execute live reasoning due to backend limitations.'],
        weaknesses: ['Fallback mode is active; treat this output as a placeholder.'],
      } as unknown as T;
    case 'usefulness':
      return {
        alignment: 'medium',
        rationale: 'Live backend evaluation is unavailable, so this is a fallback response.',
      } as unknown as T;
    case 'uncertainty':
      return {
        items: ['The evaluation is using fallback content because the Gemini service was unavailable.'],
      } as unknown as T;
    default:
      return {} as T;
  }
}

export async function runEvaluation(context: EvaluationContext): Promise<EvaluationPackage> {
  const prompt = buildCombinedPrompt(context);

  let raw: string;
  let payload: any;

  try {
    raw = await generateText(prompt);
    payload = parseJsonResponse<any>(raw);
  } catch (error) {
    const useFallback = process.env.USE_DUMMY_EVALUATION === 'true' || process.env.NODE_ENV !== 'production';
    if (!useFallback) {
      throw error;
    }

    console.warn('Falling back to dummy evaluation payload:', error instanceof Error ? error.message : error);
    payload = {
      correctness: getDummyPayload('correctness'),
      completeness: getDummyPayload('completeness'),
      reasoning: getDummyPayload('reasoning'),
      usefulness: getDummyPayload('usefulness'),
      uncertainty: getDummyPayload('uncertainty'),
    };
    raw = JSON.stringify(payload);
  }

  // Ensure all dimension keys exist with correct shapes
  const correctnessPayload = {
    claims: payload?.correctness?.claims ?? [],
    warnings: payload?.correctness?.warnings ?? [],
  };
  const completenessPayload = {
    gaps: payload?.completeness?.gaps ?? [],
    risks: payload?.completeness?.risks ?? [],
  };
  const reasoningPayload = {
    steps: payload?.reasoning?.steps ?? [],
    weaknesses: payload?.reasoning?.weaknesses ?? [],
  };
  const usefulnessPayload = {
    alignment: payload?.usefulness?.alignment ?? 'medium',
    rationale: payload?.usefulness?.rationale ?? '',
  };
  const uncertaintyPayload = {
    items: payload?.uncertainty?.items ?? [],
  };

  // Build trace records for each dimension
  const correctnessTrace = buildTraceRecord('correctness', prompt, raw);
  const completenessTrace = buildTraceRecord('completeness', prompt, raw);
  const reasoningTrace = buildTraceRecord('reasoning', prompt, raw);
  const usefulnessTrace = buildTraceRecord('usefulness', prompt, raw);
  const uncertaintyTrace = buildTraceRecord('uncertainty', prompt, raw);

  return {
    evaluation_id: crypto.randomUUID(),
    status: 'complete',
    model: 'gemini-2.5-flash',
    created_at: new Date().toISOString(),
    trace_ids: [
      correctnessTrace.id,
      completenessTrace.id,
      reasoningTrace.id,
      usefulnessTrace.id,
      uncertaintyTrace.id,
    ],
    dimensions: {
      correctness: {
        ...correctnessPayload,
        trace_id: correctnessTrace.id,
      },
      completeness: {
        ...completenessPayload,
        trace_id: completenessTrace.id,
      },
      reasoning: {
        ...reasoningPayload,
        trace_id: reasoningTrace.id,
      },
      usefulness: {
        ...usefulnessPayload,
        trace_id: usefulnessTrace.id,
      },
      uncertainty: {
        ...uncertaintyPayload,
        trace_id: uncertaintyTrace.id,
      },
    },
  };
}
