import { z } from 'zod';

export const AI_MAX_DESCRIPTION = 2000;

export const suggestRequestSchema = z.object({
  projectDescription: z
    .string()
    .trim()
    .min(1, 'Please describe your project')
    .max(AI_MAX_DESCRIPTION, `Description must be at most ${AI_MAX_DESCRIPTION} characters`),
  language: z.enum(['en', 'hi']).default('en'),
});

/** The part of the model's JSON that the page reads. Anything else it returns is dropped. */
export const suggestResponseSchema = z.object({
  context: z.string().optional(),
  suggestions: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().default(''),
        price: z.number().optional(),
        estimate_minutes: z.number().optional(),
      }),
    )
    .min(1)
    .max(30),
});

export type Suggestion = z.infer<typeof suggestResponseSchema>['suggestions'][number];
