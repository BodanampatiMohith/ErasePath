import { z } from 'zod';
import type { PiiType } from '@prisma/client';
import { env } from '../../config/env';
import type { Shape } from './shape';

const piiType = z.enum(['EMAIL', 'PHONE', 'NAME', 'ADDRESS', 'IDENTIFIER', 'FINANCIAL', 'HEALTH', 'OTHER', 'NON_PII']);
const responseSchema = z.object({
  predictions: z.array(z.object({ label: piiType, confidence: z.number().min(0).max(1) })),
});

export async function mlClassify(columns: { columnName: string; dataType: string; shape: Shape }[]): Promise<{ label: PiiType; confidence: number }[] | null> {
  try {
    const response = await fetch(`${env.ML_SERVICE_URL}/classify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ columns: columns.map((column) => ({
        column_name: column.columnName,
        data_type: column.dataType,
        shape: column.shape,
      })) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const parsed = responseSchema.safeParse(await response.json());
    if (!parsed.success || parsed.data.predictions.length !== columns.length) return null;
    return parsed.data.predictions;
  } catch {
    return null;
  }
}