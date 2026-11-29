import { EdgeEnv, errorResponse, getSql, jsonResponse } from "../db";
import { recordAuditLog, requireSession } from "../audit";

interface ObjectiveMatchResult {
  score: number;
  reasons: string[];
}

function computeObjectiveMatch(
  op: {
    yearsExperience: number;
    operatedEquipment: string[];
    specialties: string[];
    city: string;
    department: string;
    availabilityStatus: string;
    verif3TheoryCompleted: boolean;
    verif4PracticeLogged: boolean;
    verif5PracticalPassed: boolean;
    verif6ExternalCert: boolean;
  },
  vacancy: {
    requiredEquipment: string[];
    minYearsExperience: number;
    requiresPracticalEval: boolean;
    requiresExternalCert: boolean;
    city: string;
    department: string;
  } | null
): ObjectiveMatchResult {
  const reasons: string[] = [];
  let score = 20; // Base por perfil registrado y autorizado en directorio

  if (op.verif3TheoryCompleted) {
    score += 15;
    reasons.push("Formación teórica aprobada");
  }
  if (op.verif4PracticeLogged) {
    score += 10;
  }
  if (op.verif5PracticalPassed) {
    score += 25;
    reasons.push("Evaluación práctica presencial aprobada");
  }
  if (op.verif6ExternalCert) {
    score += 15;
    reasons.push("Certificación externa verificada");
  }
  if (op.availabilityStatus === "disponible") {
    score += 10;
    reasons.push("Disponibilidad inmediata");
  } else if (op.availabilityStatus === "empleado_abierto") {
    score += 5;
  }

  if (!vacancy) {
    if (op.yearsExperience >= 3) {
      score = Math.min(100, score + 5);
      reasons.push(`${op.yearsExperience} años de experiencia declarada`);
    }
    return { score: Math.min(100, score), reasons };
  }

  // Cálculo frente a requisitos específicos de una vacante empresarial
  let vacScore = 0;
  const vacReasons: string[] = [];

  const opEquipLower = [...op.operatedEquipment, ...op.specialties].map((e) => e.toLowerCase());
  if (vacancy.requiredEquipment.length === 0) {
    vacScore += 30;
  } else {
    const matched = vacancy.requiredEquipment.filter((req) =>
      opEquipLower.some((item) => item.includes(req.toLowerCase()) || req.toLowerCase().includes(item))
    );
    const ratio = matched.length / vacancy.requiredEquipment.length;
    vacScore += Math.round(ratio * 35);
    if (matched.length > 0) {
      vacReasons.push(`Opera equipo requerido (${matched.slice(0, 2).join(", ")})`);
    }
  }

  if (op.yearsExperience >= vacancy.minYearsExperience) {
    vacScore += 20;
    vacReasons.push(`Cumple experiencia (${op.yearsExperience} años)`);
  } else if (vacancy.minYearsExperience > 0) {
    vacScore += Math.round((op.yearsExperience / vacancy.minYearsExperience) * 12);
  }

  if (vacancy.requiresPracticalEval) {
    if (op.verif5PracticalPassed) {
      vacScore += 25;
      vacReasons.push("Cumple evaluación práctica exigida");
    }
  } else {
    vacScore += op.verif5PracticalPassed ? 20 : op.verif3TheoryCompleted ? 14 : 6;
  }

  if (vacancy.requiresExternalCert) {
    if (op.verif6ExternalCert) {
      vacScore += 15;
      vacReasons.push("Cuenta con certificación externa exigida");
    }
  } else {
    vacScore += op.verif6ExternalCert ? 10 : 5;
  }

  if (
    op.city.toLowerCase() === vacancy.city.toLowerCase() ||
    op.department.toLowerCase() === vacancy.department.toLowerCase()
  ) {
    vacScore += 10;
    vacReasons.push(`Ubicación compatible (${op.city})`);
  }

  return {
    score: Math.min(100, vacScore),
    reasons: vacReasons,
  };
}

