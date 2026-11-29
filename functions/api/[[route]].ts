import { EdgeEnv, errorResponse, getSql, jsonResponse } from "../../edge/db";
import {
  handleGetPrivacyAudit,
  handleLogin,
  handleLogout,
  handleMe,
  handleRegister,
  handleUpdateConsents,
} from "../../edge/handlers/authAndPrivacy";
import {
  handleCompleteTheoryAssessment,
  handleEnrollCourse,
  handleGetPassport,
  handlePartnerIssuePracticalCredential,
  handlePublicVerify,
  handleSubmitExternalCertForReview,
  handleUpdateOperatorProfile,
} from "../../edge/handlers/passportAndCredentials";
import {
  handleCreateCompanyFleet,
  handleGetCompanyFleet,
} from "../../edge/handlers/companyFleet";
import {
  handleApplyToOpportunity,
  handleCreateContactRequest,
  handleCreateJobOpportunity,
  handleGetJobOpportunities,
  handleGetMyTalentActivity,
  handleRespondContactRequest,
  handleSearchTalentDirectory,
} from "../../edge/handlers/talentDirectory";

interface PagesContext {
  request: Request;
  env: EdgeEnv;
  params: {
    route?: string | string[];
  };
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/api";

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  try {
    if (path === "/api/health" && method === "GET") {
      const sql = getSql(env);
      const rows = await sql`SELECT count(*)::int AS courses FROM courses_catalog`;
      return jsonResponse({
        ok: true,
        service: "bronto-edge-api",
        stage: "etapa-1",
        coursesCatalogCount: rows[0]?.courses ?? 0,
      });
    }

    // Auth & RBAC
    if (path === "/api/auth/register" && method === "POST") {
      return await handleRegister(request, env);
    }
    if (path === "/api/auth/login" && method === "POST") {
      return await handleLogin(request, env);
    }
    if (path === "/api/auth/logout" && method === "POST") {
      return await handleLogout(request);
    }
    if (path === "/api/auth/me" && method === "GET") {
      return await handleMe(request, env);
    }

    // Ley 1581 Privacy & Audit
    if (path === "/api/privacy/audit" && method === "GET") {
      return await handleGetPrivacyAudit(request, env);
    }
    if (path === "/api/privacy/consents" && method === "PATCH") {
      return await handleUpdateConsents(request, env);
    }

    // Digital Passport & Training Enrollments
    if (path === "/api/passport" && method === "GET") {
      return await handleGetPassport(request, env);
    }
    if (path === "/api/passport/profile" && method === "PATCH") {
      return await handleUpdateOperatorProfile(request, env);
    }
    if (path === "/api/passport/external-cert" && method === "POST") {
      return await handleSubmitExternalCertForReview(request, env);
    }
    if (path === "/api/enrollments" && method === "POST") {
      return await handleEnrollCourse(request, env);
    }
    if (path === "/api/enrollments/theory-assessment" && method === "POST") {
      return await handleCompleteTheoryAssessment(request, env);
    }

    // Partner / Instructor Credential Issuance
    if (path === "/api/credentials/issue-practical" && method === "POST") {
      return await handlePartnerIssuePracticalCredential(request, env);
    }

    // Public Verification Portal
    if (path === "/api/verify" && method === "GET") {
      return await handlePublicVerify(request, env);
    }

    // Company Fleet & QR Base
    if (path === "/api/company/fleet" && method === "GET") {
      return await handleGetCompanyFleet(request, env);
    }
    if (path === "/api/company/fleet" && method === "POST") {
      return await handleCreateCompanyFleet(request, env);
    }

    // Verified Technical Talent Directory & Job Opportunities
    if (path === "/api/talent" && method === "GET") {
      return await handleSearchTalentDirectory(request, env);
    }
    if (path === "/api/talent/opportunities" && method === "GET") {
      return await handleGetJobOpportunities(request, env);
    }
    if (path === "/api/talent/opportunities" && method === "POST") {
      return await handleCreateJobOpportunity(request, env);
    }
    if (path === "/api/talent/apply" && method === "POST") {
      return await handleApplyToOpportunity(request, env);
    }
    if (path === "/api/talent/contact-request" && method === "POST") {
      return await handleCreateContactRequest(request, env);
    }
    if (path === "/api/talent/contact-request" && method === "PATCH") {
      return await handleRespondContactRequest(request, env);
    }
    if (path === "/api/talent/my-activity" && method === "GET") {
      return await handleGetMyTalentActivity(request, env);
    }

    return errorResponse(`Ruta API no encontrada: ${method} ${path}`, 404, "NOT_FOUND");
  } catch (err) {
    console.error("[BRONTO Edge API Error]:", err);
    return errorResponse(
      "Error interno al procesar la solicitud en el servidor.",
      500,
      "INTERNAL_SERVER_ERROR"
    );
  }
};
