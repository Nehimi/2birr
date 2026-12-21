import { AuditEvent } from "../models/AuditEvent.js";

export async function recordAudit({ actorId, action, targetType, targetId, requestId = "", metadata = {} }) {
  await AuditEvent.create({
    actorId,
    action,
    targetType,
    targetId: String(targetId),
    requestId,
    metadata
  });
}