export async function handleSearchTalentDirectory(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const url = new URL(request.url);
  const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
  const city = String(url.searchParams.get("city") || "").trim().toLowerCase();
  const department = String(url.searchParams.get("department") || "").trim().toLowerCase();
  const category = String(url.searchParams.get("category") || "").trim().toLowerCase();
  const equipment = String(url.searchParams.get("equipment") || "").trim().toLowerCase();
  const minExp = Math.max(0, Number(url.searchParams.get("minExp") || 0));
  const availability = String(url.searchParams.get("availability") || "todos").trim();
  const requireTheory = url.searchParams.get("requireTheory") === "1";
  const requirePractical = url.searchParams.get("requirePractical") === "1";
  const requireExternalCert = url.searchParams.get("requireExternalCert") === "1";
  const opportunityId = String(url.searchParams.get("opportunityId") || "").trim();

  const sql = getSql(env);

  let vacancyContext: {
    id: string;
    title: string;
    requiredEquipment: string[];
    minYearsExperience: number;
    requiresPracticalEval: boolean;
    requiresExternalCert: boolean;
    city: string;
    department: string;
  } | null = null;

  if (opportunityId) {
    const vacRows = await sql`
      SELECT
        id,
        title,
        required_equipment,
        min_years_experience,
        requires_practical_eval,
        requires_external_cert,
        city,
        department
      FROM job_opportunities
      WHERE id = ${opportunityId}
      LIMIT 1
    `;
    if (vacRows[0]) {
      vacancyContext = {
        id: String(vacRows[0].id),
        title: String(vacRows[0].title),
        requiredEquipment: vacRows[0].required_equipment || [],
        minYearsExperience: Number(vacRows[0].min_years_experience || 0),
        requiresPracticalEval: Boolean(vacRows[0].requires_practical_eval),
        requiresExternalCert: Boolean(vacRows[0].requires_external_cert),
        city: String(vacRows[0].city),
        department: String(vacRows[0].department),
      };
    }
  }

  // ESTRICTO CUMPLIMIENTO LEY 1581:
  // Únicamente operadores activos que otorgaron consentimiento específico para aparecer en el directorio.
  // Jamás se seleccionan ni exponen document_number_private, phone_private ni email en el directorio público.
  const rows = await sql`
    SELECT
      u.id AS user_id,
      u.full_name,
      u.city,
      u.department,
      u.avatar_url,
      pc.consent_public_photo,
      pc.consent_share_contact,
      op.public_code,
      op.occupational_category,
      op.headline,
      op.years_experience,
      op.specialties,
      op.operated_equipment,
      op.availability_status,
      op.contract_modality,
      op.verif_1_registered,
      op.verif_2_identity,
      op.verif_3_theory_completed,
      op.verif_4_practice_logged,
      op.verif_5_practical_passed,
      op.verif_6_external_cert,
      op.updated_at,
      COALESCE((
        SELECT SUM(e.hours_completed)::int
        FROM course_enrollments e
        WHERE e.user_id = u.id
      ), 0) AS total_hours_trained,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'verificationCode', ic.verification_code,
            'credentialKind', ic.credential_kind,
            'title', ic.title,
            'issuingEntity', ic.issuing_entity,
            'isOfficialAccreditedOrg', ic.is_official_accredited_org,
            'hoursIntensity', ic.hours_intensity,
            'issuedAt', ic.issued_at
          ) ORDER BY ic.issued_at DESC
        )
        FROM issued_credentials ic
        WHERE ic.recipient_user_id = u.id AND ic.status = 'vigente'
      ), '[]'::json) AS verified_credentials
    FROM operator_profiles op
    JOIN users u ON u.id = op.user_id
    JOIN privacy_consents pc ON pc.user_id = u.id
    WHERE u.role = 'worker'
      AND u.is_active = true
      AND pc.consent_public_directory = true
    ORDER BY
      op.verif_5_practical_passed DESC,
      op.verif_6_external_cert DESC,
      op.verif_3_theory_completed DESC,
      op.years_experience DESC,
      op.updated_at DESC
    LIMIT 120
  `;

  const filtered = rows
    .map((r) => {
      const specialties: string[] = Array.isArray(r.specialties) ? r.specialties : [];
      const operatedEquipment: string[] = Array.isArray(r.operated_equipment)
        ? r.operated_equipment
        : [];
      const yearsExperience = Number(r.years_experience || 0);

      const match = computeObjectiveMatch(
        {
          yearsExperience,
          operatedEquipment,
          specialties,
          city: String(r.city),
          department: String(r.department),
          availabilityStatus: String(r.availability_status),
          verif3TheoryCompleted: Boolean(r.verif_3_theory_completed),
          verif4PracticeLogged: Boolean(r.verif_4_practice_logged),
          verif5PracticalPassed: Boolean(r.verif_5_practical_passed),
          verif6ExternalCert: Boolean(r.verif_6_external_cert),
        },
        vacancyContext
      );

      return {
        publicCode: String(r.public_code),
        fullName: String(r.full_name),
        avatarUrl: r.consent_public_photo ? r.avatar_url : null,
        city: String(r.city),
        department: String(r.department),
        occupationalCategory: String(r.occupational_category),
        headline: r.headline ? String(r.headline) : null,
        yearsExperience,
        specialties,
        operatedEquipment,
        availabilityStatus: String(r.availability_status),
        contractModality: String(r.contract_modality),
        canReceiveContactRequests: Boolean(r.consent_share_contact),
        totalHoursTrained: Number(r.total_hours_trained || 0),
        verificationStates: {
          verif1Registered: Boolean(r.verif_1_registered),
          verif2Identity: Boolean(r.verif_2_identity),
          verif3TheoryCompleted: Boolean(r.verif_3_theory_completed),
          verif4PracticeLogged: Boolean(r.verif_4_practice_logged),
          verif5PracticalPassed: Boolean(r.verif_5_practical_passed),
          verif6ExternalCert: Boolean(r.verif_6_external_cert),
        },
        verifiedCredentials: r.verified_credentials || [],
        objectiveScore: match.score,
        objectiveReasons: match.reasons,
      };
    })
    .filter((item) => {
      if (q) {
        const haystack = [
          item.fullName,
          item.occupationalCategory,
          item.headline || "",
          item.city,
          item.department,
          ...item.specialties,
          ...item.operatedEquipment,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (city && !item.city.toLowerCase().includes(city)) return false;
      if (department && !item.department.toLowerCase().includes(department)) return false;
      if (category) {
        const catHay = [item.occupationalCategory, ...item.specialties].join(" ").toLowerCase();
        if (!catHay.includes(category)) return false;
      }
      if (equipment) {
        const eqHay = [...item.operatedEquipment, item.occupationalCategory]
          .join(" ")
          .toLowerCase();
        if (!eqHay.includes(equipment)) return false;
      }
      if (item.yearsExperience < minExp) return false;
      if (availability !== "todos" && item.availabilityStatus !== availability) return false;
      if (requireTheory && !item.verificationStates.verif3TheoryCompleted) return false;
      if (requirePractical && !item.verificationStates.verif5PracticalPassed) return false;
      if (requireExternalCert && !item.verificationStates.verif6ExternalCert) return false;
      return true;
    })
    .sort((a, b) => b.objectiveScore - a.objectiveScore);

  return jsonResponse({
    ok: true,
    total: filtered.length,
    matchedVacancy: vacancyContext
      ? { id: vacancyContext.id, title: vacancyContext.title }
      : null,
    disclaimer:
      "Los perfiles recomendados y puntajes de compatibilidad se calculan sobre criterios objetivos registrados y no constituyen garantía de desempeño laboral.",
    profiles: filtered,
  });
}

export async function handleGetJobOpportunities(_request: Request, env: EdgeEnv): Promise<Response> {
  const sql = getSql(env);
  const rows = await sql`
    SELECT
      jo.id,
      jo.title,
      jo.occupational_category,
      jo.required_equipment,
      jo.min_years_experience,
      jo.requires_practical_eval,
      jo.requires_external_cert,
      jo.city,
      jo.department,
      jo.contract_modality,
      jo.salary_range_label,
      jo.description,
      jo.status,
      jo.created_at,
      COALESCE(u.company_name, u.full_name) AS company_name,
      (
        SELECT COUNT(*)::int
        FROM job_applications ja
        WHERE ja.opportunity_id = jo.id
      ) AS applicants_count
    FROM job_opportunities jo
    JOIN users u ON u.id = jo.company_user_id
    WHERE jo.status = 'abierta' AND u.is_active = true
    ORDER BY jo.created_at DESC
    LIMIT 60
  `;

  return jsonResponse({
    ok: true,
    opportunities: rows.map((r) => ({
      id: r.id,
      title: r.title,
      companyName: r.company_name,
      occupationalCategory: r.occupational_category,
      requiredEquipment: r.required_equipment || [],
      minYearsExperience: Number(r.min_years_experience || 0),
      requiresPracticalEval: Boolean(r.requires_practical_eval),
      requiresExternalCert: Boolean(r.requires_external_cert),
      city: r.city,
      department: r.department,
      contractModality: r.contract_modality,
      salaryRangeLabel: r.salary_range_label,
      description: r.description,
      applicantsCount: Number(r.applicants_count || 0),
      createdAt: r.created_at,
    })),
  });
}

export async function handleCreateJobOpportunity(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Inicia sesión con tu cuenta empresarial para publicar vacantes.", 401);
  if (!["company", "partner", "admin"].includes(session.role)) {
    return errorResponse("Solo cuentas empresariales o aliadas pueden publicar oportunidades laborales.", 403);
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud inválida.");

  const title = String(body.title || "").trim();
  const occupationalCategory = String(
    body.occupationalCategory || "Operador de Maquinaria Pesada"
  ).trim();
  const requiredEquipment = Array.isArray(body.requiredEquipment)
    ? body.requiredEquipment.map((e) => String(e).trim()).filter(Boolean).slice(0, 12)
    : [];
  const minYearsExperience = Math.max(0, Math.min(40, Number(body.minYearsExperience || 0)));
  const requiresPracticalEval = Boolean(body.requiresPracticalEval);
  const requiresExternalCert = Boolean(body.requiresExternalCert);
  const city = String(body.city || "Bogotá D.C.").trim();
  const department = String(body.department || "Cundinamarca").trim();
  const contractModality = [
    "obra_labor",
    "termino_fijo",
    "indefinido",
    "por_dias",
    "cualquiera",
  ].includes(String(body.contractModality))
    ? String(body.contractModality)
    : "obra_labor";
  const salaryRangeLabel = body.salaryRangeLabel
    ? String(body.salaryRangeLabel).trim().slice(0, 80)
    : null;
  const description = String(body.description || "").trim();

  if (title.length < 5 || description.length < 15) {
    return errorResponse(
      "Indica un título claro del cargo y una descripción de las funciones y frente de obra."
    );
  }

  const sql = getSql(env);
  const equipJson = JSON.stringify(requiredEquipment);

  const inserted = await sql`
    INSERT INTO job_opportunities (
      company_user_id,
      title,
      occupational_category,
      required_equipment,
      min_years_experience,
      requires_practical_eval,
      requires_external_cert,
      city,
      department,
      contract_modality,
      salary_range_label,
      description
    ) VALUES (
      ${session.sub},
      ${title},
      ${occupationalCategory},
      ${equipJson}::jsonb,
      ${minYearsExperience},
      ${requiresPracticalEval},
      ${requiresExternalCert},
      ${city},
      ${department},
      ${contractModality},
      ${salaryRangeLabel},
      ${description}
    )
    RETURNING id
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: session.sub,
    actionType: "JOB_OPPORTUNITY_PUBLISHED",
    entityType: "job_opportunities",
    entityId: String(inserted[0].id),
    metadata: { title, city, contractModality, requiresPracticalEval },
    request,
  });

  return jsonResponse({ ok: true, opportunityId: inserted[0].id }, 201);
}

export async function handleApplyToOpportunity(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Inicia sesión con tu Pasaporte Digital para postularte.", 401);
  if (session.role !== "worker") {
    return errorResponse("Solo cuentas de Operador / Técnico pueden postularse a vacantes.", 403);
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const opportunityId = String(body?.opportunityId || "").trim();
  const coverNote = body?.coverNote ? String(body.coverNote).trim().slice(0, 500) : null;
  const shareContactAuthorized =
    body?.shareContactAuthorized === undefined ? true : Boolean(body.shareContactAuthorized);

  if (!opportunityId) return errorResponse("Selecciona una vacante válida.");
  if (!shareContactAuthorized) {
    return errorResponse(
      "Para postularte debes autorizar compartir tu contacto con la empresa titular de esta vacante."
    );
  }

  const sql = getSql(env);
  const oppRows = await sql`
    SELECT id, company_user_id, title, status FROM job_opportunities WHERE id = ${opportunityId} LIMIT 1
  `;
  if (oppRows.length === 0 || oppRows[0].status !== "abierta") {
    return errorResponse("La vacante ya no se encuentra abierta.", 404);
  }

  const existing = await sql`
    SELECT id FROM job_applications
    WHERE opportunity_id = ${opportunityId} AND operator_user_id = ${session.sub}
    LIMIT 1
  `;
  if (existing.length > 0) {
    return jsonResponse({ ok: true, alreadyApplied: true });
  }

  const inserted = await sql`
    INSERT INTO job_applications (
      opportunity_id,
      operator_user_id,
      cover_note,
      share_contact_authorized
    ) VALUES (
      ${opportunityId},
      ${session.sub},
      ${coverNote},
      true
    )
    RETURNING id
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: String(oppRows[0].company_user_id),
    actionType: "JOB_APPLICATION_SUBMITTED_WITH_CONTACT_CONSENT",
    entityType: "job_applications",
    entityId: String(inserted[0].id),
    metadata: { opportunityId, title: oppRows[0].title },
    request,
  });

  return jsonResponse({ ok: true, applicationId: inserted[0].id }, 201);
}

export async function handleCreateContactRequest(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) {
    return errorResponse(
      "Inicia sesión con una cuenta empresarial verificada para solicitar el contacto de un operador.",
      401
    );
  }
  if (!["company", "partner", "admin"].includes(session.role)) {
    return errorResponse(
      "Solo empresas contratantes o aliados verificados pueden enviar solicitudes de contratación.",
      403
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud inválida.");

  const publicCode = String(body.publicCode || "").trim().toUpperCase();
  const projectOrRole = String(body.projectOrRole || "").trim();
  const message = String(body.message || "").trim();
  const offeredModality = String(body.offeredModality || "obra_labor").trim();
  const city = String(body.city || "Bogotá D.C.").trim();
  const opportunityId = body.opportunityId ? String(body.opportunityId).trim() : null;

  if (!publicCode || projectOrRole.length < 3 || message.length < 10) {
    return errorResponse(
      "Indica el cargo o proyecto ofrecido y un mensaje detallado para el operador."
    );
  }

  const sql = getSql(env);
  const opRows = await sql`
    SELECT
      op.user_id,
      u.full_name,
      pc.consent_public_directory,
      pc.consent_share_contact
    FROM operator_profiles op
    JOIN users u ON u.id = op.user_id
    JOIN privacy_consents pc ON pc.user_id = u.id
    WHERE UPPER(op.public_code) = ${publicCode} AND u.is_active = true
    LIMIT 1
  `;

  if (opRows.length === 0 || !opRows[0].consent_public_directory) {
    return errorResponse("Perfil no disponible en el directorio público.", 404);
  }
  if (!opRows[0].consent_share_contact) {
    return errorResponse(
      "Este operador tiene desactivada la recepción de solicitudes de contacto conforme a sus preferencias Ley 1581.",
      403
    );
  }

  const operatorUserId = String(opRows[0].user_id);

  const existing = await sql`
    SELECT id, status
    FROM talent_contact_requests
    WHERE company_user_id = ${session.sub}
      AND operator_user_id = ${operatorUserId}
      AND LOWER(project_or_role) = ${projectOrRole.toLowerCase()}
    LIMIT 1
  `;
  if (existing.length > 0) {
    return jsonResponse({
      ok: true,
      alreadySent: true,
      status: existing[0].status,
    });
  }

  const inserted = await sql`
    INSERT INTO talent_contact_requests (
      company_user_id,
      operator_user_id,
      opportunity_id,
      project_or_role,
      message,
      offered_modality,
      city,
      status
    ) VALUES (
      ${session.sub},
      ${operatorUserId},
      ${opportunityId || null},
      ${projectOrRole},
      ${message},
      ${offeredModality},
      ${city},
      'pendiente'
    )
    RETURNING id, status
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: operatorUserId,
    actionType: "COMPANY_CONTACT_REQUEST_SENT",
    entityType: "talent_contact_requests",
    entityId: String(inserted[0].id),
    metadata: { publicCode, projectOrRole, city, offeredModality },
    request,
  });

  return jsonResponse(
    {
      ok: true,
      requestId: inserted[0].id,
      status: inserted[0].status,
      message:
        "Solicitud enviada al Pasaporte Digital del operador. Sus datos de contacto se habilitarán en tu panel en cuanto el trabajador autorice la solicitud.",
    },
    201
  );
}

export async function handleRespondContactRequest(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session || session.role !== "worker") {
    return errorResponse("No autorizado.", 401);
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const requestId = String(body?.requestId || "").trim();
  const decision = String(body?.decision || "").trim(); // 'autorizada_por_operador' | 'rechazada'

  if (!requestId || !["autorizada_por_operador", "rechazada"].includes(decision)) {
    return errorResponse("Decisión inválida.");
  }

  const sql = getSql(env);
  const rows = await sql`
    SELECT id, company_user_id
    FROM talent_contact_requests
    WHERE id = ${requestId} AND operator_user_id = ${session.sub}
    LIMIT 1
  `;
  if (rows.length === 0) return errorResponse("Solicitud no encontrada.", 404);

  await sql`
    UPDATE talent_contact_requests
    SET status = ${decision}, responded_at = now()
    WHERE id = ${requestId}
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: String(rows[0].company_user_id),
    actionType:
      decision === "autorizada_por_operador"
        ? "OPERATOR_AUTHORIZED_COMPANY_CONTACT"
        : "OPERATOR_DECLINED_COMPANY_CONTACT",
    entityType: "talent_contact_requests",
    entityId: requestId,
    metadata: { decision },
    request,
  });

  return jsonResponse({ ok: true, status: decision });
}

