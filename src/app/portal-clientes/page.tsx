"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { DynastesBeetleSymbol } from "@/components/common/BrandLogo";
import { coursesData } from "@/data/coursesData";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  HardHat,
  LogOut,
  MapPin,
  PhoneCall,
  Plus,
  QrCode,
  ShieldCheck,
  Wrench,
} from "lucide-react";

interface CompanyFleetRecord {
  id: string;
  qrCode: string;
  equipmentName: string;
  manufacturer: string;
  model: string;
  serialOrInternalCode: string;
  nominalCapacity: string;
  projectName: string;
  projectLocation: string;
  operationalStatus: "operativo" | "en_mantenimiento" | "fuera_de_servicio";
  horometerHours: number;
  createdAt: string;
}

export default function ClientPortalPage() {
  const router = useRouter();
  const { account, isLoggedIn, isLoadingSession, logout, authFetch } = useClientAuth();

  const [fleet, setFleet] = useState<CompanyFleetRecord[]>([]);
  const [loadingFleet, setLoadingFleet] = useState(false);
  const [showAddEquipment, setShowAddEquipment] = useState(false);

  const [sentTalentRequests, setSentTalentRequests] = useState<
    Array<{
      id: string;
      operatorName: string;
      publicCode: string;
      occupationalCategory: string;
      projectOrRole: string;
      city: string;
      status: string;
      authorizedEmail: string | null;
      authorizedPhone: string | null;
    }>
  >([]);
  const [myOpportunities, setMyOpportunities] = useState<
    Array<{
      id: string;
      title: string;
      city: string;
      status: string;
      applicants: Array<{
        applicationId: string;
        operatorName: string;
        publicCode: string;
        yearsExperience: number;
        practicalPassed: boolean;
        email: string | null;
        phone: string | null;
      }>;
    }>
  >([]);

  // Formulario real de registro de equipo empresarial
  const [eqName, setEqName] = useState("");
  const [eqManufacturer, setEqManufacturer] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqSerial, setEqSerial] = useState("");
  const [eqCapacity, setEqCapacity] = useState("");
  const [eqProject, setEqProject] = useState("");
  const [eqLocation, setEqLocation] = useState("Bogotá D.C.");
  const [eqHours, setEqHours] = useState("0");
  const [savingEq, setSavingEq] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Formulario de Evaluación Práctica para Aliados / Instructores
  const [opIdentifier, setOpIdentifier] = useState("");
  const [evalCourseId, setEvalCourseId] = useState(coursesData[0]?.id || "excavadora-orugas");
  const [evalScore, setEvalScore] = useState("90");
  const [evalEquipment, setEvalEquipment] = useState("");
  const [evalObservations, setEvalObservations] = useState("");
  const [evalVerifyIdentity, setEvalVerifyIdentity] = useState(true);
  const [issuingPractical, setIssuingPractical] = useState(false);

  const loadFleet = useCallback(async () => {
    if (!account || account.role === "worker") return;
    setLoadingFleet(true);
    try {
      const res = await authFetch("/api/company/fleet");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setFleet(data.fleet || []);
      }
    } finally {
      setLoadingFleet(false);
    }
  }, [account, authFetch]);

  useEffect(() => {
    if (account && account.role !== "worker") {
      loadFleet();
      authFetch("/api/talent/my-activity")
        .then((r) => r.json())
        .then((d) => {
          if (d?.ok) {
            setSentTalentRequests(d.sentRequests || []);
            setMyOpportunities(d.myOpportunities || []);
          }
        })
        .catch(() => {});
    }
  }, [account, loadFleet, authFetch]);

  const handleCreateEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEq(true);
    setFeedbackMsg(null);
    try {
      const res = await authFetch("/api/company/fleet", {
        method: "POST",
        body: JSON.stringify({
          equipmentName: eqName,
          manufacturer: eqManufacturer,
          model: eqModel,
          serialOrInternalCode: eqSerial,
          nominalCapacity: eqCapacity,
          projectName: eqProject,
          projectLocation: eqLocation,
          horometerHours: Number(eqHours || 0),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setFeedbackMsg({
          type: "ok",
          text: `Equipo registrado con identificador QR único ${data.qrCode}.`,
        });
        setEqName("");
        setEqManufacturer("");
        setEqModel("");
        setEqSerial("");
        setEqCapacity("");
        setEqProject("");
        setEqHours("0");
        setShowAddEquipment(false);
        await loadFleet();
      } else {
        setFeedbackMsg({
          type: "err",
          text: data.error || "No fue posible registrar el equipo.",
        });
      }
    } finally {
      setSavingEq(false);
    }
  };

  const handleIssuePractical = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssuingPractical(true);
    setFeedbackMsg(null);
    try {
      const res = await authFetch("/api/credentials/issue-practical", {
        method: "POST",
        body: JSON.stringify({
          operatorIdentifier: opIdentifier.trim(),
          courseId: evalCourseId,
          practicalScore: Number(evalScore),
          practiceEquipment: evalEquipment.trim(),
          observations: evalObservations.trim(),
          verifyIdentity: evalVerifyIdentity,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setFeedbackMsg({
          type: "ok",
          text: data.passedPractical
            ? `Evaluación práctica aprobada registrada para ${data.operatorName}. Acta emitida con código verificable: ${data.verificationCode}`
            : `Sesión práctica registrada para ${data.operatorName}.`,
        });
        setOpIdentifier("");
        setEvalEquipment("");
        setEvalObservations("");
      } else {
        setFeedbackMsg({
          type: "err",
          text: data.error || "Error al registrar la evaluación práctica.",
        });
      }
    } finally {
      setIssuingPractical(false);
    }
  };

  if (isLoadingSession) {
    return (
      <div className="py-20 bg-[#131518] min-h-screen flex items-center justify-center">
        <div className="text-sm text-[#A7B1BE]">Cargando sesión institucional...</div>
      </div>
    );
  }

  if (!isLoggedIn || !account) {
    return (
      <div className="py-10 pb-24 bg-[#131518] min-h-screen">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Panel Empresarial y Aliados" }]} />
          <div className="my-14 max-w-xl mx-auto bg-[#1E232A] rounded-3xl border border-white/[0.08] p-8 sm:p-10 text-center space-y-6">
            <DynastesBeetleSymbol className="w-14 h-14 mx-auto" size={64} />
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Panel Corporativo y de Aliados
              </h1>
              <p className="text-sm text-[#A7B1BE] leading-relaxed">
                Inicia sesión con tu cuenta empresarial o centro de entrenamiento aliado para
                administrar maquinaria con identificación QR, frentes activos y evaluaciones
                prácticas.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-sm shadow-lg shadow-[#FF5F00]/20 transition-all"
              >
                <span>Iniciar sesión o registrarse</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/verificar"
                className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white font-medium text-sm transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#FF5F00]" />
                <span>Verificar operador</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (account.role === "worker") {
    return (
      <div className="py-10 pb-24 bg-[#131518] min-h-screen">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Redirección de Perfil" }]} />
          <div className="my-14 max-w-xl mx-auto bg-[#1E232A] rounded-3xl border border-white/[0.08] p-8 sm:p-10 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-[#FF5F00]/15 border border-[#FF5F00]/30 flex items-center justify-center text-[#FF5F00] mx-auto">
              <HardHat className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-white">
              Hola, {account.fullName}
            </h1>
            <p className="text-sm text-[#A7B1BE] leading-relaxed">
              Tu cuenta corresponde a un perfil técnico de Operador/Estudiante. Gestiona tus
              cursos, estados de verificación, constancias y privacidad Ley 1581 desde tu Pasaporte
              Digital.
            </p>
            <Link
              href="/pasaporte"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-sm"
            >
              <span>Ir a mi Pasaporte Digital</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isPartnerOrAdmin = ["partner", "instructor", "admin"].includes(account.role);
  const uniqueProjects = Array.from(new Set(fleet.map((f) => f.projectName)));
  const totalHours = fleet.reduce((sum, f) => sum + f.horometerHours, 0);

  return (
    <div className="py-8 sm:py-10 pb-24 bg-[#131518] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Panel Institucional" },
            { label: account.companyName || account.fullName },
          ]}
        />

        {/* Cabecera Corporativa */}
        <div className="py-7 border-b border-white/[0.07] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FF5F00]/15 border border-[#FF5F00]/35 flex items-center justify-center text-[#FF5F00] shrink-0">
              {isPartnerOrAdmin ? <Award className="w-7 h-7" /> : <Building2 className="w-7 h-7" />}
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5F00]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isPartnerOrAdmin
                  ? "Centro de Entrenamiento / Evaluador Aliado"
                  : "Cuenta Empresarial Registrada"}
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white mt-0.5">
                {account.companyName || account.fullName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#A7B1BE]">
                {account.documentMasked && (
                  <span>
                    {account.nitOrDocType}: <strong className="text-white font-mono">{account.documentMasked}</strong>
                  </span>
                )}
                <span>&bull;</span>
                <span>
                  Responsable: <strong className="text-white">{account.fullName}</strong>
                </span>
                <span>&bull;</span>
                <span>
                  Ubicación: <strong className="text-white">{account.city}, {account.department}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/verificar"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E232A] hover:bg-[#282F39] border border-white/[0.08] text-xs font-semibold text-white transition-colors"
            >
              <QrCode className="w-4 h-4 text-[#FF5F00]" />
              <span>Verificar credenciales</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowAddEquipment(!showAddEquipment)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-xs sm:text-sm transition-colors shadow-lg shadow-[#FF5F00]/20"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar equipo con QR</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E232A] hover:bg-red-950/50 border border-white/[0.08] hover:border-red-500/40 text-[#A7B1BE] hover:text-red-200 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        </div>

        {feedbackMsg && (
          <div
            className={`my-6 p-4 rounded-2xl border text-xs sm:text-sm flex items-center gap-3 ${
              feedbackMsg.type === "ok"
                ? "bg-emerald-950/50 border-emerald-500/30 text-emerald-200"
                : "bg-red-950/50 border-red-500/30 text-red-200"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* Indicadores Reales */}
        <div className="py-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6">
            <span className="text-xs font-medium text-[#A7B1BE]">Equipos registrados con QR</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-white tabular-nums">{fleet.length}</span>
              <span className="text-xs text-[#FF5F00] font-semibold">Base PostgreSQL activa</span>
            </div>
          </div>
          <div className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6">
            <span className="text-xs font-medium text-[#A7B1BE]">Frentes de obra vinculados</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-white tabular-nums">
                {uniqueProjects.length}
              </span>
              <span className="text-xs text-[#A7B1BE]">{account.city}</span>
            </div>
          </div>
          <div className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6">
            <span className="text-xs font-medium text-[#A7B1BE]">Horómetro consolidado</span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-white tabular-nums">{totalHours}</span>
              <span className="text-xs text-[#A7B1BE]">Horas reportadas</span>
            </div>
          </div>
        </div>

        {/* Formulario desplegable de Registro de Equipo con QR */}
        {showAddEquipment && (
          <form
            onSubmit={handleCreateEquipment}
            className="mb-8 bg-[#1E232A] rounded-3xl border border-[#FF5F00]/30 p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Registrar maquinaria o herramienta en inventario QR
                </h2>
                <p className="text-xs text-[#A7B1BE]">
                  Genera un código único EQ-BRT verificable para ficha técnica e inspecciones.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Nombre del equipo *
                </label>
                <input
                  type="text"
                  required
                  value={eqName}
                  onChange={(e) => setEqName(e.target.value)}
                  placeholder="Ej: Excavadora Hidráulica 20T"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Fabricante / Marca *
                </label>
                <input
                  type="text"
                  required
                  value={eqManufacturer}
                  onChange={(e) => setEqManufacturer(e.target.value)}
                  placeholder="Ej: Caterpillar / Komatsu"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Modelo *
                </label>
                <input
                  type="text"
                  required
                  value={eqModel}
                  onChange={(e) => setEqModel(e.target.value)}
                  placeholder="Ej: 320 GC"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Serial o código interno *
                </label>
                <input
                  type="text"
                  required
                  value={eqSerial}
                  onChange={(e) => setEqSerial(e.target.value)}
                  placeholder="Ej: CAT320-084"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Capacidad nominal
                </label>
                <input
                  type="text"
                  value={eqCapacity}
                  onChange={(e) => setEqCapacity(e.target.value)}
                  placeholder="Ej: 20 Toneladas / Balde 1.0 m³"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Frente de obra asignado *
                </label>
                <input
                  type="text"
                  required
                  value={eqProject}
                  onChange={(e) => setEqProject(e.target.value)}
                  placeholder="Ej: Patio Central / Frente Vial"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Ubicación
                </label>
                <input
                  type="text"
                  value={eqLocation}
                  onChange={(e) => setEqLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Horómetro actual (h)
                </label>
                <input
                  type="number"
                  min={0}
                  value={eqHours}
                  onChange={(e) => setEqHours(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddEquipment(false)}
                className="px-5 py-2.5 rounded-full bg-[#282F39] text-white text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingEq}
                className="px-6 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold"
              >
                {savingEq ? "Guardando..." : "Guardar y generar código QR"}
              </button>
            </div>
          </form>
        )}

        {/* Panel exclusivo Aliados / Instructores: Registro de Evaluación Práctica Presencial */}
        {isPartnerOrAdmin && (
          <section className="mb-10 bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div>
                <span className="text-xs font-semibold text-[#FF5F00]">
                  Trazabilidad de Entrenamiento Presencial
                </span>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  Registrar práctica y emitir Acta de Evaluación Presencial
                </h2>
                <p className="text-xs text-[#A7B1BE] mt-0.5">
                  Actualiza los estados 4 y 5 del Pasaporte Digital del operador dejando constancia
                  auditada del instructor y el equipo utilizado.
                </p>
              </div>
            </div>

            <form onSubmit={handleIssuePractical} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Código Pasaporte (OP-BRT-...) o correo del operador *
                </label>
                <input
                  type="text"
                  required
                  value={opIdentifier}
                  onChange={(e) => setOpIdentifier(e.target.value)}
                  placeholder="OP-BRT-XXXX-XXXX o correo"
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Programa evaluado en pista *
                </label>
                <select
                  value={evalCourseId}
                  onChange={(e) => setEvalCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  {coursesData.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.hours}h)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Puntaje (0-100) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={evalScore}
                    onChange={(e) => setEvalScore(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Equipo empleado *
                  </label>
                  <input
                    type="text"
                    required
                    value={evalEquipment}
                    onChange={(e) => setEvalEquipment(e.target.value)}
                    placeholder="CAT 320D Patio"
                    className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <input
                  type="text"
                  value={evalObservations}
                  onChange={(e) => setEvalObservations(e.target.value)}
                  placeholder="Observaciones técnicas de maniobra, seguridad preoperacional y control de carga..."
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[#D0D7E2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evalVerifyIdentity}
                    onChange={(e) => setEvalVerifyIdentity(e.target.checked)}
                    className="accent-[#FF5F00] w-4 h-4"
                  />
                  <span>Identidad verificada presencialmente</span>
                </label>

                <button
                  type="submit"
                  disabled={issuingPractical}
                  className="px-5 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold shrink-0"
                >
                  {issuingPractical ? "Emitiendo..." : "Emitir acta firmada"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Listado Real de Equipos Corporativos */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Inventario de equipos y frentes activos</h2>
            <Link
              href="/cotizar"
              className="text-xs font-semibold text-[#FF5F00] hover:underline"
            >
              Solicitar maquinaria en alquiler BRONTO® &rarr;
            </Link>
          </div>

          {loadingFleet ? (
            <div className="p-10 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center text-sm text-[#A7B1BE]">
              Consultando equipos registrados...
            </div>
          ) : fleet.length === 0 ? (
            <div className="p-10 sm:p-12 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#282F39] flex items-center justify-center text-[#FF5F00] mx-auto">
                <Wrench className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-lg font-bold text-white">
                  Aún no has registrado equipos en tu cuenta
                </h3>
                <p className="text-xs sm:text-sm text-[#A7B1BE] leading-relaxed">
                  Registra tus máquinas o herramientas propias para asignarles identificación QR
                  única, o solicita alquiler de equipos certificados del catálogo BRONTO®.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddEquipment(true)}
                  className="px-5 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold"
                >
                  Registrar primer equipo con QR
                </button>
                <Link
                  href="/catalogo"
                  className="px-5 py-2.5 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white text-xs font-semibold"
                >
                  Explorar catálogo de alquiler
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fleet.map((eq) => (
                <div
                  key={eq.id}
                  className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-mono font-semibold">
                        {eq.qrCode}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                        {eq.operationalStatus === "operativo" ? "Operativo" : eq.operationalStatus}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      {eq.equipmentName} &bull; {eq.manufacturer} {eq.model}
                    </h3>
                    <p className="text-xs text-[#A7B1BE]">
                      Serial/Interno: <strong className="text-white font-mono">{eq.serialOrInternalCode}</strong>{" "}
                      &bull; Capacidad: <strong className="text-white">{eq.nominalCapacity}</strong>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs text-[#A7B1BE]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FF5F00]" />
                      {eq.projectName} ({eq.projectLocation})
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-white">
                      <Clock className="w-3.5 h-3.5 text-[#FF5F00]" />
                      {eq.horometerHours} h
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Gestión de Talento Técnico y Vacantes Corporativas */}
        <section className="mt-10 bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <span className="text-xs font-semibold text-[#FF5F00]">
                Directorio de Talento Técnico Verificado
              </span>
              <h2 className="text-xl font-bold text-white mt-0.5">
                Contratación de operadores, solicitudes y vacantes
              </h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/talento"
                className="px-4 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Buscar operadores en el catálogo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/talento?vista=vacantes"
                className="px-4 py-2.5 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white text-xs font-semibold"
              >
                Publicar vacante
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">
                Solicitudes de contacto enviadas ({sentTalentRequests.length})
              </h3>
              {sentTalentRequests.length === 0 ? (
                <p className="text-xs text-[#8E99A6] p-4 rounded-2xl bg-[#14171C]">
                  Aún no has enviado solicitudes de contratación a operadores del directorio.
                </p>
              ) : (
                sentTalentRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06] space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-white text-sm">{req.operatorName}</strong>
                      <span className="font-mono text-[#FF5F00]">{req.publicCode}</span>
                    </div>
                    <p className="text-[#A7B1BE]">
                      Cargo: {req.projectOrRole} ({req.city}) &bull; Estado:{" "}
                      <strong className="text-white">{req.status.replace(/_/g, " ")}</strong>
                    </p>
                    {req.authorizedEmail || req.authorizedPhone ? (
                      <div className="pt-1 text-emerald-300 font-medium">
                        Contacto autorizado: {req.authorizedEmail}{" "}
                        {req.authorizedPhone ? `• ${req.authorizedPhone}` : ""}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#6C7785]">
                        Pendiente de autorización Ley 1581 por el trabajador.
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">
                Mis vacantes y postulantes ({myOpportunities.length})
              </h3>
              {myOpportunities.length === 0 ? (
                <p className="text-xs text-[#8E99A6] p-4 rounded-2xl bg-[#14171C]">
                  No tienes vacantes corporativas publicadas actualmente.
                </p>
              ) : (
                myOpportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-white text-sm">{opp.title}</strong>
                      <span className="text-[#A7B1BE]">{opp.applicants.length} postulantes</span>
                    </div>
                    {opp.applicants.map((app) => (
                      <div
                        key={app.applicationId}
                        className="p-2.5 rounded-xl bg-[#1E232A] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <strong className="text-white">{app.operatorName}</strong>{" "}
                          <span className="font-mono text-[#FF5F00]">({app.publicCode})</span>
                          <span className="block text-[#A7B1BE]">
                            {app.yearsExperience} años exp.{" "}
                            {app.practicalPassed ? "• Práctica aprobada" : ""}
                          </span>
                        </div>
                        <div className="text-right text-emerald-300 font-mono">
                          {app.phone || app.email || "Contacto autorizado"}
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Asistencia Directa */}
        <div className="mt-12 p-6 sm:p-7 bg-[#1E232A] rounded-3xl border border-white/[0.07] flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FF5F00]/15 text-[#FF5F00] flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Mesa técnica corporativa y programación de prácticas
              </h3>
              <p className="text-xs text-[#A7B1BE]">
                Coordinación directa para entrenamiento In-Company o despacho en Bogotá y Sabana: +57 315 705 2810
              </p>
            </div>
          </div>
          <a
            href="https://wa.me/573157052810?text=Hola%20BRONTO,%20solicito%20asistencia%20corporativa%20para%20equipos%20o%20formaci%C3%B3n%20t%C3%A9cnica."
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 rounded-full bg-[#282F39] hover:bg-[#323B47] border border-white/[0.08] text-white text-xs font-semibold shrink-0"
          >
            Contactar operaciones
          </a>
        </div>
      </div>
    </div>
  );
}
