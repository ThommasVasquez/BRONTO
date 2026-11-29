import { EdgeEnv, errorResponse, getSql, jsonResponse } from "../db";
import { generatePublicCode, signCredentialFingerprint } from "../crypto";
import { recordAuditLog, requireSession } from "../audit";

function buildCanonicalCredentialString(params: {
  verificationCode: string;
  recipientUserId: string;
  credentialKind: string;
  title: string;
  issuingEntity: string;
  hoursIntensity: number;
}): string {
  return [
    params.verificationCode,
    params.recipientUserId,
    params.credentialKind,
    params.title,
    params.issuingEntity,
    String(params.hoursIntensity),
  ].join("|");
}

export async function handleGetPassport(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Inicia sesión para consultar tu Pasaporte Digital.", 401);

  const sql = getSql(env);

  const userRows = await sql`
    SELECT id, full_name, email, role, company_name, city, department, created_at
    FROM users
    WHERE id = ${session.sub}
    LIMIT 1
  `;
  if (userRows.length === 0) return errorResponse("Usuario no encontrado.", 404);
  const u = userRows[0];

  // Ensure worker has an operator_profile row even if migrated
  if (u.role === "worker") {
    const existingOp = await sql`SELECT user_id FROM operator_profiles WHERE user_id = ${session.sub} LIMIT 1`;
    if (existingOp.length === 0) {
      const code = generatePublicCode("OP-BRT", [4, 4]);
      await sql`
        INSERT INTO operator_profiles (user_id, public_code)
        VALUES (${session.sub}, ${code})
      `;
    }
  }

  const profileRows = await sql`
    SELECT *
    FROM operator_profiles
    WHERE user_id = ${session.sub}
    LIMIT 1
  `;

  const enrollments = await sql`
    SELECT
      e.id,
      e.course_id,
      e.status,
      e.hours_completed,
      e.theory_score,
      e.practical_score,
      e.practice_date,
      e.practice_equipment,
      e.evaluator_name,
      e.partner_entity_name,
      e.observations,
      e.enrolled_at,
      e.completed_at,
      c.title AS course_title,
      c.category AS course_category,
      c.category_label AS course_category_label,
      c.target_machines,
      c.hours AS total_hours,
      c.modality,
      c.badge_title,
      c.badge_level
    FROM course_enrollments e
    JOIN courses_catalog c ON c.id = e.course_id
    WHERE e.user_id = ${session.sub}
    ORDER BY e.enrolled_at DESC
  `;

  const credentials = await sql`
    SELECT
      id,
      verification_code,
      enrollment_id,
      credential_kind,
      title,
      scope_description,
      equipment_categories,
      hours_intensity,
      theory_result,
      practical_result,
      issuing_entity,
      issuing_entity_nit,
      is_official_accredited_org,
      authorized_signer_name,
      authorized_signer_role,
      external_reference_code,
      issued_at,
      expires_at,
      status,
      signature_hash
    FROM issued_credentials
    WHERE recipient_user_id = ${session.sub}
    ORDER BY issued_at DESC
  `;

  const coursesCatalog = await sql`
    SELECT
      id,
      category,
      category_label,
      title,
      target_machines,
      duration_label,
      hours,
      modality,
      price_cop,
      badge_title,
      badge_level
    FROM courses_catalog
    WHERE is_active = true
    ORDER BY hours DESC
  `;

  const consentsRows = await sql`
    SELECT
      consent_data_treatment,
      consent_public_directory,
      consent_public_photo,
      consent_share_contact,
      consent_public_passport,
      policy_version,
      updated_at
    FROM privacy_consents
    WHERE user_id = ${session.sub}
    LIMIT 1
  `;

  const p = profileRows[0] || null;

  return jsonResponse({
    ok: true,
    holder: {
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      companyName: u.company_name,
      city: u.city,
      department: u.department,
      memberSince: u.created_at,
    },
    profile: p
      ? {
          publicCode: p.public_code,
          occupationalCategory: p.occupational_category,
          headline: p.headline,
          yearsExperience: Number(p.years_experience || 0),
          specialties: p.specialties || [],
          operatedEquipment: p.operated_equipment || [],
          declaredExperience: p.declared_experience || [],
          availabilityStatus: p.availability_status,
          contractModality: p.contract_modality,
          verificationStates: {
            verif1Registered: Boolean(p.verif_1_registered),
            verif2Identity: Boolean(p.verif_2_identity),
            verif3TheoryCompleted: Boolean(p.verif_3_theory_completed),
            verif4PracticeLogged: Boolean(p.verif_4_practice_logged),
            verif5PracticalPassed: Boolean(p.verif_5_practical_passed),
            verif6ExternalCert: Boolean(p.verif_6_external_cert),
          },
          updatedAt: p.updated_at,
        }
      : null,
    consents: consentsRows[0]
      ? {
          consentDataTreatment: Boolean(consentsRows[0].consent_data_treatment),
          consentPublicDirectory: Boolean(consentsRows[0].consent_public_directory),
          consentPublicPhoto: Boolean(consentsRows[0].consent_public_photo),
          consentShareContact: Boolean(consentsRows[0].consent_share_contact),
          consentPublicPassport: Boolean(consentsRows[0].consent_public_passport),
          policyVersion: consentsRows[0].policy_version,
          updatedAt: consentsRows[0].updated_at,
        }
      : null,
    enrollments: enrollments.map((e) => ({
      id: e.id,
      courseId: e.course_id,
      courseTitle: e.course_title,
      courseCategory: e.course_category,
      courseCategoryLabel: e.course_category_label,
      targetMachines: e.target_machines,
      totalHours: Number(e.total_hours),
      hoursCompleted: Number(e.hours_completed),
      modality: e.modality,
      badgeTitle: e.badge_title,
      badgeLevel: e.badge_level,
      status: e.status,
      theoryScore: e.theory_score !== null ? Number(e.theory_score) : null,
      practicalScore: e.practical_score !== null ? Number(e.practical_score) : null,
      practiceDate: e.practice_date,
      practiceEquipment: e.practice_equipment,
      evaluatorName: e.evaluator_name,
      partnerEntityName: e.partner_entity_name,
      observations: e.observations,
      enrolledAt: e.enrolled_at,
      completedAt: e.completed_at,
    })),
    credentials: credentials.map((c) => ({
      id: c.id,
      verificationCode: c.verification_code,
      enrollmentId: c.enrollment_id,
      credentialKind: c.credential_kind,
      title: c.title,
      scopeDescription: c.scope_description,
      equipmentCategories: c.equipment_categories || [],
      hoursIntensity: Number(c.hours_intensity || 0),
      theoryResult: c.theory_result !== null ? Number(c.theory_result) : null,
      practicalResult: c.practical_result !== null ? Number(c.practical_result) : null,
      issuingEntity: c.issuing_entity,
      issuingEntityNit: c.issuing_entity_nit,
      isOfficialAccreditedOrg: Boolean(c.is_official_accredited_org),
      authorizedSignerName: c.authorized_signer_name,
      authorizedSignerRole: c.authorized_signer_role,
      externalReferenceCode: c.external_reference_code,
      issuedAt: c.issued_at,
      expiresAt: c.expires_at,
      status: c.status,
      signatureHash: String(c.signature_hash).slice(0, 16),
    })),
    coursesCatalog: coursesCatalog.map((c) => ({
      id: c.id,
      category: c.category,
      categoryLabel: c.category_label,
      title: c.title,
      targetMachines: c.target_machines,
      durationLabel: c.duration_label,
      hours: Number(c.hours),
      modality: c.modality,
      priceCOP: Number(c.price_cop),
      badgeTitle: c.badge_title,
      badgeLevel: c.badge_level,
    })),
  });
}