export async function handleGetMyTalentActivity(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("No autenticado.", 401);

  const sql = getSql(env);

  if (session.role === "worker") {
    const incomingRequests = await sql`
      SELECT
        cr.id,
        cr.project_or_role,
        cr.message,
        cr.offered_modality,
        cr.city,
        cr.status,
        cr.created_at,
        cr.responded_at,
        COALESCE(u.company_name, u.full_name) AS company_name,
        u.email AS company_email
      FROM talent_contact_requests cr
      JOIN users u ON u.id = cr.company_user_id
      WHERE cr.operator_user_id = ${session.sub}
      ORDER BY cr.created_at DESC
    `;

    const myApplications = await sql`
      SELECT
        ja.id,
        ja.status,
        ja.created_at,
        jo.title AS opportunity_title,
        jo.city,
        jo.contract_modality,
        COALESCE(u.company_name, u.full_name) AS company_name
      FROM job_applications ja
      JOIN job_opportunities jo ON jo.id = ja.opportunity_id
      JOIN users u ON u.id = jo.company_user_id
      WHERE ja.operator_user_id = ${session.sub}
      ORDER BY ja.created_at DESC
    `;

    return jsonResponse({
      ok: true,
      role: "worker",
      incomingRequests: incomingRequests.map((r) => ({
        id: r.id,
        companyName: r.company_name,
        companyEmail: r.status === "autorizada_por_operador" ? r.company_email : null,
        projectOrRole: r.project_or_role,
        message: r.message,
        offeredModality: r.offered_modality,
        city: r.city,
        status: r.status,
        createdAt: r.created_at,
        respondedAt: r.responded_at,
      })),
      myApplications: myApplications.map((a) => ({
        id: a.id,
        opportunityTitle: a.opportunity_title,
        companyName: a.company_name,
        city: a.city,
        contractModality: a.contract_modality,
        status: a.status,
        createdAt: a.created_at,
      })),
    });
  }

  // Vista Empresarial / Aliado: solicitudes enviadas y postulantes a sus vacantes
  const sentRequests = await sql`
    SELECT
      cr.id,
      cr.project_or_role,
      cr.offered_modality,
      cr.city,
      cr.status,
      cr.created_at,
      cr.responded_at,
      u.full_name AS operator_name,
      u.email AS operator_email,
      u.phone_private AS operator_phone,
      op.public_code,
      op.occupational_category
    FROM talent_contact_requests cr
    JOIN users u ON u.id = cr.operator_user_id
    LEFT JOIN operator_profiles op ON op.user_id = u.id
    WHERE cr.company_user_id = ${session.sub}
    ORDER BY cr.created_at DESC
  `;

  const companyOpportunities = await sql`
    SELECT
      jo.id,
      jo.title,
      jo.city,
      jo.contract_modality,
      jo.status,
      jo.created_at,
      COALESCE((
        SELECT json_agg(
          json_build_object(
            'applicationId', ja.id,
            'operatorName', u.full_name,
            'publicCode', op.public_code,
            'occupationalCategory', op.occupational_category,
            'yearsExperience', op.years_experience,
            'practicalPassed', op.verif_5_practical_passed,
            'coverNote', ja.cover_note,
            'email', CASE WHEN ja.share_contact_authorized THEN u.email ELSE NULL END,
            'phone', CASE WHEN ja.share_contact_authorized THEN u.phone_private ELSE NULL END,
            'appliedAt', ja.created_at
          ) ORDER BY op.verif_5_practical_passed DESC, op.years_experience DESC
        )
        FROM job_applications ja
        JOIN users u ON u.id = ja.operator_user_id
        LEFT JOIN operator_profiles op ON op.user_id = u.id
        WHERE ja.opportunity_id = jo.id
      ), '[]'::json) AS applicants
    FROM job_opportunities jo
    WHERE jo.company_user_id = ${session.sub}
    ORDER BY jo.created_at DESC
  `;

  return jsonResponse({
    ok: true,
    role: session.role,
    sentRequests: sentRequests.map((r) => ({
      id: r.id,
      operatorName: r.operator_name,
      publicCode: r.public_code,
      occupationalCategory: r.occupational_category,
      projectOrRole: r.project_or_role,
      offeredModality: r.offered_modality,
      city: r.city,
      status: r.status,
      // Contacto revelado ÚNICAMENTE cuando el operador autorizó la solicitud
      authorizedEmail: r.status === "autorizada_por_operador" ? r.operator_email : null,
      authorizedPhone: r.status === "autorizada_por_operador" ? r.operator_phone : null,
      createdAt: r.created_at,
      respondedAt: r.responded_at,
    })),
    myOpportunities: companyOpportunities.map((o) => ({
      id: o.id,
      title: o.title,
      city: o.city,
      contractModality: o.contract_modality,
      status: o.status,
      createdAt: o.created_at,
      applicants: o.applicants || [],
    })),
  });
}
