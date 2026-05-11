import { InferSchemaType, Model, Schema, model, models } from "mongoose";

import { AUDIT_PRESET_TTL_SECONDS } from "@/lib/security/retention";

const auditPresetSchema = new Schema(
  {
    ownerId: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    event: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ["", "success", "failure", "rate_limited"],
      default: "",
    },
    requestId: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    actorEmail: {
      type: String,
      default: "",
      trim: true,
      maxlength: 255,
    },
    fromHours: {
      type: Number,
      default: 0,
      min: 0,
      max: 24 * 365,
    },
  },
  {
    timestamps: true,
  },
);

auditPresetSchema.index({ ownerId: 1, name: 1 });

// Remove long-unused presets after one year.
auditPresetSchema.index(
  { createdAt: 1 },
  {
    name: "auditpreset_ttl_createdAt",
    expireAfterSeconds: AUDIT_PRESET_TTL_SECONDS,
  },
);

export type AuditPresetDocument = InferSchemaType<typeof auditPresetSchema> & {
  _id: Schema.Types.ObjectId;
};

const AuditPreset =
  (models.AuditPreset as Model<AuditPresetDocument>) ||
  model("AuditPreset", auditPresetSchema);

export default AuditPreset;