export async function handleUpdateOperatorProfile(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("No autenticado.", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud inválida.");

  const occupationalCategory = String(
    body.occupationalCategory || "Operador de Maquinaria y Equipo Industrial"
  ).trim();
  const headline = body.headline ? String(body.headline).trim().slice(0, 220) : null;
  const yearsExperience = Math.max(0, Math.min(60, Number(body.yearsExperience || 0)));
  const specialties = Array.isArray(body.specialties)
    ? body.specialties.map((s) => String(s).trim()).filter(Boolean).slice(0, 15)
    : [];
  const operatedEquipment = Array.isArray(body.operatedEquipment)
    ? body.operatedEquipment.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
    : [];
  const availabilityStatus = ["disponible", "empleado_abierto", "no_disponible"].includes(
    String(body.availabilityStatus)
  )
    ? String(body.availabilityStatus)
    : "disponible";
  const contractModality = [
    "obra_labor",
    "termino_fijo",
    "indefinido",
    "por_dias",
    "cualquiera",
  ].includes(String(body.contractModality))
    ? String(body.contractModality)
    : "obra_labor";

  const city = body.city ? String(body.city).trim() : null;
  const department = body.department ? String(body.department).trim() : null;

  const sql = getSql(env);

  if (city && department) {
    await sql`
      UPDATE users
      SET city = ${city}, department = ${department}, updated_at = now()
      WHERE id = ${session.sub}
    `;
  }

  const specsJson = JSON.stringify(specialties);
  const equipJson = JSON.stringify(operatedEquipment);

  await sql`
    UPDATE operator_profiles
    SET
      occupational_category = ${occupationalCategory},
      headline = ${headline},
      years_experience = ${yearsExperience},
      specialties = ${specsJson}::jsonb,
      operated_equipment = ${equipJson}::jsonb,
      availability_status = ${availabilityStatus},
      contract_modality = ${contractModality},
      updated_at = now()
    WHERE user_id = ${session.sub}
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: session.sub,
    actionType: "OPERATOR_PROFILE_UPDATED",
    entityType: "operator_profiles",
    entityId: session.sub,
    metadata: { occupationalCategory, yearsExperience, availabilityStatus, contractModality },
    request,
  });

  return jsonResponse({ ok: true });
}

export async function handleEnrollCourse(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Inicia sesión para inscribirte en un programa formativo.", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const courseId = String(body?.courseId || "").trim();
  if (!courseId) return errorResponse("Selecciona un curso válido.");

  const sql = getSql(env);
  const courseRows = await sql`
    SELECT id, title, hours FROM courses_catalog WHERE id = ${courseId} AND is_active = true LIMIT 1
  `;
  if (courseRows.length === 0) return errorResponse("Curso no encontrado en el catálogo.", 404);

  const existing = await sql`
    SELECT id, status FROM course_enrollments WHERE user_id = ${session.sub} AND course_id = ${courseId} LIMIT 1
  `;
  if (existing.length > 0) {
    return jsonResponse({
      ok: true,
      alreadyEnrolled: true,
      enrollmentId: existing[0].id,
      status: existing[0].status,
    });
  }

  const inserted = await sql`
    INSERT INTO course_enrollments (
      user_id,
      course_id,
      status,
      hours_completed
    ) VALUES (
      ${session.sub},
      ${courseId},
      'en_curso_teorico',
      0
    )
    RETURNING id, status
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: session.sub,
    actionType: "COURSE_ENROLLED",
    entityType: "course_enrollments",
    entityId: String(inserted[0].id),
    metadata: { courseId, courseTitle: courseRows[0].title },
    request,
  });

  return jsonResponse({
    ok: true,
    enrollmentId: inserted[0].id,
    status: inserted[0].status,
  }, 201);
}

