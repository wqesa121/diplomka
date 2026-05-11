"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";

import { requireRole } from "@/lib/auth/authorization";
import { connectToDatabase } from "@/lib/mongodb";
import AuditPreset from "@/models/AuditPreset";

function toStringValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function saveAuditPresetAction(formData: FormData) {
  const user = await requireRole(["admin"]);

  const name = toStringValue(formData.get("name"));
  if (name.length < 2) {
    return;
  }

  const event = toStringValue(formData.get("event"));
  const status = toStringValue(formData.get("status"));
  const requestId = toStringValue(formData.get("requestId"));
  const actorEmail = toStringValue(formData.get("actorEmail"));
  const fromHoursRaw = toStringValue(formData.get("fromHours"));
  const fromHours = Number.isFinite(Number(fromHoursRaw))
    ? Math.max(0, Number(fromHoursRaw))
    : 0;

  await connectToDatabase();

  await AuditPreset.create({
    ownerId: user.id,
    name,
    event,
    status:
      status === "success" || status === "failure" || status === "rate_limited"
        ? status
        : "",
    requestId,
    actorEmail,
    fromHours,
  });

  revalidatePath("/admin/audit");
}

export async function deleteAuditPresetAction(formData: FormData) {
  const user = await requireRole(["admin"]);
  const presetId = toStringValue(formData.get("presetId"));

  if (!Types.ObjectId.isValid(presetId)) {
    return;
  }

  await connectToDatabase();

  const filter: Record<string, unknown> = {
    _id: presetId,
    ownerId: user.id,
  };

  await AuditPreset.deleteOne(filter);

  revalidatePath("/admin/audit");
}
