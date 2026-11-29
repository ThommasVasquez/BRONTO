"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";

interface PwaTalentCredential {
  verificationCode: string;
  credentialKind: string;
  title: string;
  issuingEntity: string;
  hoursIntensity: number;
}

interface PwaTalentProfile {
  publicCode: string;
  fullName: string;
  city: string;
  department: string;
  occupationalCategory: string;
  headline: string | null;
  yearsExperience: number;
  specialties: string[];
  operatedEquipment: string[];
  availabilityStatus: "disponible" | "empleado_abierto" | "no_disponible";
  contractModality: string;
  canReceiveContactRequests: boolean;
  totalHoursTrained: number;
  verificationStates: {
    verif1Registered: boolean;
    verif2Identity: boolean;
    verif3TheoryCompleted: boolean;
    verif4PracticeLogged: boolean;
    verif5PracticalPassed: boolean;
    verif6ExternalCert: boolean;
  };
  verifiedCredentials: PwaTalentCredential[];
  objectiveScore: number;
}

interface PwaOpportunity {
  id: string;
  title: string;
  companyName: string;
  occupationalCategory: string;
  requiredEquipment: string[];
  minYearsExperience: number;
  requiresPracticalEval: boolean;
  city: string;
  department: string;
  contractModality: string;
  salaryRangeLabel: string | null;
  description: string;
}

interface PwaTalentTabProps {
  searchQuery: string;
  onNavigateToPassport: () => void;
  onOpenVerifyCode: (code: string) => void;
  showToast: (msg: string) => void;
}

