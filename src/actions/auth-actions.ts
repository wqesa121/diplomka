"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { signIn, signOut } from "@/auth";
import { writeAuditLog } from "@/lib/security/audit-log";
import { getServerActionContext } from "@/lib/security/request-context";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { credentialsSchema } from "@/lib/validators/auth";

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; error?: string }> {
  const context = await getServerActionContext();

  const parsed = credentialsSchema.safeParse(input);
  if (!parsed.success) {
    await writeAuditLog({
      event: "auth.login",
      status: "failure",
      context,
      actorEmail: input.email,
      metadata: { reason: "validation_failed" },
    });
    return { ok: false, error: "Некорректный email или пароль." };
  }

  const rateLimit = checkRateLimit({
    key: `login:${parsed.data.email.toLowerCase()}`,
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    await writeAuditLog({
      event: "auth.login",
      status: "rate_limited",
      context,
      actorEmail: parsed.data.email.toLowerCase(),
      metadata: { retryAfterMs: rateLimit.retryAfterMs },
    });
    return {
      ok: false,
      error: "Слишком много попыток входа. Попробуйте позже.",
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });

    await writeAuditLog({
      event: "auth.login",
      status: "success",
      context,
      actorEmail: parsed.data.email.toLowerCase(),
    });

    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      await writeAuditLog({
        event: "auth.login",
        status: "failure",
        context,
        actorEmail: parsed.data.email.toLowerCase(),
        metadata: { reason: "invalid_credentials" },
      });
      return { ok: false, error: "Неверные учетные данные." };
    }

    await writeAuditLog({
      event: "auth.login",
      status: "failure",
      context,
      actorEmail: parsed.data.email.toLowerCase(),
      metadata: {
        reason: error instanceof Error ? error.message : "unknown_error",
      },
    });

    return { ok: false, error: "Не удалось выполнить вход." };
  }
}

export async function logoutAction() {
  await signOut({ redirect: false });
  redirect("/login");
}
