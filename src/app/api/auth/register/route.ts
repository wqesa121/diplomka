import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/mongodb";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/security/audit-log";
import { getContextFromHeaders } from "@/lib/security/request-context";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import { registerSchema } from "@/lib/validators/auth";
import User from "@/models/User";

export async function POST(request: Request) {
  const context = getContextFromHeaders(request.headers);
  const ip = getClientIpFromHeaders(request.headers);
  const rateLimit = checkRateLimit({
    key: `register:${ip}`,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    await writeAuditLog({
      event: "auth.register",
      status: "rate_limited",
      context,
      metadata: { retryAfterMs: rateLimit.retryAfterMs },
    });

    return NextResponse.json(
      { error: "Too many registration attempts." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(rateLimit.retryAfterMs / 1000)),
        },
      },
    );
  }

  const body = await request.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    await writeAuditLog({
      event: "auth.register",
      status: "failure",
      context,
      actorEmail: typeof body?.email === "string" ? body.email : "",
      metadata: { reason: "validation_failed" },
    });

    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  await connectToDatabase();

  const existing = await User.findOne({ email: parsed.data.email.toLowerCase() });
  if (existing) {
    await writeAuditLog({
      event: "auth.register",
      status: "failure",
      context,
      actorEmail: parsed.data.email.toLowerCase(),
      metadata: { reason: "email_exists" },
    });

    return NextResponse.json({ error: "Email already in use." }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const createdUser = await User.create({
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    passwordHash,
    role: "admin",
  });

  await writeAuditLog({
    event: "auth.register",
    status: "success",
    context,
    actorId: createdUser._id.toString(),
    actorEmail: parsed.data.email.toLowerCase(),
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