export const PwaTalentTab: React.FC<PwaTalentTabProps> = ({
  searchQuery,
  onNavigateToPassport,
  onOpenVerifyCode,
  showToast,
}) => {
  const { isLoggedIn, account, authFetch } = useClientAuth();

  const [subView, setSubView] = useState<"personal" | "vacantes">("personal");
  const [quickFilter, setQuickFilter] = useState<"todos" | "disponible" | "practica" | "teoria">(
    "todos"
  );

  const [profiles, setProfiles] = useState<PwaTalentProfile[]>([]);
  const [opportunities, setOpportunities] = useState<PwaOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProfile, setSelectedProfile] = useState<PwaTalentProfile | null>(null);
  const [reqRole, setReqRole] = useState("");
  const [reqCity, setReqCity] = useState("Bogotá D.C.");
  const [reqModality, setReqModality] = useState("obra_labor");
  const [reqMsg, setReqMsg] = useState("");
  const [sendingReq, setSendingReq] = useState(false);

  const [showPublishSheet, setShowPublishSheet] = useState(false);
  const [vacTitle, setVacTitle] = useState("");
  const [vacEquip, setVacEquip] = useState("");
  const [vacCity, setVacCity] = useState("Bogotá D.C.");
  const [vacMinExp, setVacMinExp] = useState("2");
  const [vacModality, setVacModality] = useState("obra_labor");
  const [vacSalary, setVacSalary] = useState("");
  const [vacDesc, setVacDesc] = useState("");
  const [vacPractical, setVacPractical] = useState(true);
  const [publishing, setPublishing] = useState(false);

  const [applyingId, setApplyingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (quickFilter === "disponible") params.set("availability", "disponible");
      if (quickFilter === "practica") params.set("requirePractical", "1");
      if (quickFilter === "teoria") params.set("requireTheory", "1");

      const [tRes, oRes] = await Promise.all([
        fetch(`/api/talent?${params.toString()}`),
        fetch("/api/talent/opportunities"),
      ]);
      const tData = await tRes.json().catch(() => ({}));
      const oData = await oRes.json().catch(() => ({}));
      if (tRes.ok && tData.ok) setProfiles(tData.profiles || []);
      if (oRes.ok && oData.ok) setOpportunities(oData.opportunities || []);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, quickFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    if (!isLoggedIn) {
      setSelectedProfile(null);
      onNavigateToPassport();
      showToast("Inicia sesión empresarial en Pasaporte");
      return;
    }
    setSendingReq(true);
    try {
      const res = await authFetch("/api/talent/contact-request", {
        method: "POST",
        body: JSON.stringify({
          publicCode: selectedProfile.publicCode,
          projectOrRole: reqRole,
          city: reqCity,
          offeredModality: reqModality,
          message: reqMsg,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showToast("Solicitud enviada al operador");
        setSelectedProfile(null);
        setReqRole("");
        setReqMsg("");
      } else {
        showToast(data.error || "No se pudo enviar solicitud");
      }
    } finally {
      setSendingReq(false);
    }
  };

  const handlePublishVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      setShowPublishSheet(false);
      onNavigateToPassport();
      showToast("Inicia sesión con cuenta empresa");
      return;
    }
    setPublishing(true);
    try {
      const res = await authFetch("/api/talent/opportunities", {
        method: "POST",
        body: JSON.stringify({
          title: vacTitle,
          occupationalCategory: "Operador de Maquinaria y Equipo Industrial",
          requiredEquipment: vacEquip
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          minYearsExperience: Number(vacMinExp || 0),
          requiresPracticalEval: vacPractical,
          city: vacCity,
          department: "Cundinamarca",
          contractModality: vacModality,
          salaryRangeLabel: vacSalary || null,
          description: vacDesc,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showToast("Vacante publicada");
        setShowPublishSheet(false);
        setVacTitle("");
        setVacEquip("");
        setVacSalary("");
        setVacDesc("");
        setSubView("vacantes");
        await loadData();
      } else {
        showToast(data.error || "Usa una cuenta corporativa");
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleApply = async (opportunityId: string) => {
    if (!isLoggedIn) {
      onNavigateToPassport();
      showToast("Inicia sesión con tu Pasaporte");
      return;
    }
    if (account?.role !== "worker") {
      showToast("Solo cuentas de Operador pueden postularse");
      return;
    }
    setApplyingId(opportunityId);
    try {
      const res = await authFetch("/api/talent/apply", {
        method: "POST",
        body: JSON.stringify({ opportunityId, shareContactAuthorized: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showToast(data.alreadyApplied ? "Ya estabas postulado" : "Postulación enviada");
      } else {
        showToast(data.error || "Error al postular");
      }
    } finally {
      setApplyingId(null);
    }
  };

  const filteredOpps = opportunities.filter((o) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      o.title.toLowerCase().includes(q) ||
      o.companyName.toLowerCase().includes(q) ||
      o.city.toLowerCase().includes(q) ||
      o.description.toLowerCase().includes(q)
    );
  });

  const getBadgeLabel = (v: PwaTalentProfile["verificationStates"]) => {
    if (v.verif6ExternalCert) return "Estado 6 · Cert. Externa";
    if (v.verif5PracticalPassed) return "Estado 5 · Práctica Aprobada";
    if (v.verif4PracticeLogged) return "Estado 4 · Práctica Registrada";
    if (v.verif3TheoryCompleted) return "Estado 3 · Teoría Aprobada";
    if (v.verif2Identity) return "Estado 2 · Identidad Verif.";
    return "Estado 1 · Registrado";
  };

  return (
    <div className="space-y-3 min-w-0">
      {/* Selector Segmentado Nativo: Operadores vs Vacantes */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#1E232B] border border-white/[0.07]">
        <button
          type="button"
          onClick={() => setSubView("personal")}
          className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            subView === "personal" ? "bg-[#282F3A] text-white shadow-sm" : "text-[#9BA5B4]"
          }`}
        >
          <Users className={`w-3.5 h-3.5 ${subView === "personal" ? "text-[#FF5F00]" : ""}`} />
          <span>Personal ({profiles.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubView("vacantes")}
          className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            subView === "vacantes" ? "bg-[#282F3A] text-white shadow-sm" : "text-[#9BA5B4]"
          }`}
        >
          <Briefcase className={`w-3.5 h-3.5 ${subView === "vacantes" ? "text-[#FF5F00]" : ""}`} />
          <span>Vacantes ({filteredOpps.length})</span>
        </button>
      </div>

      {subView === "personal" ? (
        <>
          {/* Píldoras horizontales de filtro rápido */}
          <div className="w-full max-w-full overflow-x-auto no-scrollbar flex items-center gap-1.5 pb-0.5 touch-pan-x">
            {[
              { id: "todos" as const, label: "Todos" },
              { id: "disponible" as const, label: "Disponibles hoy" },
              { id: "practica" as const, label: "Práctica aprobada" },
              { id: "teoria" as const, label: "Teoría aprobada" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  quickFilter === f.id
                    ? "bg-[#FF5F00] text-white"
                    : "bg-[#1E232B] text-[#B8C2CE] border border-white/[0.06]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="p-3 rounded-2xl bg-[#1E232B] border border-white/[0.06] flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#9BA5B4] flex items-center gap-1.5 min-w-0">
              <Lock className="w-3.5 h-3.5 text-[#FF5F00] shrink-0" />
              <span className="truncate">Directorio protegido Ley 1581</span>
            </span>
            <button
              type="button"
              onClick={() => {
                if (!isLoggedIn) {
                  onNavigateToPassport();
                  showToast("Crea o ingresa a tu cuenta");
                } else if (account?.role === "worker") {
                  onNavigateToPassport();
                } else {
                  setShowPublishSheet(true);
                }
              }}
              className="shrink-0 px-3 py-1 rounded-full bg-[#282F3A] text-[#FF5F00] text-[11px] font-semibold"
            >
              {account?.role === "worker" ? "Mi visibilidad" : "+ Publicar vacante"}
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-[#1E232B] border border-white/[0.06] p-8 text-center text-xs text-[#9BA5B4]">
              Buscando operadores verificados...
            </div>
          ) : profiles.length === 0 ? (
            <div className="rounded-3xl bg-[#1E232B] border border-white/[0.07] p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#282F3A] flex items-center justify-center text-[#FF5F00] mx-auto">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">
                  Sin perfiles visibles con este filtro
                </h3>
                <p className="text-xs text-[#9BA5B4] leading-relaxed">
                  Solo aparecen trabajadores reales que activaron su autorización Ley 1581 en su
                  Pasaporte Digital. Publica una vacante para recibir postulaciones.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLoggedIn) {
                      onNavigateToPassport();
                      showToast("Inicia sesión corporativa");
                    } else {
                      setShowPublishSheet(true);
                    }
                  }}
                  className="py-2.5 px-3 rounded-full bg-[#FF5F00] text-white text-xs font-semibold"
                >
                  Publicar vacante
                </button>
                <button
                  type="button"
                  onClick={onNavigateToPassport}
                  className="py-2.5 px-3 rounded-full bg-[#282F3A] text-white text-xs font-semibold"
                >
                  Soy operador
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {profiles.map((p) => (
                <div
                  key={p.publicCode}
                  onClick={() => setSelectedProfile(p)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setSelectedProfile(p);
                  }}
                  className="rounded-2xl bg-[#1E232B] active:bg-[#252B35] border border-white/[0.07] p-3.5 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#282F3A] border border-white/[0.08] flex items-center justify-center text-[#FF5F00] font-bold text-sm shrink-0">
                        {p.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">{p.fullName}</h3>
                        <p className="text-[11px] text-[#9BA5B4] truncate">
                          {p.occupationalCategory}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#14171C] text-[10px] font-mono text-[#FF5F00] shrink-0">
                      {p.objectiveScore}%
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#282F3A] text-[10px] font-semibold text-white">
                      {getBadgeLabel(p.verificationStates)}
                    </span>
                    <span className="text-[11px] text-[#9BA5B4] inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#FF5F00]" />
                      {p.city} · {p.yearsExperience}a exp.
                    </span>
                  </div>

                  {p.operatedEquipment.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.operatedEquipment.slice(0, 3).map((eq, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-lg bg-[#14171C] text-[10px] text-[#C8D1DC] truncate max-w-[140px]"
                        >
                          {eq}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* SUB-VISTA: VACANTES EMPRESARIALES EN APP */
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                onNavigateToPassport();
                showToast("Inicia sesión empresarial");
              } else {
                setShowPublishSheet(true);
              }
            }}
            className="w-full py-3 px-4 rounded-2xl bg-[#FF5F00] active:bg-[#FF711A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-[#FF5F00]/20"
          >
            <Plus className="w-4 h-4" />
            <span>Publicar requerimiento de personal</span>
          </button>

          {loading ? (
            <div className="rounded-2xl bg-[#1E232B] p-8 text-center text-xs text-[#9BA5B4]">
              Cargando vacantes activas...
            </div>
          ) : filteredOpps.length === 0 ? (
            <div className="rounded-3xl bg-[#1E232B] border border-white/[0.07] p-7 text-center space-y-2">
              <Building2 className="w-8 h-8 text-[#FF5F00] mx-auto" />
              <p className="text-sm font-bold text-white">No hay vacantes abiertas aún</p>
              <p className="text-xs text-[#9BA5B4]">
                Las empresas registradas pueden publicar requerimientos aquí para recibir
                postulaciones con Pasaporte Digital.
              </p>
            </div>
          ) : (
            filteredOpps.map((opp) => (
              <div
                key={opp.id}
                className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#282F3A] text-[#FF5F00] font-semibold truncate">
                    {opp.companyName}
                  </span>
                  <span className="text-[#9BA5B4] shrink-0">{opp.city}</span>
                </div>
                <h3 className="text-sm font-bold text-white leading-snug">{opp.title}</h3>
                <p className="text-xs text-[#9BA5B4] line-clamp-2">{opp.description}</p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <span className="text-[11px] text-[#C8D1DC]">
                    Exp. mín: {opp.minYearsExperience}a{" "}
                    {opp.salaryRangeLabel ? `· ${opp.salaryRangeLabel}` : ""}
                  </span>
                  <button
                    type="button"
                    disabled={applyingId === opp.id}
                    onClick={() => handleApply(opp.id)}
                    className="px-3.5 py-1.5 rounded-full bg-[#FF5F00] text-white text-xs font-semibold shrink-0"
                  >
                    {applyingId === opp.id ? "Enviando..." : "Postularme"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ====================================================================
          NATIVE BOTTOM SHEET: FICHA DEL OPERADOR Y SOLICITUD DE CONTACTO
          ==================================================================== */}
      {selectedProfile && (
        <div
          onClick={() => setSelectedProfile(null)}
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88dvh] rounded-t-[28px] bg-[#1C2027] border-t border-white/[0.1] p-5 space-y-4 overflow-y-auto"
            style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    const code = selectedProfile.publicCode;
                    setSelectedProfile(null);
                    onOpenVerifyCode(code);
                  }}
                  className="text-xs font-mono text-[#FF5F00] inline-flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>{selectedProfile.publicCode}</span>
                </button>
                <h3 className="text-lg font-bold text-white truncate mt-0.5">
                  {selectedProfile.fullName}
                </h3>
                <p className="text-xs text-[#9BA5B4]">
                  {selectedProfile.occupationalCategory} · {selectedProfile.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-[#B8C2CE] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-[#14171C] flex items-center gap-2 text-[11px] text-[#9BA5B4]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF5F00] shrink-0" />
              <span>Índice objetivo {selectedProfile.objectiveScore}% (no garantiza desempeño).</span>
            </div>

            {/* 6 Estados Compactos */}
            <div>
              <span className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF5F00]" />
                <span>Estados verificados (1 a 6)</span>
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {[
                  { t: "1. Registrado", ok: selectedProfile.verificationStates.verif1Registered },
                  { t: "2. Identidad", ok: selectedProfile.verificationStates.verif2Identity },
                  { t: "3. Teoría", ok: selectedProfile.verificationStates.verif3TheoryCompleted },
                  { t: "4. Práctica reg.", ok: selectedProfile.verificationStates.verif4PracticeLogged },
                  { t: "5. Práctica aprob.", ok: selectedProfile.verificationStates.verif5PracticalPassed },
                  { t: "6. Cert. externa", ok: selectedProfile.verificationStates.verif6ExternalCert },
                ].map((s, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-xl border flex items-center gap-1.5 ${
                      s.ok
                        ? "bg-[#282F3A] border-[#FF5F00]/40 text-white"
                        : "bg-[#14171C] border-white/[0.05] text-[#6C7785]"
                    }`}
                  >
                    {s.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5F00] shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{s.t}</span>
                  </div>
                ))}
              </div>
            </div>

            {selectedProfile.operatedEquipment.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedProfile.operatedEquipment.map((eq, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-xl bg-[#14171C] text-[11px] text-[#D0D7E2] inline-flex items-center gap-1"
                  >
                    <Wrench className="w-3 h-3 text-[#FF5F00]" />
                    {eq}
                  </span>
                ))}
              </div>
            )}

            {selectedProfile.canReceiveContactRequests ? (
              <form
                onSubmit={handleSendRequest}
                className="p-3.5 rounded-2xl bg-[#14171C] border border-white/[0.07] space-y-2.5"
              >
                <span className="text-xs font-bold text-white block">
                  Solicitar contacto para contratación
                </span>
                <input
                  type="text"
                  required
                  value={reqRole}
                  onChange={(e) => setReqRole(e.target.value)}
                  placeholder="Cargo o frente de obra *"
                  className="w-full h-10 px-3 rounded-xl bg-[#1C2027] border border-white/[0.08] text-[16px] text-white placeholder-[#8E99A8] focus:border-[#FF5F00] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={reqCity}
                    onChange={(e) => setReqCity(e.target.value)}
                    placeholder="Ciudad"
                    className="w-full h-10 px-3 rounded-xl bg-[#1C2027] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                  />
                  <select
                    value={reqModality}
                    onChange={(e) => setReqModality(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl bg-[#1C2027] border border-white/[0.08] text-[14px] text-white focus:border-[#FF5F00] focus:outline-none"
                  >
                    <option value="obra_labor">Obra/labor</option>
                    <option value="termino_fijo">Término fijo</option>
                    <option value="indefinido">Indefinido</option>
                    <option value="por_dias">Por días</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={reqMsg}
                  onChange={(e) => setReqMsg(e.target.value)}
                  placeholder="Detalla equipo, plazo y condiciones..."
                  className="w-full p-3 rounded-xl bg-[#1C2027] border border-white/[0.08] text-[16px] text-white placeholder-[#8E99A8] focus:border-[#FF5F00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingReq}
                  className="w-full py-3 rounded-xl bg-[#FF5F00] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingReq ? "Enviando..." : "Enviar solicitud al operador"}</span>
                </button>
              </form>
            ) : (
              <div className="p-3 rounded-xl bg-[#14171C] flex items-center gap-2 text-xs text-[#9BA5B4]">
                <AlertTriangle className="w-4 h-4 text-[#FF5F00] shrink-0" />
                <span>El operador pausó temporalmente las solicitudes directas.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          NATIVE BOTTOM SHEET: PUBLICAR VACANTE EMPRESARIAL
          ==================================================================== */}
      {showPublishSheet && (
        <div
          onClick={() => setShowPublishSheet(false)}
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88dvh] rounded-t-[28px] bg-[#1C2027] border-t border-white/[0.1] p-5 space-y-3.5 overflow-y-auto"
            style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Publicar vacante empresarial</h3>
              <button
                type="button"
                onClick={() => setShowPublishSheet(false)}
                className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-[#B8C2CE]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishVacancy} className="space-y-2.5">
              <input
                type="text"
                required
                value={vacTitle}
                onChange={(e) => setVacTitle(e.target.value)}
                placeholder="Cargo (ej: Operador Excavadora 20T) *"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />
              <input
                type="text"
                value={vacEquip}
                onChange={(e) => setVacEquip(e.target.value)}
                placeholder="Equipos (ej: Excavadora, Minicargador)"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={vacCity}
                  onChange={(e) => setVacCity(e.target.value)}
                  placeholder="Ciudad *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  value={vacMinExp}
                  onChange={(e) => setVacMinExp(e.target.value)}
                  placeholder="Exp. años"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={vacModality}
                  onChange={(e) => setVacModality(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[14px] text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  <option value="obra_labor">Obra o labor</option>
                  <option value="termino_fijo">Término fijo</option>
                  <option value="indefinido">Indefinido</option>
                  <option value="por_dias">Por días</option>
                </select>
                <input
                  type="text"
                  value={vacSalary}
                  onChange={(e) => setVacSalary(e.target.value)}
                  placeholder="Salario (opcional)"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <textarea
                rows={2}
                required
                value={vacDesc}
                onChange={(e) => setVacDesc(e.target.value)}
                placeholder="Descripción de la obra, turno y requisitos *"
                className="w-full p-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />
              <label className="flex items-center gap-2 text-xs text-[#C8D1DC]">
                <input
                  type="checkbox"
                  checked={vacPractical}
                  onChange={(e) => setVacPractical(e.target.checked)}
                  className="accent-[#FF5F00] w-4 h-4"
                />
                <span>Exigir evaluación práctica aprobada</span>
              </label>
              <button
                type="submit"
                disabled={publishing}
                className="w-full py-3.5 rounded-2xl bg-[#FF5F00] text-white text-sm font-semibold"
              >
                {publishing ? "Publicando..." : "Publicar vacante"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
