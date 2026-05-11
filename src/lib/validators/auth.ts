import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(64),
});

export const registerSchema = credentialsSchema.extend({
  name: z.string().min(2).max(120).optional(),
});
