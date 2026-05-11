import { z } from "zod";

export const articleStatusSchema = z.enum(["draft", "published"]);

export const articleInputSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(6).max(160),
  slug: z.string().min(3).max(180).optional(),
  metaTitle: z.string().min(6).max(160),
  metaDescription: z.string().min(120).max(180),
  excerpt: z.string().max(320).optional().default(""),
  content: z.unknown(),
  tags: z.array(z.string()).max(20),
  featuredImage: z.string().url().optional().or(z.literal("")),
  additionalImages: z.array(z.string().url()).max(10),
  status: articleStatusSchema,
  seoScore: z.number().min(0).max(100).nullable().optional(),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;
