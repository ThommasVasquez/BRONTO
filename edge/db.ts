import { neon, NeonQueryFunction } from "@neondatabase/serverless";

export interface EdgeEnv {
  DATABASE_URL: string;
  JWT_SECRET: string;
  CREDENTIAL_SIGNING_SECRET: string;
}

export type UserRole = "worker" | "company" | "partner" | "instructor" | "admin";

export function getSql(env: EdgeEnv): NeonQueryFunction<false, false> {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL no está configurada en el entorno Edge.");
  }
  return neon(env.DATABASE_URL);
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store, max-age=0",
      ...extraHeaders,
    },
  });
}

export function errorResponse(message: string, status = 400, code?: string): Response {
  return jsonResponse(
    {
      ok: false,
      error: message,
      ...(code ? { code } : {}),
    },
    status
  );
}
