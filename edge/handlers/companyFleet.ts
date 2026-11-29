import { EdgeEnv, errorResponse, getSql, jsonResponse } from "../db";
import { generatePublicCode } from "../crypto";
import { recordAuditLog, requireSession } from "../audit";

export async function handleGetCompanyFleet(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Inicia sesión para consultar tus equipos y frentes.", 401);

  const sql = getSql(env);
  const items = await sql`
    SELECT
      id,
      qr_code,
      equipment_name,
      manufacturer,
      model,
      serial_or_internal_code,
      nominal_capacity,
      project_name,
      project_location,
      operational_status,
      horometer_hours,
      catalog_product_id,
      created_at,
      updated_at
    FROM company_fleet_records
    WHERE company_user_id = ${session.sub}
    ORDER BY created_at DESC
  `;

  return jsonResponse({
    ok: true,
    fleet: items.map((item) => ({
      id: item.id,
      qrCode: item.qr_code,
      equipmentName: item.equipment_name,
      manufacturer: item.manufacturer,
      model: item.model,
      serialOrInternalCode: item.serial_or_internal_code,
      nominalCapacity: item.nominal_capacity,
      projectName: item.project_name,
      projectLocation: item.project_location,
      operationalStatus: item.operational_status,
      horometerHours: Number(item.horometer_hours || 0),
      catalogProductId: item.catalog_product_id,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    })),
  });
}

export async function handleCreateCompanyFleet(request: Request, env: EdgeEnv): Promise<Response> {
  const session = await requireSession(request, env);
  if (!session) return errorResponse("Inicia sesión para registrar equipos.", 401);
  if (!["company", "partner", "admin"].includes(session.role)) {
    return errorResponse("Solo cuentas empresariales o aliadas pueden registrar equipos corporativos.", 403);
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return errorResponse("Solicitud JSON inválida.");

  const equipmentName = String(body.equipmentName || "").trim();
  const manufacturer = String(body.manufacturer || "").trim();
  const model = String(body.model || "").trim();
  const serialOrInternalCode = String(body.serialOrInternalCode || "").trim();
  const nominalCapacity = String(body.nominalCapacity || "").trim();
  const projectName = String(body.projectName || "").trim();
  const projectLocation = String(body.projectLocation || "Bogotá D.C.").trim();
  const horometerHours = Math.max(0, Number(body.horometerHours || 0));

  if (!equipmentName || !manufacturer || !model || !serialOrInternalCode || !projectName) {
    return errorResponse(
      "Completa el nombre del equipo, fabricante, modelo, serial/código interno y frente de obra."
    );
  }

  const sql = getSql(env);
  const qrCode = generatePublicCode("EQ-BRT", [4, 4]);

  const inserted = await sql`
    INSERT INTO company_fleet_records (
      company_user_id,
      qr_code,
      equipment_name,
      manufacturer,
      model,
      serial_or_internal_code,
      nominal_capacity,
      project_name,
      project_location,
      operational_status,
      horometer_hours
    ) VALUES (
      ${session.sub},
      ${qrCode},
      ${equipmentName},
      ${manufacturer},
      ${model},
      ${serialOrInternalCode},
      ${nominalCapacity || "Estándar industrial"},
      ${projectName},
      ${projectLocation},
      'operativo',
      ${horometerHours}
    )
    RETURNING id, qr_code
  `;

  await recordAuditLog(sql, {
    actorUserId: session.sub,
    targetUserId: session.sub,
    actionType: "COMPANY_EQUIPMENT_REGISTERED",
    entityType: "company_fleet_records",
    entityId: String(inserted[0].id),
    metadata: { qrCode, equipmentName, manufacturer, model, projectName },
    request,
  });

  return jsonResponse(
    {
      ok: true,
      id: inserted[0].id,
      qrCode: inserted[0].qr_code,
    },
    201
  );
}
