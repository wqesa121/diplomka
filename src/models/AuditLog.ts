import { InferSchemaType, Model, Schema, model, models } from "mongoose";

import { AUDIT_LOG_TTL_SECONDS } from "@/lib/security/retention";

const auditLogSchema = new Schema(
  {
    event: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["success", "failure", "rate_limited"],
      required: true,
      index: true,
    },
    requestId: {
      type: String,
      default: "",
      index: true,
    },
    ip: {
      type: String,
      default: "",
      index: true,
    },
    userAgent: {
      type: String,
      default: "",
    },
    actorId: {
      type: String,
      default: "",
      index: true,
    },
    actorEmail: {
      type: String,
      default: "",
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

// Keep audit trail finite in production storage.
auditLogSchema.index(
  { createdAt: 1 },
  {
    name: "auditlog_ttl_createdAt",
    expireAfterSeconds: AUDIT_LOG_TTL_SECONDS,
  },
);

export type AuditLogDocument = InferSchemaType<typeof auditLogSchema> & {
  _id: Schema.Types.ObjectId;
};

const AuditLog =
  (models.AuditLog as Model<AuditLogDocument>) ||
  model("AuditLog", auditLogSchema);

export default AuditLog;
