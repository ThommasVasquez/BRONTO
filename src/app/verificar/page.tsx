"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  MapPin,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

interface VerifiedCredentialPayload {
  verificationCode: string;
  credentialKind:
    | "constancia_capacitacion"
    | "acta_evaluacion_practica"
    | "certificacion_externa_verificada";
  credentialClassificationLabel: string;
  title: string;
  scopeDescription: string;
  equipmentCategories: string[];
  hoursIntensity: number;
  theoryResult: number | null;
  practicalResult: number | null;
  holderName: string;
  holderLocation: string;
  operatorPublicCode: string | null;
  issuingEntity: string;
  issuingEntityNit: string | null;
  isOfficialAccreditedOrg: boolean;
  authorizedSignerName: string;
  authorizedSignerRole: string;
  externalReferenceCode: string | null;
  issuedAt: string;
  expiresAt: string | null;
  status: string;
  cryptographicValid: boolean;
  signatureFingerprint: string;
}

interface VerifiedPassportPayload {
  publicCode: string;
  holderName: string;
  location: string;
  occupationalCategory: string;
  yearsExperience: number;
  specialties: string[];
  operatedEquipment: string[];
  verificationStates: {
    verif1Registered: boolean;
    verif2Identity: boolean;
    verif3TheoryCompleted: boolean;
    verif4PracticeLogged: boolean;
    verif5PracticalPassed: boolean;
    verif6ExternalCert: boolean;
  };
  activeCredentials: Array<{
    verificationCode: string;
    credentialKind: string;
    title: string;
    hoursIntensity: number;
    issuingEntity: string;
    isOfficialAccreditedOrg: boolean;
    issuedAt: string;
    status: string;
  }>;
}

function VerificationContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("codigo") || "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{
    found: boolean;
    queriedCode: string;
    lookupType?: "credential" | "operator_passport";
    restrictedByPrivacy?: boolean;
    message?: string;
    credential?: VerifiedCredentialPayload;
    passport?: VerifiedPassportPayload;
  } | null>(null);

  const runVerification = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/verify?code=${encodeURIComponent(clean)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "No fue posible consultar el código solicitado.");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setErrorMsg("Error de red al conectar con el verificador criptográfico.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setCodeInput(initialCode);
      runVerification(initialCode);
    }
  }, [initialCode, runVerification]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(codeInput);
  };

  return (
    <div className="py-8 sm:py-12 pb-24 bg-[#131518] min-h-screen">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Breadcrumbs
          items={[
            { label: "Academia Técnica", href: "/capacitacion" },
            { label: "Consulta Pública de Verificación" },
          ]}
        />

        {/* Cabecera y Buscador */}
        <section className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-7 sm:p-11 shadow-xl">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-semibold">
              <QrCode className="w-3.5 h-3.5" />
              Verificador Criptográfico Oficial BRONTO®
            </span>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Validación pública de constancias y pasaportes
            </h1>

            <p className="text-sm sm:text-base text-[#A7B1BE] leading-relaxed">
              Interventorías, áreas HSE y empresas contratantes pueden comprobar en tiempo real la
              autenticidad, alcance normativo, entidad emisora y vigencia de cualquier código{" "}
              <code className="text-white font-mono">BRT-VER</code>,{" "}
              <code className="text-white font-mono">BRT-PRA</code> u{" "}
              <code className="text-white font-mono">OP-BRT</code>.
            </p>

            <form
              onSubmit={handleSubmit}
              className="pt-3 flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E99A6] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Ej: BRT-VER-XXXX-XXXX u OP-BRT-XXXX-XXXX"
                  className="w-full pl-11 pr-4 py-3.5 bg-[#14171C] rounded-full border border-white/[0.1] text-sm text-white font-mono uppercase placeholder:normal-case placeholder:font-sans placeholder:text-[#6C7785] focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-7 py-3.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-[#FF5F00]/20 transition-all shrink-0"
              >
                {loading ? "Consultando..." : "Verificar código"}
              </button>
            </form>
          </div>
        </section>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-950/50 border border-red-500/30 text-red-200 text-sm text-center">
            {errorMsg}
          </div>
        )}

        {/* Resultado No Encontrado */}
        {result && !result.found && (
          <section className="bg-[#1E232A] rounded-3xl border border-amber-500/30 p-8 text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-amber-400 mx-auto" />
            <h2 className="text-xl font-bold text-white">
              No existe ningún documento activo con el código {result.queriedCode}
            </h2>
            <p className="text-sm text-[#A7B1BE] max-w-lg mx-auto">
              Verifica que el código esté escrito exactamente como aparece en el soporte digital o
              carnet QR. Si sospechas de adulteración documental, repórtalo a nuestra mesa de
              cumplimiento.
            </p>
          </section>
        )}

        {/* Resultado Restringido por Ley 1581 */}
        {result && result.found && result.restrictedByPrivacy && (
          <section className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-8 text-center space-y-3">
            <Lock className="w-10 h-10 text-[#FF5F00] mx-auto" />
            <h2 className="text-xl font-bold text-white">Consulta restringida por el titular</h2>
            <p className="text-sm text-[#A7B1BE] max-w-lg mx-auto">{result.message}</p>
          </section>
        )}

        {/* Resultado 1: Credencial Específica */}
        {result && result.found && !result.restrictedByPrivacy && result.credential && (
          <section className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-10 space-y-6 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-5">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    result.credential.status === "vigente" && result.credential.cryptographicValid
                      ? "bg-emerald-950/80 border border-emerald-500/40 text-emerald-400"
                      : "bg-amber-950/80 border border-amber-500/40 text-amber-400"
                  }`}
                >
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-mono text-[#A7B1BE] block">
                    Código verificado: {result.credential.verificationCode}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    {result.credential.status === "vigente"
                      ? "Registro Auténtico y Vigente"
                      : `Estado del Documento: ${result.credential.status.toUpperCase()}`}
                  </h2>
                </div>
              </div>

              <div className="px-4 py-2 rounded-2xl bg-[#14171C] border border-white/[0.07] text-xs font-mono text-[#D0D7E2]">
                Firma HMAC-SHA256:{" "}
                <strong
                  className={
                    result.credential.cryptographicValid ? "text-emerald-400" : "text-red-400"
                  }
                >
                  {result.credential.cryptographicValid ? "VÁLIDA" : "INVÁLIDA"}
                </strong>{" "}
                ({result.credential.signatureFingerprint})
              </div>
            </div>

            {/* Distinción Normativa Obligatoria */}
            <div
              className={`p-4 sm:p-5 rounded-2xl border flex items-start gap-3.5 ${
                result.credential.isOfficialAccreditedOrg
                  ? "bg-sky-950/40 border-sky-500/30 text-sky-100"
                  : "bg-[#14171C] border-[#FF5F00]/35 text-[#D0D7E2]"
              }`}
            >
              <AlertTriangle className="w-5 h-5 text-[#FF5F00] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm">
                <strong className="text-white block">
                  Clasificación normativa: {result.credential.credentialClassificationLabel}
                </strong>
                <p className="text-[#A7B1BE] leading-relaxed">
                  {result.credential.scopeDescription}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06]">
                <span className="text-xs text-[#8E99A6] block">Titular acreditado</span>
                <strong className="text-base text-white mt-0.5 block">
                  {result.credential.holderName}
                </strong>
                <span className="text-xs text-[#A7B1BE]">{result.credential.holderLocation}</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06]">
                <span className="text-xs text-[#8E99A6] block">Programa / Documento</span>
                <strong className="text-sm text-white mt-0.5 block">
                  {result.credential.title}
                </strong>
              </div>

              <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06]">
                <span className="text-xs text-[#8E99A6] block">Intensidad y resultados</span>
                <strong className="text-base font-mono text-white mt-0.5 block">
                  {result.credential.hoursIntensity} horas
                </strong>
                <span className="text-xs text-[#A7B1BE]">
                  {result.credential.theoryResult !== null &&
                    `Teoría: ${result.credential.theoryResult}/100 `}
                  {result.credential.practicalResult !== null &&
                    `• Práctica: ${result.credential.practicalResult}/100`}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06]">
                <span className="text-xs text-[#8E99A6] block">Entidad emisora</span>
                <strong className="text-sm text-white mt-0.5 block">
                  {result.credential.issuingEntity}
                </strong>
                {result.credential.issuingEntityNit && (
                  <span className="text-xs font-mono text-[#8E99A6]">
                    NIT {result.credential.issuingEntityNit}
                  </span>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06]">
                <span className="text-xs text-[#8E99A6] block">Responsable autorizador</span>
                <strong className="text-sm text-white mt-0.5 block">
                  {result.credential.authorizedSignerName}
                </strong>
                <span className="text-xs text-[#A7B1BE]">
                  {result.credential.authorizedSignerRole}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06]">
                <span className="text-xs text-[#8E99A6] block">Fechas de expedición y vigencia</span>
                <strong className="text-sm font-mono text-white mt-0.5 block">
                  Emitido: {new Date(result.credential.issuedAt).toLocaleDateString("es-CO")}
                </strong>
                <span className="text-xs text-[#A7B1BE]">
                  {result.credential.expiresAt
                    ? `Vence: ${new Date(result.credential.expiresAt).toLocaleDateString("es-CO")}`
                    : "Registro formativo permanente"}
                </span>
              </div>
            </div>

            {result.credential.operatorPublicCode && (
              <div className="pt-2 flex items-center justify-between text-xs text-[#A7B1BE]">
                <span>
                  Datos sensibles protegidos conforme a la Ley 1581 de 2012 (cédula y contacto
                  ocultos).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const opCode = result.credential!.operatorPublicCode!;
                    setCodeInput(opCode);
                    runVerification(opCode);
                  }}
                  className="text-[#FF5F00] font-semibold hover:underline"
                >
                  Consultar Pasaporte completo ({result.credential.operatorPublicCode}) &rarr;
                </button>
              </div>
            )}
          </section>
        )}

        {/* Resultado 2: Pasaporte Digital Completo */}
        {result && result.found && !result.restrictedByPrivacy && result.passport && (
          <section className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-10 space-y-6 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
              <div>
                <span className="px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-mono font-semibold">
                  {result.passport.publicCode}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
                  {result.passport.holderName}
                </h2>
                <p className="text-sm text-[#A7B1BE] flex items-center gap-2 mt-1">
                  <span>{result.passport.occupationalCategory}</span>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF5F00]" />
                    {result.passport.location}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#8E99A6] block">Experiencia declarada</span>
                <strong className="text-xl font-bold text-white font-mono">
                  {result.passport.yearsExperience} años
                </strong>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white mb-3">
                Estados verificados del titular (1 a 6)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {[
                  { n: 1, l: "Perfil registrado", ok: result.passport.verificationStates.verif1Registered },
                  { n: 2, l: "Identidad verificada", ok: result.passport.verificationStates.verif2Identity },
                  { n: 3, l: "Teoría aprobada", ok: result.passport.verificationStates.verif3TheoryCompleted },
                  { n: 4, l: "Práctica registrada", ok: result.passport.verificationStates.verif4PracticeLogged },
                  { n: 5, l: "Práctica aprobada", ok: result.passport.verificationStates.verif5PracticalPassed },
                  { n: 6, l: "Cert. externa verif.", ok: result.passport.verificationStates.verif6ExternalCert },
                ].map((s) => (
                  <div
                    key={s.n}
                    className={`p-3 rounded-2xl border text-xs ${
                      s.ok
                        ? "bg-[#282F39] border-[#FF5F00]/40 text-white"
                        : "bg-[#14171C] border-white/[0.05] text-[#6C7785]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px]">0{s.n}</span>
                      {s.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5F00]" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <strong className="block leading-snug">{s.l}</strong>
                  </div>
                ))}
              </div>
            </div>

            {result.passport.activeCredentials.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-white">
                  Constancias y actas vigentes asociadas
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.passport.activeCredentials.map((c) => (
                    <button
                      key={c.verificationCode}
                      type="button"
                      onClick={() => {
                        setCodeInput(c.verificationCode);
                        runVerification(c.verificationCode);
                      }}
                      className="p-4 rounded-2xl bg-[#14171C] hover:bg-[#282F39] border border-white/[0.07] text-left transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#FF5F00] font-mono font-semibold">
                          {c.verificationCode}
                        </span>
                        <span className="text-[#8E99A6] font-mono">{c.hoursIntensity}h</span>
                      </div>
                      <div className="text-sm font-bold text-white">{c.title}</div>
                      <div className="text-xs text-[#A7B1BE]">Emisor: {c.issuingEntity}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Pie Informativo Legal */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-3xl bg-[#1E232A] border border-white/[0.07] space-y-1.5">
            <FileCheck2 className="w-5 h-5 text-[#FF5F00]" />
            <h3 className="text-sm font-bold text-white">Constancias propias vs. Certificaciones</h3>
            <p className="text-xs text-[#A7B1BE] leading-relaxed">
              Diferenciamos estrictamente las constancias formativas BRONTO® de las certificaciones
              de competencias laborales expedidas por organismos acreditados.
            </p>
          </div>
          <div className="p-5 rounded-3xl bg-[#1E232A] border border-white/[0.07] space-y-1.5">
            <Award className="w-5 h-5 text-[#FF5F00]" />
            <h3 className="text-sm font-bold text-white">Firma digital verificable</h3>
            <p className="text-xs text-[#A7B1BE] leading-relaxed">
              Cada documento posee código alfanumérico irrepetible y huella criptográfica HMAC
              validada en el servidor al momento de la consulta.
            </p>
          </div>
          <div className="p-5 rounded-3xl bg-[#1E232A] border border-white/[0.07] space-y-1.5">
            <Lock className="w-5 h-5 text-[#FF5F00]" />
            <h3 className="text-sm font-bold text-white">Cumplimiento Ley 1581 de 2012</h3>
            <p className="text-xs text-[#A7B1BE] leading-relaxed">
              Protegemos la intimidad del trabajador: la consulta pública oculta documento de
              identidad, teléfono y correo, y queda registrada en auditoría.
            </p>
          </div>
        </section>

        <div className="text-center">
          <Link
            href="/pasaporte"
            className="text-xs sm:text-sm font-semibold text-[#FF5F00] hover:underline"
          >
            ¿Eres operador o técnico? Crea o administra tu Pasaporte Digital aquí &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerificarPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 bg-[#131518] min-h-screen text-center text-sm text-[#A7B1BE]">
          Inicializando verificador criptográfico...
        </div>
      }
    >
      <VerificationContent />
    </Suspense>
  );
}
