"use server";

import { requireRole } from "@/lib/auth/authorization";
import { writeAuditLog } from "@/lib/security/audit-log";
import { getServerActionContext } from "@/lib/security/request-context";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  aiGenerationInputSchema,
  type AiGenerationInput,
} from "@/lib/validators/ai";
import { generateArticleWithAi } from "@/lib/ai/generate-article";

export async function generateArticleAction(input: AiGenerationInput) {
  const context = await getServerActionContext();
  let userId = "";
  let userEmail = "";

  try {
    const user = await requireRole(["admin", "editor"]);
    userId = user.id;
    userEmail = user.email ?? "";
  } catch {
    await writeAuditLog({
      event: "ai.generate_article",
      status: "failure",
      context,
      metadata: { reason: "forbidden" },
    });
    return {
      ok: false as const,
      error: "Not enough permissions.",
    };
  }

  const rateLimit = checkRateLimit({
    key: `ai:${userId}`,
    limit: 8,
    windowMs: 60 * 1000,
  });

  if (!rateLimit.allowed) {
    await writeAuditLog({
      event: "ai.generate_article",
      status: "rate_limited",
      context,
      actorId: userId,
      actorEmail: userEmail,
      metadata: { retryAfterMs: rateLimit.retryAfterMs },
    });
    return {
      ok: false as const,
      error: "Rate limit exceeded. Try again in a minute.",
    };
  }

  const parsed = aiGenerationInputSchema.safeParse(input);

  if (!parsed.success) {
    await writeAuditLog({
      event: "ai.generate_article",
      status: "failure",
      context,
      actorId: userId,
      actorEmail: userEmail,
      metadata: { reason: "validation_failed" },
    });
    return {
      ok: false as const,
      error: "Invalid AI input.",
    };
  }

  try {
    const data = await generateArticleWithAi(parsed.data);

    await writeAuditLog({
      event: "ai.generate_article",
      status: "success",
      context,
      actorId: userId,
      actorEmail: userEmail,
      metadata: {
        topic: parsed.data.topic,
        desiredLength: parsed.data.desiredLength,
      },
    });

    return {
      ok: true as const,
      data,
    };
  } catch (error) {
    await writeAuditLog({
      event: "ai.generate_article",
      status: "failure",
      context,
      actorId: userId,
      actorEmail: userEmail,
      metadata: {
        reason: error instanceof Error ? error.message : "unknown_error",
      },
    });

    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "AI generation failed unexpectedly.",
    };
  }
}