export async function handleCompleteTheoryAssessment(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("No autenticado.", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const enrollmentId = String(body?.enrollmentId || "").trim();
  const score = Number(body?.score ?? 0);

  if (!enrollmentId || !Number.isFinite(score) || score < 0 || score > 100) {
    return errorResponse("Parámetros de evaluación teórica inválidos.");
  }

  const sql = getSql(env);
  const rows = await sql`
    SELECT
      e.id,
      e.user_id,
      e.course_id,
      e.status,
      c.title AS course_title,
      c.hours AS total_hours,
      c.target_machines,
      c.category_label
    FROM course_enrollments e
    JOIN courses_catalog c ON c.id = e.course_id
    WHERE e.id = ${enrollmentId} AND e.user_id = ${session.sub}
    LIMIT 1
  `;
  if (rows.length === 0) return errorResponse("Inscripción no encontrada.", 404);

  const enr = rows[0];
  const passed = score >= 80;
  const theoryHours = Math.max(4, Math.round(Number(enr.total_hours) * 0.4));

  if (!passed) {
    await sql`
      UPDATE course_enrollments
      SET theory_score = ${score}
      WHERE id = ${enrollmentId}
    `;
    return jsonResponse({
      ok: true,
      passed: false,
      score,
      message: "Se requiere un puntaje mínimo de 80/100 para aprobar la fundamentación teórica.",
    });
  }

  // Update enrollment to teoria_aprobada (unless already practical passed)
  const nextStatus = ["practica_registrada", "evaluacion_aprobada"].includes(String(enr.status))
    ? String(enr.status)
    : "teoria_aprobada";

  await sql`
    UPDATE course_enrollments
    SET
      status = ${nextStatus},
      theory_score = ${score},
      hours_completed = GREATEST(hours_completed, ${theoryHours})
    WHERE id = ${enrollmentId}
  `;

  // Strictly ONLY advance verif_3_theory_completed — NEVER auto-assign practical or certified operator!
  await sql`
    UPDATE operator_profiles
    SET
      verif_3_theory_completed = true,
      updated_at = now()
    WHERE user_id = ${session.sub}
  `;

  // Check if theoretical constancia already issued for this enrollment
  const existingCred = await sql`
    SELECT verification_code
    FROM issued_credentials
    WHERE enrollment_id = ${enrollmentId} AND credential_kind = 'constancia_capacitacion'
    LIMIT 1
  `;

  let verificationCode = existingCred[0]?.verification_code as string | undefined;

  if (!verificationCode) {
    verificationCode = generatePublicCode("BRT-VER", [4, 4]);
    const credTitle = `Constancia de Fundamentación Teórica: ${enr.course_title}`;
    const issuingEntity = "BRONTO® División de Formación Técnica Industrial";
    const canonical = buildCanonicalCredentialString({
      verificationCode,
      recipientUserId: session.sub,
      credentialKind: "constancia_capacitacion",
      title: credTitle,
      issuingEntity,
      hoursIntensity: theoryHours,
    });
    const signatureHash = await signCredentialFingerprint(
      canonical,
      env.CREDENTIAL_SIGNING_SECRET || env.JWT_SECRET
    );
    const equipJson = JSON.stringify([String(enr.category_label), String(enr.target_machines)]);

    await sql`
      INSERT INTO issued_credentials (
        verification_code,
        recipient_user_id,
        enrollment_id,
        credential_kind,
        title,
        scope_description,
        equipment_categories,
        hours_intensity,
        theory_result,
        issuing_entity,
        issuing_entity_nit,
        is_official_accredited_org,
        authorized_signer_name,
        authorized_signer_role,
        status,
        signature_hash
      ) VALUES (
        ${verificationCode},
        ${session.sub},
        ${enrollmentId},
        'constancia_capacitacion',
        ${credTitle},
        ${"Constancia de aprobación del componente teórico de seguridad operativa y procedimientos técnicos. No sustituye la evaluación práctica presencial en máquina ni constituye certificación oficial de competencias laborales ONAC/SENA."},
        ${equipJson}::jsonb,
        ${theoryHours},
        ${score},
        ${issuingEntity},
        '901.845.290-1',
        false,
        'Dirección Académica y HSE BRONTO®',
        'Coordinación de Formación Técnica',
        'vigente',
        ${signatureHash}
      )
    `;

    await recordAuditLog(sql, {
      actorUserId: session.sub,
      targetUserId: session.sub,
      actionType: "THEORY_CONSTANCIA_ISSUED",
      entityType: "issued_credentials",
      entityId: verificationCode,
      metadata: { enrollmentId, score, hoursIntensity: theoryHours },
      request,
    });
  }

  return jsonResponse({
    ok: true,
    passed: true,
    score,
    verificationCode,
  });
}

export async function handleSubmitExternalCertForReview(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("No autenticado.", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud inválida.");

  const title = String(body.title || "").trim();
  const issuingEntity = String(body.issuingEntity || "").trim();
  const externalReferenceCode = String(body.externalReferenceCode || "").trim();
  const hoursIntensity = Math.max(1, Number(body.hoursIntensity || 16));
  const expiresAt = body.expiresAt ? String(body.expiresAt).trim() : null;

  if (title.length < 5 || issuingEntity.length < 3 || externalReferenceCode.length < 3) {
    return errorResponse(
      "Indica el nombre de la certificación, el organismo emisor habilitado y el radicado/código del certificado."
    );
  }

  const sql = getSql(env);
  const verificationCode = generatePublicCode("BRT-EXT", [4, 4]);
  const canonical = buildCanonicalCredentialString({
    verificationCode,
    recipientUserId: session.sub,
    credentialKind: "certificacion_externa_verificada",
    title,
    issuingEntity,
    hoursIntensity,
  });
  const signatureHash = await signCredentialFingerprint(
    canonical,
    env.CREDENTIAL_SIGNING_SECRET || env.JWT_SECRET
  );

  await sql`
    INSERT INTO issued_credentials (
      verification_code,
      recipient_user_id,
      credential_kind,
      title,
      scope_description,
      hours_intensity,
      issuing_entity,
      is_official_accredited_org,
      authorized_signer_name,
      authorized_signer_role,
      external_reference_code,
      expires_at,
      status,
      signature_hash
    ) VALUES (
      ${verificationCode},
      ${session.sub},
      'certificacion_externa_verificada',
      ${title},
      ${"Certificación externa reportada por el titular. Estado en revisión documental ante el emisor antes de habilitar el estado 6 de verificación."},
      ${hoursIntensity},
      ${issuingEntity},
      true,
      ${issuingEntity},
      'Organismo Certificador Externo',
      ${externalReferenceCode},
      ${expiresAt || null},
      'en_revision',
      ${signatureHash}
    )
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: session.sub,
    actionType: "EXTERNAL_CERT_SUBMITTED_FOR_REVIEW",
    entityType: "issued_credentials",
    entityId: verificationCode,
    metadata: { title, issuingEntity, externalReferenceCode },
    request,
  });

  return jsonResponse({ ok: true, verificationCode, status: "en_revision" }, 201);
}

export async function handlePartnerIssuePracticalCredential(
  request: Request,
  env: EdgeEnv
): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("No autenticado.", 401);
  if (!["partner", "instructor", "admin"].includes(session.role)) {
    return errorResponse(
      "Acceso restringido: solo centros de entrenamiento aliados, instructores autorizados o administradores pueden registrar evaluaciones prácticas.",
      403
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud inválida.");

  const operatorIdentifier = String(body.operatorIdentifier || "").trim();
  const courseId = String(body.courseId || "").trim();
  const practicalScore = Number(body.practicalScore ?? 0);
  const practiceEquipment = String(body.practiceEquipment || "").trim();
  const observations = String(body.observations || "").trim();
  const verifyIdentity = Boolean(body.verifyIdentity);

  if (!operatorIdentifier || !courseId || !practiceEquipment) {
    return errorResponse(
      "Indica el código público o correo del operador, el curso evaluado y el equipo empleado en pista."
    );
  }
  if (!Number.isFinite(practicalScore) || practicalScore < 0 || practicalScore > 100) {
    return errorResponse("Puntaje práctico inválido (0 a 100).");
  }

  const sql = getSql(env);
  const issuerRows = await sql`
    SELECT full_name, company_name, role FROM users WHERE id = ${session.sub} LIMIT 1
  `;
  if (issuerRows.length === 0) return errorResponse("Emisor no válido.", 403);
  const issuer = issuerRows[0];

  const targetRows = await sql`
    SELECT u.id, u.full_name, op.public_code
    FROM users u
    LEFT JOIN operator_profiles op ON op.user_id = u.id
    WHERE LOWER(u.email) = ${operatorIdentifier.toLowerCase()}
       OR UPPER(op.public_code) = ${operatorIdentifier.toUpperCase()}
    LIMIT 1
  `;
  if (targetRows.length === 0) {
    return errorResponse("No se encontró ningún operador con ese código público o correo.", 404);
  }
  const targetUser = targetRows[0];
  const targetUserId = String(targetUser.id);

  const courseRows = await sql`
    SELECT id, title, hours, target_machines, category_label FROM courses_catalog WHERE id = ${courseId} LIMIT 1
  `;
  if (courseRows.length === 0) return errorResponse("Curso no encontrado.", 404);
  const course = courseRows[0];

  const passedPractical = practicalScore >= 85;
  const newStatus = passedPractical ? "evaluacion_aprobada" : "practica_registrada";
  const partnerName = String(issuer.company_name || "Centro de Entrenamiento Aliado BRONTO®");
  const evaluatorName = String(issuer.full_name);

  const upsertedEnrollment = await sql`
    INSERT INTO course_enrollments (
      user_id,
      course_id,
      status,
      hours_completed,
      practical_score,
      practice_date,
      practice_equipment,
      evaluated_by_user_id,
      evaluator_name,
      partner_entity_name,
      observations,
      completed_at
    ) VALUES (
      ${targetUserId},
      ${courseId},
      ${newStatus},
      ${course.hours},
      ${practicalScore},
      CURRENT_DATE,
      ${practiceEquipment},
      ${session.sub},
      ${evaluatorName},
      ${partnerName},
      ${observations || null},
      ${passedPractical ? new Date().toISOString() : null}
    )
    ON CONFLICT (user_id, course_id) DO UPDATE SET
      status = ${newStatus},
      hours_completed = ${course.hours},
      practical_score = ${practicalScore},
      practice_date = CURRENT_DATE,
      practice_equipment = ${practiceEquipment},
      evaluated_by_user_id = ${session.sub},
      evaluator_name = ${evaluatorName},
      partner_entity_name = ${partnerName},
      observations = ${observations || null},
      completed_at = CASE WHEN ${passedPractical} THEN now() ELSE course_enrollments.completed_at END
    RETURNING id
  `;

  await sql`
    UPDATE operator_profiles
    SET
      verif_2_identity = CASE WHEN ${verifyIdentity} THEN true ELSE verif_2_identity END,
      verif_4_practice_logged = true,
      verif_5_practical_passed = CASE WHEN ${passedPractical} THEN true ELSE verif_5_practical_passed END,
      updated_at = now()
    WHERE user_id = ${targetUserId}
  `;

  let verificationCode: string | null = null;
  if (passedPractical) {
    verificationCode = generatePublicCode("BRT-PRA", [4, 4]);
    const credTitle = `Acta de Evaluación Práctica Presencial: ${course.title}`;
    const canonical = buildCanonicalCredentialString({
      verificationCode,
      recipientUserId: targetUserId,
      credentialKind: "acta_evaluacion_practica",
      title: credTitle,
      issuingEntity: partnerName,
      hoursIntensity: Number(course.hours),
    });
    const signatureHash = await signCredentialFingerprint(
      canonical,
      env.CREDENTIAL_SIGNING_SECRET || env.JWT_SECRET
    );
    const equipJson = JSON.stringify([practiceEquipment, String(course.category_label)]);

    await sql`
      INSERT INTO issued_credentials (
        verification_code,
        recipient_user_id,
        enrollment_id,
        credential_kind,
        title,
        scope_description,
        equipment_categories,
        hours_intensity,
        practical_result,
        issuing_entity,
        is_official_accredited_org,
        authorized_signer_name,
        authorized_signer_role,
        issued_by_user_id,
        status,
        signature_hash
      ) VALUES (
        ${verificationCode},
        ${targetUserId},
        ${upsertedEnrollment[0].id},
        'acta_evaluacion_practica',
        ${credTitle},
        ${`Evaluación práctica presencial ejecutada en patio/obra sobre equipo ${practiceEquipment}. Acredita destreza operativa evaluada por ${partnerName}; difiere de certificaciones de organismos acreditados ONAC cuando la ley exija norma sectorial específica.`},
        ${equipJson}::jsonb,
        ${course.hours},
        ${practicalScore},
        ${partnerName},
        false,
        ${evaluatorName},
        'Instructor Evaluador Autorizado',
        ${session.sub},
        'vigente',
        ${signatureHash}
      )
    `;
  }

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId,
    actionType: passedPractical ? "PRACTICAL_EVALUATION_APPROVED" : "PRACTICAL_SESSION_LOGGED",
    entityType: "course_enrollments",
    entityId: String(upsertedEnrollment[0].id),
    metadata: {
      courseId,
      practicalScore,
      practiceEquipment,
      verificationCode,
      verifyIdentity,
    },
    request,
  });

  return jsonResponse({
    ok: true,
    operatorName: targetUser.full_name,
    passedPractical,
    verificationCode,
  });
}

export async function handlePublicVerify(request: Request, env: EdgeEnv): Promise<Response> {
  const url = new URL(request.url);
  const rawCode = String(url.searchParams.get("code") || "").trim().toUpperCase();
  if (!rawCode || rawCode.length < 5) {
    return errorResponse("Ingresa un código único de verificación válido (ej. BRT-VER-... u OP-BRT-...).");
  }

  const sql = getSql(env);

  // Case 1: Operator Public Passport Lookup (OP-BRT-XXXX-XXXX)
  if (rawCode.startsWith("OP-BRT-")) {
    const opRows = await sql`
      SELECT
        op.*,
        u.full_name,
        u.city,
        u.department,
        pc.consent_public_passport
      FROM operator_profiles op
      JOIN users u ON u.id = op.user_id
      LEFT JOIN privacy_consents pc ON pc.user_id = u.id
      WHERE UPPER(op.public_code) = ${rawCode}
      LIMIT 1
    `;
    if (opRows.length === 0) {
      return jsonResponse({
        ok: true,
        found: false,
        queriedCode: rawCode,
      });
    }

    const row = opRows[0];
    await recordAuditLog(sql, {
      targetUserId: String(row.user_id),
      actionType: "PUBLIC_PASSPORT_VERIFICATION_QUERY",
      entityType: "operator_profiles",
      entityId: rawCode,
      metadata: { code: rawCode },
      request,
    });

    if (row.consent_public_passport === false) {
      return jsonResponse({
        ok: true,
        found: true,
        lookupType: "operator_passport",
        restrictedByPrivacy: true,
        queriedCode: rawCode,
        message:
          "El titular de este Pasaporte Digital ha restringido su consulta pública conforme a la Ley 1581 de 2012 (Protección de Datos Personales).",
      });
    }

    const creds = await sql`
      SELECT
        verification_code,
        credential_kind,
        title,
        hours_intensity,
        issuing_entity,
        is_official_accredited_org,
        issued_at,
        expires_at,
        status
      FROM issued_credentials
      WHERE recipient_user_id = ${row.user_id} AND status = 'vigente'
      ORDER BY issued_at DESC
    `;

    return jsonResponse({
      ok: true,
      found: true,
      lookupType: "operator_passport",
      restrictedByPrivacy: false,
      queriedCode: rawCode,
      passport: {
        publicCode: row.public_code,
        holderName: row.full_name,
        location: `${row.city}, ${row.department}`,
        occupationalCategory: row.occupational_category,
        yearsExperience: Number(row.years_experience || 0),
        specialties: row.specialties || [],
        operatedEquipment: row.operated_equipment || [],
        verificationStates: {
          verif1Registered: Boolean(row.verif_1_registered),
          verif2Identity: Boolean(row.verif_2_identity),
          verif3TheoryCompleted: Boolean(row.verif_3_theory_completed),
          verif4PracticeLogged: Boolean(row.verif_4_practice_logged),
          verif5PracticalPassed: Boolean(row.verif_5_practical_passed),
          verif6ExternalCert: Boolean(row.verif_6_external_cert),
        },
        activeCredentials: creds.map((c) => ({
          verificationCode: c.verification_code,
          credentialKind: c.credential_kind,
          title: c.title,
          hoursIntensity: Number(c.hours_intensity),
          issuingEntity: c.issuing_entity,
          isOfficialAccreditedOrg: Boolean(c.is_official_accredited_org),
          issuedAt: c.issued_at,
          expiresAt: c.expires_at,
          status: c.status,
        })),
      },
    });
  }

  // Case 2: Specific Credential Verification Code (BRT-VER-... / BRT-PRA-... / BRT-EXT-...)
  const credRows = await sql`
    SELECT
      ic.*,
      u.full_name,
      u.city,
      u.department,
      op.public_code AS operator_public_code,
      pc.consent_public_passport
    FROM issued_credentials ic
    JOIN users u ON u.id = ic.recipient_user_id
    LEFT JOIN operator_profiles op ON op.user_id = u.id
    LEFT JOIN privacy_consents pc ON pc.user_id = u.id
    WHERE UPPER(ic.verification_code) = ${rawCode}
    LIMIT 1
  `;

  if (credRows.length === 0) {
    return jsonResponse({
      ok: true,
      found: false,
      queriedCode: rawCode,
    });
  }

  const c = credRows[0];
  await recordAuditLog(sql, {
    targetUserId: String(c.recipient_user_id),
    actionType: "PUBLIC_CREDENTIAL_VERIFICATION_QUERY",
    entityType: "issued_credentials",
    entityId: rawCode,
    metadata: { code: rawCode, status: c.status },
    request,
  });

  if (c.consent_public_passport === false) {
    return jsonResponse({
      ok: true,
      found: true,
      lookupType: "credential",
      restrictedByPrivacy: true,
      queriedCode: rawCode,
      message:
        "El titular del documento ha restringido la visualización pública de sus registros conforme a la Ley 1581 de 2012.",
    });
  }

  const canonical = buildCanonicalCredentialString({
    verificationCode: String(c.verification_code),
    recipientUserId: String(c.recipient_user_id),
    credentialKind: String(c.credential_kind),
    title: String(c.title),
    issuingEntity: String(c.issuing_entity),
    hoursIntensity: Number(c.hours_intensity || 0),
  });
  const expectedSig = await signCredentialFingerprint(
    canonical,
    env.CREDENTIAL_SIGNING_SECRET || env.JWT_SECRET
  );
  const cryptographicValid = expectedSig === String(c.signature_hash);

  return jsonResponse({
    ok: true,
    found: true,
    lookupType: "credential",
    restrictedByPrivacy: false,
    queriedCode: rawCode,
    credential: {
      verificationCode: c.verification_code,
      credentialKind: c.credential_kind,
      credentialClassificationLabel:
        c.credential_kind === "certificacion_externa_verificada"
          ? "Certificación Oficial Externa (Organismo Habilitado)"
          : c.credential_kind === "acta_evaluacion_practica"
            ? "Acta de Evaluación Práctica Presencial (BRONTO® / Aliado)"
            : "Constancia de Capacitación Propia BRONTO® (No equivale a certificación oficial de competencias)",
      title: c.title,
      scopeDescription: c.scope_description,
      equipmentCategories: c.equipment_categories || [],
      hoursIntensity: Number(c.hours_intensity || 0),
      theoryResult: c.theory_result !== null ? Number(c.theory_result) : null,
      practicalResult: c.practical_result !== null ? Number(c.practical_result) : null,
      holderName: c.full_name,
      holderLocation: `${c.city}, ${c.department}`,
      operatorPublicCode: c.operator_public_code,
      issuingEntity: c.issuing_entity,
      issuingEntityNit: c.issuing_entity_nit,
      isOfficialAccreditedOrg: Boolean(c.is_official_accredited_org),
      authorizedSignerName: c.authorized_signer_name,
      authorizedSignerRole: c.authorized_signer_role,
      externalReferenceCode: c.external_reference_code,
      issuedAt: c.issued_at,
      expiresAt: c.expires_at,
      status: c.status,
      cryptographicValid,
      signatureFingerprint: String(c.signature_hash).slice(0, 16),
    },
  });
}
