import { NeonQueryFunction } from "@neondatabase/serverless";
import { EdgeEnv } from "./db";
import { extractTokenFromRequest, hashIpPrivacySafe, SessionJwtPayload, verifyJwt } from "./crypto";

export async function recordAuditLog(
  sql: NeonQueryFunction<false, false>,
  params: {
    actorUserId?: string | null;
    targetUserId?: string | null;
    actionType: string;
    entityType: string;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
    request?: Request;
  }
): Promise<void> {
  const clientIp =
    params.request?.headers.get("CF-Connecting-IP") ||
    params.request?.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    null;
  const ipHash = await hashIpPrivacySafe(clientIp);
  const metaJson = JSON.stringify(params.metadata || {});

  await sql`
    INSERT INTO audit_logs (
      actor_user_id,
      target_user_id,
      action_type,
      entity_type,
      entity_id,
      metadata,
      ip_hash
    ) VALUES (
      ${params.actorUserId || null},
      ${params.targetUserId || null},
      ${params.actionType},
      ${params.entityType},
      ${params.entityId || null},
      ${metaJson}::jsonb,
      ${ipHash}
    )
  `;
}

export async function requireSession(
  request: Request,
  env: EdgeEnv
): Promise<SessionJwtPayload | null> {
  const token = extractTokenFromRequest(request);
  if (!token || !env.JWT_SECRET) return null;
  return verifyJwt(token, env.JWT_SECRET);
}

export function maskPrivateDocument(doc: string | null | undefined): string | null {
  if (!doc) return null;
  const clean = doc.trim();
  if (clean.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, clean.length - 3))}${clean.slice(-3)}`;
}
