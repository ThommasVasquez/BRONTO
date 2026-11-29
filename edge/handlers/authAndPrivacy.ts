import { NeonQueryFunction } from "@neondatabase/serverless";
import { EdgeEnv, errorResponse, getSql, jsonResponse, UserRole } from "../db";
import {
  clearSessionCookie,
  generatePublicCode,
  hashPassword,
  makeSessionCookie,
  signJwt,
  verifyPassword,
} from "../crypto";
import { maskPrivateDocument, recordAuditLog, requireSession } from "../audit";

const PUBLIC_SELF_REGISTER_ROLES: UserRole[] = ["worker", "company", "partner", "instructor"];

export async function hydrateUserSession(
  sql: NeonQueryFunction<false, false>,
  userId: string
) {
  const users = await sql`
    SELECT
      id,
      email,
      role,
      full_name,
      company_name,
      nit_or_doc_type,
      document_number_private,
      phone_private,
      city,
      department,
      avatar_url,
      is_active,
      created_at
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  if (users.length === 0 || !users[0].is_active) return null;
  const u = users[0];

  const consentsRows = await sql`
    SELECT
      consent_data_treatment,
      consent_public_directory,
      consent_public_photo,
      consent_share_contact,
      consent_public_passport,
      policy_version,
      accepted_at,
      updated_at
    FROM privacy_consents
    WHERE user_id = ${userId}
    LIMIT 1
  `;

  const opRows =
    u.role === "worker"
      ? await sql`
          SELECT
            public_code,
            occupational_category,
            headline,
            years_experience,
            specialties,
            operated_equipment,
            declared_experience,
            availability_status,
            contract_modality,
            verif_1_registered,
            verif_2_identity,
            verif_3_theory_completed,
            verif_4_practice_logged,
            verif_5_practical_passed,
            verif_6_external_cert,
            updated_at
          FROM operator_profiles
          WHERE user_id = ${userId}
          LIMIT 1
        `
      : [];

  return {
    user: {
      id: u.id,
      email: u.email,
      role: u.role as UserRole,
      fullName: u.full_name,
      companyName: u.company_name,
      nitOrDocType: u.nit_or_doc_type,
      documentMasked: maskPrivateDocument(u.document_number_private),
      hasPhone: Boolean(u.phone_private),
      city: u.city,
      department: u.department,
      avatarUrl: u.avatar_url,
      createdAt: u.created_at,
    },
    consents: consentsRows[0]
      ? {
          consentDataTreatment: Boolean(consentsRows[0].consent_data_treatment),
          consentPublicDirectory: Boolean(consentsRows[0].consent_public_directory),
          consentPublicPhoto: Boolean(consentsRows[0].consent_public_photo),
          consentShareContact: Boolean(consentsRows[0].consent_share_contact),
          consentPublicPassport: Boolean(consentsRows[0].consent_public_passport),
          policyVersion: consentsRows[0].policy_version,
          acceptedAt: consentsRows[0].accepted_at,
          updatedAt: consentsRows[0].updated_at,
        }
      : null,
    operatorProfile: opRows[0]
      ? {
          publicCode: opRows[0].public_code,
          occupationalCategory: opRows[0].occupational_category,
          headline: opRows[0].headline,
          yearsExperience: Number(opRows[0].years_experience || 0),
          specialties: opRows[0].specialties || [],
          operatedEquipment: opRows[0].operated_equipment || [],
          declaredExperience: opRows[0].declared_experience || [],
          availabilityStatus: opRows[0].availability_status,
          contractModality: opRows[0].contract_modality,
          verificationStates: {
            verif1Registered: Boolean(opRows[0].verif_1_registered),
            verif2Identity: Boolean(opRows[0].verif_2_identity),
            verif3TheoryCompleted: Boolean(opRows[0].verif_3_theory_completed),
            verif4PracticeLogged: Boolean(opRows[0].verif_4_practice_logged),
            verif5PracticalPassed: Boolean(opRows[0].verif_5_practical_passed),
            verif6ExternalCert: Boolean(opRows[0].verif_6_external_cert),
          },
          updatedAt: opRows[0].updated_at,
        }
      : null,
  };
}

export async function handleRegister(request: Request, env: EdgeEnv): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud JSON inválida.");

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const fullName = String(body.fullName || "").trim();
  const role = String(body.role || "worker").trim() as UserRole;
  const companyName = body.companyName ? String(body.companyName).trim() : null;
  const nitOrDocType = String(body.nitOrDocType || (role === "company" ? "NIT" : "CC")).trim();
  const documentNumber = body.documentNumber ? String(body.documentNumber).trim() : null;
  const phone = body.phone ? String(body.phone).trim() : null;
  const city = String(body.city || "Bogotá D.C.").trim();
  const department = String(body.department || "Cundinamarca").trim();
  const occupationalCategory = String(
    body.occupationalCategory || "Operador de Maquinaria y Equipo Industrial"
  ).trim();

  const consentDataTreatment = Boolean(body.consentDataTreatment);
  const consentPublicDirectory = Boolean(body.consentPublicDirectory);
  const consentPublicPhoto = Boolean(body.consentPublicPhoto);
  const consentShareContact = Boolean(body.consentShareContact);
  const consentPublicPassport =
    body.consentPublicPassport === undefined ? true : Boolean(body.consentPublicPassport);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse("Ingresa un correo electrónico válido.");
  }
  if (password.length < 8) {
    return errorResponse("La contraseña debe tener al menos 8 caracteres.");
  }
  if (fullName.length < 3) {
    return errorResponse("Ingresa tu nombre completo o nombre del representante.");
  }
  if (!PUBLIC_SELF_REGISTER_ROLES.includes(role)) {
    return errorResponse("Rol de registro no permitido.");
  }
  if ((role === "company" || role === "partner") && (!companyName || companyName.length < 2)) {
    return errorResponse("Ingresa la razón social de la empresa o entidad aliada.");
  }
  if (!consentDataTreatment) {
    return errorResponse(
      "Debes aceptar la Política de Tratamiento de Datos Personales (Ley 1581 de 2012) para crear tu cuenta.",
      422,
      "CONSENT_REQUIRED"
    );
  }

  const sql = getSql(env);
  const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
  if (existing.length > 0) {
    return errorResponse("Ya existe una cuenta registrada con este correo electrónico.", 409);
  }

  const passwordHash = await hashPassword(password);

  const insertedUsers = await sql`
    INSERT INTO users (
      email,
      password_hash,
      role,
      full_name,
      company_name,
      nit_or_doc_type,
      document_number_private,
      phone_private,
      city,
      department
    ) VALUES (
      ${email},
      ${passwordHash},
      ${role},
      ${fullName},
      ${companyName},
      ${nitOrDocType},
      ${documentNumber},
      ${phone},
      ${city},
      ${department}
    )
    RETURNING id
  `;
  const userId = String(insertedUsers[0].id);

  await sql`
    INSERT INTO privacy_consents (
      user_id,
      consent_data_treatment,
      consent_public_directory,
      consent_public_photo,
      consent_share_contact,
      consent_public_passport,
      policy_version
    ) VALUES (
      ${userId},
      true,
      ${consentPublicDirectory},
      ${consentPublicPhoto},
      ${consentShareContact},
      ${consentPublicPassport},
      'Ley1581-v2026.1'
    )
  `;

  if (role === "worker") {
    const publicCode = generatePublicCode("OP-BRT", [4, 4]);
    await sql`
      INSERT INTO operator_profiles (
        user_id,
        public_code,
        occupational_category,
        verif_1_registered,
        verif_2_identity,
        verif_3_theory_completed,
        verif_4_practice_logged,
        verif_5_practical_passed,
        verif_6_external_cert
      ) VALUES (
        ${userId},
        ${publicCode},
        ${occupationalCategory},
        true,
        false,
        false,
        false,
        false,
        false
      )
    `;
  }

  await recordAuditLog(sql, {
    actorUserId: userId,
    targetUserId: userId,
    actionType: "USER_REGISTERED_AND_LEY1581_ACCEPTED",
    entityType: "user",
    entityId: userId,
    metadata: {
      role,
      policyVersion: "Ley1581-v2026.1",
      consentPublicDirectory,
      consentPublicPhoto,
      consentShareContact,
      consentPublicPassport,
    },
    request,
  });

  const token = await signJwt({ sub: userId, role, email }, env.JWT_SECRET);
  const sessionData = await hydrateUserSession(sql, userId);

  return jsonResponse(
    {
      ok: true,
      token,
      ...sessionData,
    },
    201,
    {
      "Set-Cookie": makeSessionCookie(token, request.url),
    }
  );
}

export async function handleLogin(request: Request, env: EdgeEnv): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud JSON inválida.");

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password) {
    return errorResponse("Ingresa tu correo electrónico y contraseña.");
  }

  const sql = getSql(env);
  const rows = await sql`
    SELECT id, email, role, password_hash, is_active
    FROM users
    WHERE email = ${email}
    LIMIT 1
  `;
  if (rows.length === 0 || !rows[0].is_active) {
    return errorResponse("Credenciales inválidas o cuenta no encontrada.", 401);
  }

  const valid = await verifyPassword(password, String(rows[0].password_hash));
  if (!valid) {
    return errorResponse("Credenciales inválidas o cuenta no encontrada.", 401);
  }

  const userId = String(rows[0].id);
  const role = String(rows[0].role) as UserRole;

  await recordAuditLog(sql, {
    actorUserId: userId,
    targetUserId: userId,
    actionType: "USER_LOGIN",
    entityType: "session",
    entityId: userId,
    metadata: { role },
    request,
  });

  const token = await signJwt({ sub: userId, role, email }, env.JWT_SECRET);
  const sessionData = await hydrateUserSession(sql, userId);

  return jsonResponse(
    {
      ok: true,
      token,
      ...sessionData,
    },
    200,
    {
      "Set-Cookie": makeSessionCookie(token, request.url),
    }
  );
}

export async function handleLogout(request: Request): Promise<Response> {
  return jsonResponse(
    { ok: true },
    200,
    {
      "Set-Cookie": clearSessionCookie(request.url),
    }
  );
}

export async function handleMe(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) {
    return jsonResponse({ ok: true, authenticated: false, user: null }, 200);
  }
  const sql = getSql(env);
  const hydrated = await hydrateUserSession(sql, session.sub);
  if (!hydrated) {
    return jsonResponse(
      { ok: true, authenticated: false, user: null },
      200,
      { "Set-Cookie": clearSessionCookie(request.url) }
    );
  }
  return jsonResponse({
    ok: true,
    authenticated: true,
    ...hydrated,
  });
}

export async function handleGetPrivacyAudit(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Sesión expirada o no autenticada.", 401);

  const sql = getSql(env);
  const hydrated = await hydrateUserSession(sql, session.sub);
  const logs = await sql`
    SELECT
      id,
      action_type,
      entity_type,
      entity_id,
      metadata,
      created_at
    FROM audit_logs
    WHERE actor_user_id = ${session.sub} OR target_user_id = ${session.sub}
    ORDER BY created_at DESC
    LIMIT 25
  `;

  return jsonResponse({
    ok: true,
    consents: hydrated?.consents || null,
    auditLogs: logs.map((l) => ({
      id: l.id,
      actionType: l.action_type,
      entityType: l.entity_type,
      entityId: l.entity_id,
      metadata: l.metadata,
      createdAt: l.created_at,
    })),
  });
}

export async function handleUpdateConsents(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Sesión expirada o no autenticada.", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud JSON inválida.");

  const sql = getSql(env);
  const currentRows = await sql`
    SELECT
      consent_public_directory,
      consent_public_photo,
      consent_share_contact,
      consent_public_passport
    FROM privacy_consents
    WHERE user_id = ${session.sub}
    LIMIT 1
  `;
  if (currentRows.length === 0) {
    return errorResponse("Registro de consentimientos no encontrado.", 404);
  }
  const prev = currentRows[0];

  const nextDirectory =
    body.consentPublicDirectory !== undefined
      ? Boolean(body.consentPublicDirectory)
      : Boolean(prev.consent_public_directory);
  const nextPhoto =
    body.consentPublicPhoto !== undefined
      ? Boolean(body.consentPublicPhoto)
      : Boolean(prev.consent_public_photo);
  const nextContact =
    body.consentShareContact !== undefined
      ? Boolean(body.consentShareContact)
      : Boolean(prev.consent_share_contact);
  const nextPassport =
    body.consentPublicPassport !== undefined
      ? Boolean(body.consentPublicPassport)
      : Boolean(prev.consent_public_passport);

  await sql`
    UPDATE privacy_consents
    SET
      consent_public_directory = ${nextDirectory},
      consent_public_photo = ${nextPhoto},
      consent_share_contact = ${nextContact},
      consent_public_passport = ${nextPassport},
      updated_at = now()
    WHERE user_id = ${session.sub}
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: session.sub,
    actionType: "LEY1581_CONSENT_UPDATED",
    entityType: "privacy_consents",
    entityId: session.sub,
    metadata: {
      previous: {
        consentPublicDirectory: Boolean(prev.consent_public_directory),
        consentPublicPhoto: Boolean(prev.consent_public_photo),
        consentShareContact: Boolean(prev.consent_share_contact),
        consentPublicPassport: Boolean(prev.consent_public_passport),
      },
      updated: {
        consentPublicDirectory: nextDirectory,
        consentPublicPhoto: nextPhoto,
        consentShareContact: nextContact,
        consentPublicPassport: nextPassport,
      },
    },
    request,
  });

  const hydrated = await hydrateUserSession(sql, session.sub);
  return jsonResponse({
    ok: true,
    consents: hydrated?.consents || null,
  });
}
