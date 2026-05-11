import { z } from "zod";

export const aiGenerationInputSchema = z.object({
  topic: z.string().min(5).max(160),
  keywords: z.string().max(220).optional().default(""),
  desiredLength: z.enum(["short", "medium", "long"]),
  tone: z.enum([
    "professional",
    "friendly",
    "authoritative",
    "conversational",
    "technical",
  ]),
  audience: z.string().max(160).optional().default(""),
});

export const aiGenerationOutputSchema = z.object({
  title: z.string().min(10).max(160),
  metaDescription: z.string().min(150).max(160),
  slug: z.string().min(3).max(180),
  articleMarkdown: z.string().min(500),
  tags: z.array(z.string().min(2)).min(10).max(15),
  imageQuery: z.string().min(3).max(120),
});

export type AiGenerationInput = z.infer<typeof aiGenerationInputSchema>;
export type AiGenerationOutput = z.infer<typeof aiGenerationOutputSchema>;
