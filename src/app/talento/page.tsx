"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  HardHat,
  Lock,
  MapPin,
  Plus,
  QrCode,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";

interface TalentCredentialItem {
  verificationCode: string;
  credentialKind: string;
  title: string;
  issuingEntity: string;
  isOfficialAccreditedOrg: boolean;
  hoursIntensity: number;
  issuedAt: string;
}

interface TalentProfileCard {
  publicCode: string;
  fullName: string;
  avatarUrl: string | null;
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
  verifiedCredentials: TalentCredentialItem[];
  objectiveScore: number;
  objectiveReasons: string[];
}

interface JobOpportunityItem {
  id: string;
  title: string;
  companyName: string;
  occupationalCategory: string;
  requiredEquipment: string[];
  minYearsExperience: number;
  requiresPracticalEval: boolean;
  requiresExternalCert: boolean;
  city: string;
  department: string;
  contractModality: string;
  salaryRangeLabel: string | null;
  description: string;
  applicantsCount: number;
  createdAt: string;
}

const MODALITY_LABELS: Record<string, string> = {
  obra_labor: "Obra o labor",
  termino_fijo: "Término fijo",
  indefinido: "Término indefinido",
  por_dias: "Relevo / Por días",
  cualquiera: "Cualquier modalidad",
};

function TalentCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoggedIn, account, authFetch } = useClientAuth();

  const [viewMode, setViewMode] = useState<"personal" | "vacantes">(
    searchParams.get("vista") === "vacantes" ? "vacantes" : "personal"
  );

  // Filtros del buscador empresarial
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState("");
  const [equipment, setEquipment] = useState("");
  const [minExp, setMinExp] = useState("0");
  const [availability, setAvailability] = useState("todos");
  const [requireTheory, setRequireTheory] = useState(false);
  const [requirePractical, setRequirePractical] = useState(false);
  const [requireExternalCert, setRequireExternalCert] = useState(false);
  const [selectedVacancyId, setSelectedVacancyId] = useState("");

  const [profiles, setProfiles] = useState<TalentProfileCard[]>([]);
  const [opportunities, setOpportunities] = useState<JobOpportunityItem[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [loadingOpps, setLoadingOpps] = useState(true);

  // Modal de detalle de operador y solicitud de contacto
  const [selectedProfile, setSelectedProfile] = useState<TalentProfileCard | null>(null);
  const [reqProjectRole, setReqProjectRole] = useState("");
  const [reqCity, setReqCity] = useState("Bogotá D.C.");
  const [reqModality, setReqModality] = useState("obra_labor");
  const [reqMessage, setReqMessage] = useState("");
  const [sendingRequest, setSendingRequest] = useState(false);

  // Modal / Panel de publicar vacante empresarial
  const [showPublishVacancy, setShowPublishVacancy] = useState(false);
  const [vacTitle, setVacTitle] = useState("");
  const [vacCategory, setVacCategory] = useState("Operador de Maquinaria Pesada");
  const [vacEquip, setVacEquip] = useState("");
  const [vacMinExp, setVacMinExp] = useState("2");
  const [vacPractical, setVacPractical] = useState(true);
  const [vacExtCert, setVacExtCert] = useState(false);
  const [vacCity, setVacCity] = useState("Bogotá D.C.");
  const [vacDept, setVacDept] = useState("Cundinamarca");
  const [vacModality, setVacModality] = useState("obra_labor");
  const [vacSalary, setVacSalary] = useState("");
  const [vacDesc, setVacDesc] = useState("");
  const [publishingVac, setPublishingVac] = useState(false);

  // Postulación de operador
  const [applyingOppId, setApplyingOppId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const fetchTalent = useCallback(async () => {
    setLoadingProfiles(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (city.trim()) params.set("city", city.trim());
      if (department.trim()) params.set("department", department.trim());
      if (category) params.set("category", category);
      if (equipment) params.set("equipment", equipment);
      if (Number(minExp) > 0) params.set("minExp", minExp);
      if (availability !== "todos") params.set("availability", availability);
      if (requireTheory) params.set("requireTheory", "1");
      if (requirePractical) params.set("requirePractical", "1");
      if (requireExternalCert) params.set("requireExternalCert", "1");
      if (selectedVacancyId) params.set("opportunityId", selectedVacancyId);

      const res = await fetch(`/api/talent?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setProfiles(data.profiles || []);
        setDisclaimer(data.disclaimer || "");
      }
    } finally {
      setLoadingProfiles(false);
    }
  }, [
    q,
    city,
    department,
    category,
    equipment,
    minExp,
    availability,
    requireTheory,
    requirePractical,
    requireExternalCert,
    selectedVacancyId,
  ]);

  const fetchOpportunities = useCallback(async () => {
    setLoadingOpps(true);
    try {
      const res = await fetch("/api/talent/opportunities");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setOpportunities(data.opportunities || []);
      }
    } finally {
      setLoadingOpps(false);
    }
  }, []);

  useEffect(() => {
    fetchTalent();
  }, [fetchTalent]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  const resetFilters = () => {
    setQ("");
    setCity("");
    setDepartment("");
    setCategory("");
    setEquipment("");
    setMinExp("0");
    setAvailability("todos");
    setRequireTheory(false);
    setRequirePractical(false);
    setRequireExternalCert(false);
    setSelectedVacancyId("");
  };

  const handleSendContactRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setSendingRequest(true);
    setBanner(null);
    try {
      const res = await authFetch("/api/talent/contact-request", {
        method: "POST",
        body: JSON.stringify({
          publicCode: selectedProfile.publicCode,
          projectOrRole: reqProjectRole,
          city: reqCity,
          offeredModality: reqModality,
          message: reqMessage,
          opportunityId: selectedVacancyId || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setBanner({
          type: "ok",
          text:
            data.message ||
            "Solicitud enviada al operador. Recibirás acceso a sus datos de contacto en cuanto la autorice.",
        });
        setSelectedProfile(null);
        setReqProjectRole("");
        setReqMessage("");
      } else {
        setBanner({
          type: "err",
          text: data.error || "No fue posible enviar la solicitud de contacto.",
        });
      }
    } finally {
      setSendingRequest(false);
    }
  };

  const handlePublishOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    setPublishingVac(true);
    setBanner(null);
    try {
      const requiredEquipment = vacEquip
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await authFetch("/api/talent/opportunities", {
        method: "POST",
        body: JSON.stringify({
          title: vacTitle,
          occupationalCategory: vacCategory,
          requiredEquipment,
          minYearsExperience: Number(vacMinExp || 0),
          requiresPracticalEval: vacPractical,
          requiresExternalCert: vacExtCert,
          city: vacCity,
          department: vacDept,
          contractModality: vacModality,
          salaryRangeLabel: vacSalary || null,
          description: vacDesc,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setBanner({
          type: "ok",
          text: "Vacante publicada exitosamente. Ya puedes filtrar operadores compatibles o recibir postulaciones.",
        });
        setShowPublishVacancy(false);
        setVacTitle("");
        setVacEquip("");
        setVacSalary("");
        setVacDesc("");
        await fetchOpportunities();
        setViewMode("vacantes");
      } else {
        setBanner({
          type: "err",
          text: data.error || "No se pudo publicar la vacante.",
        });
      }
    } finally {
      setPublishingVac(false);
    }
  };

  const handleQuickApply = async (opportunityId: string) => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    if (account?.role !== "worker") {
      setBanner({
        type: "err",
        text: "Inicia sesión con tu cuenta de Operador / Técnico para postularte a vacantes.",
      });
      return;
    }
    setApplyingOppId(opportunityId);
    setBanner(null);
    try {
      const res = await authFetch("/api/talent/apply", {
        method: "POST",
        body: JSON.stringify({
          opportunityId,
          shareContactAuthorized: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setBanner({
          type: "ok",
          text: data.alreadyApplied
            ? "Ya te habías postulado anteriormente a esta oportunidad."
            : "Postulación enviada con éxito junto con tu Pasaporte Digital verificable.",
        });
        await fetchOpportunities();
      } else {
        setBanner({ type: "err", text: data.error || "No fue posible enviar tu postulación." });
      }
    } finally {
      setApplyingOppId(null);
    }
  };

  const renderHighestVerificationBadge = (v: TalentProfileCard["verificationStates"]) => {
    if (v.verif6ExternalCert) {
      return {
        label: "Estado 6 · Certificación Externa Verificada",
        cls: "bg-sky-950/70 border-sky-500/35 text-sky-300",
      };
    }
    if (v.verif5PracticalPassed) {
      return {
        label: "Estado 5 · Evaluación Práctica Aprobada",
        cls: "bg-emerald-950/70 border-emerald-500/35 text-emerald-300",
      };
    }
    if (v.verif4PracticeLogged) {
      return {
        label: "Estado 4 · Práctica Presencial Registrada",
        cls: "bg-teal-950/70 border-teal-500/35 text-teal-300",
      };
    }
    if (v.verif3TheoryCompleted) {
      return {
        label: "Estado 3 · Formación Teórica Completada",
        cls: "bg-[#282F39] border-[#FF5F00]/40 text-[#FF5F00]",
      };
    }
    if (v.verif2Identity) {
      return {
        label: "Estado 2 · Identidad Verificada",
        cls: "bg-[#282F39] border-white/[0.12] text-white",
      };
    }
    return {
      label: "Estado 1 · Perfil Registrado",
      cls: "bg-[#14171C] border-white/[0.08] text-[#A7B1BE]",
    };
  };

  return (
    <div className="py-8 sm:py-10 pb-24 bg-[#131518] min-h-screen text-white">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Breadcrumbs items={[{ label: "Directorio de Talento Técnico Verificado" }]} />

        {/* Hero del Catálogo de Personal */}
        <section className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-10 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-semibold">
                <UserCheck className="w-3.5 h-3.5" />
                Directorio de Talento Técnico Verificado BRONTO®
              </span>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
                Catálogo de operadores y técnicos para tu obra
              </h1>
              <p className="text-sm sm:text-base text-[#A7B1BE] leading-relaxed">
                Conecta directamente con operadores de maquinaria pesada, andamieros, técnicos
                hidráulicos y maestros de obra con trazabilidad formativa auditable, estados de
                verificación diferenciados y protección de datos Ley 1581 de 2012.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {(!isLoggedIn || account?.role === "worker") && (
                <Link
                  href={isLoggedIn ? "/pasaporte" : "/login"}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#282F39] hover:bg-[#323B47] border border-white/[0.08] text-xs sm:text-sm font-semibold text-white transition-colors"
                >
                  <HardHat className="w-4 h-4 text-[#FF5F00]" />
                  <span>{isLoggedIn ? "Mi visibilidad en directorio" : "Soy operador · Crear perfil"}</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!isLoggedIn) {
                    router.push("/login");
                    return;
                  }
                  setShowPublishVacancy(!showPublishVacancy);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-xs sm:text-sm font-semibold text-white shadow-lg shadow-[#FF5F00]/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Publicar vacante empresarial</span>
              </button>
            </div>
          </div>

          {/* Selector de Vista: Personal vs. Vacantes */}
          <div className="mt-7 pt-6 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="inline-flex p-1.5 rounded-2xl bg-[#14171C] border border-white/[0.06] self-start">
              <button
                type="button"
                onClick={() => setViewMode("personal")}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all ${
                  viewMode === "personal"
                    ? "bg-[#282F39] text-white shadow-sm"
                    : "text-[#A7B1BE] hover:text-white"
                }`}
              >
                <Users className={`w-4 h-4 ${viewMode === "personal" ? "text-[#FF5F00]" : ""}`} />
                <span>Personal disponible ({profiles.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("vacantes")}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all ${
                  viewMode === "vacantes"
                    ? "bg-[#282F39] text-white shadow-sm"
                    : "text-[#A7B1BE] hover:text-white"
                }`}
              >
                <Briefcase
                  className={`w-4 h-4 ${viewMode === "vacantes" ? "text-[#FF5F00]" : ""}`}
                />
                <span>Vacantes empresariales ({opportunities.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#A7B1BE]">
              <Lock className="w-3.5 h-3.5 text-[#FF5F00] shrink-0" />
              <span>
                Solo figuran perfiles con autorización expresa Ley 1581; contacto habilitado bajo
                aprobación del trabajador.
              </span>
            </div>
          </div>
        </section>

        {banner && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${
              banner.type === "ok"
                ? "bg-emerald-950/50 border-emerald-500/30 text-emerald-200"
                : "bg-red-950/50 border-red-500/30 text-red-200"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{banner.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Formulario Desplegable: Publicar Oportunidad Laboral (Empresas / Aliados) */}
        {showPublishVacancy && (
          <form
            onSubmit={handlePublishOpportunity}
            className="bg-[#1E232A] rounded-3xl border border-[#FF5F00]/35 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
              <div>
                <span className="text-xs font-semibold text-[#FF5F00]">
                  Requerimiento Corporativo de Personal
                </span>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  Publicar vacante para operadores o técnicos
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishVacancy(false)}
                className="p-2 rounded-full bg-[#282F39] text-[#A7B1BE] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {account?.role === "worker" ? (
              <div className="p-4 rounded-2xl bg-[#14171C] text-xs text-[#A7B1BE]">
                Tu sesión actual es de Operador/Técnico. Para publicar vacantes empresariales,
                ingresa con una cuenta corporativa de Empresa o Constructora.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Título de la vacante *
                    </label>
                    <input
                      type="text"
                      required
                      value={vacTitle}
                      onChange={(e) => setVacTitle(e.target.value)}
                      placeholder="Ej: Operador de Excavadora 20T para frente vial"
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Categoría ocupacional
                    </label>
                    <select
                      value={vacCategory}
                      onChange={(e) => setVacCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    >
                      <option value="Operador de Maquinaria Pesada">
                        Operador de Maquinaria Pesada
                      </option>
                      <option value="Operador de Retroexcavadora y Minicargador">
                        Operador de Retroexcavadora y Minicargador
                      </option>
                      <option value="Andamiero e Inspector de Trabajo en Alturas">
                        Andamiero e Inspector de Trabajo en Alturas
                      </option>
                      <option value="Técnico de Mantenimiento Diésel e Hidráulico">
                        Técnico de Mantenimiento Diésel e Hidráulico
                      </option>
                      <option value="Maestro / Operador de Concretos y Compactación">
                        Maestro / Operador de Concretos y Compactación
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Equipos requeridos (separados por coma)
                    </label>
                    <input
                      type="text"
                      value={vacEquip}
                      onChange={(e) => setVacEquip(e.target.value)}
                      placeholder="Excavadora 20T, Martillo hidráulico"
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Ciudad del proyecto *
                    </label>
                    <input
                      type="text"
                      required
                      value={vacCity}
                      onChange={(e) => setVacCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Departamento *
                    </label>
                    <input
                      type="text"
                      required
                      value={vacDept}
                      onChange={(e) => setVacDept(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                        Exp. mínima (años)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={vacMinExp}
                        onChange={(e) => setVacMinExp(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                        Modalidad
                      </label>
                      <select
                        value={vacModality}
                        onChange={(e) => setVacModality(e.target.value)}
                        className="w-full px-3 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                      >
                        <option value="obra_labor">Obra o labor</option>
                        <option value="termino_fijo">Término fijo</option>
                        <option value="indefinido">Indefinido</option>
                        <option value="por_dias">Por días</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Rango salarial / compensación (opcional)
                    </label>
                    <input
                      type="text"
                      value={vacSalary}
                      onChange={(e) => setVacSalary(e.target.value)}
                      placeholder="Ej: $2.800.000 - $3.400.000 + prestaciones"
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Descripción del frente y requisitos operativos *
                    </label>
                    <input
                      type="text"
                      required
                      value={vacDesc}
                      onChange={(e) => setVacDesc(e.target.value)}
                      placeholder="Describe el tipo de obra, horarios, funciones en máquina y requisitos SST..."
                      className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-5 text-xs text-[#D0D7E2]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vacPractical}
                        onChange={(e) => setVacPractical(e.target.checked)}
                        className="accent-[#FF5F00] w-4 h-4"
                      />
                      <span>Exigir evaluación práctica aprobada (Estado 5)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vacExtCert}
                        onChange={(e) => setVacExtCert(e.target.checked)}
                        className="accent-[#FF5F00] w-4 h-4"
                      />
                      <span>Exigir certificación externa verificada (Estado 6)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={publishingVac}
                    className="px-6 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs sm:text-sm font-semibold"
                  >
                    {publishingVac ? "Publicando..." : "Publicar oportunidad"}
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {/* ====================================================================
            MODO 1: CATÁLOGO DE PERSONAL TÉCNICO VERIFICADO
            ==================================================================== */}
        {viewMode === "personal" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Panel Lateral de Filtros Empresariales */}
            <aside className="lg:col-span-4 xl:col-span-3 bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 space-y-5 lg:sticky lg:top-24">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#FF5F00]" />
                  <span>Filtros de contratación</span>
                </h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-[#A7B1BE] hover:text-white"
                >
                  Limpiar
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Palabra clave o equipo
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8E99A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Excavadora, alturas, diésel..."
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
              </div>

              {opportunities.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#FF5F00] mb-1.5">
                    Compatibilidad con vacante abierta
                  </label>
                  <select
                    value={selectedVacancyId}
                    onChange={(e) => setSelectedVacancyId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-[#FF5F00]/30 text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  >
                    <option value="">Orden general de verificación</option>
                    {opportunities.map((opp) => (
                      <option key={opp.id} value={opp.id}>
                        {opp.title} ({opp.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Ciudad
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ej: Bogotá"
                    className="w-full px-3 py-2 bg-[#14171C] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Departamento
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Cundinamarca"
                    className="w-full px-3 py-2 bg-[#14171C] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Especialidad ocupacional
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  <option value="">Todas las especialidades</option>
                  <option value="pesada">Operación Maquinaria Pesada</option>
                  <option value="retroexcavadora">Retroexcavadora y Minicargador</option>
                  <option value="alturas">Andamios y Trabajo en Alturas</option>
                  <option value="mantenimiento">Mantenimiento Diésel e Hidráulico</option>
                  <option value="concreto">Concretos y Compactación</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Tipo de maquinaria
                </label>
                <select
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  <option value="">Cualquier equipo</option>
                  <option value="excavadora">Excavadora sobre orugas</option>
                  <option value="retroexcavadora">Retroexcavadora 4x4</option>
                  <option value="minicargador">Minicargador</option>
                  <option value="rodillo">Rodillo compactador</option>
                  <option value="andamio">Andamios Ringlock</option>
                  <option value="hormigonera">Hormigonera / Concreto</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Experiencia mín.
                  </label>
                  <select
                    value={minExp}
                    onChange={(e) => setMinExp(e.target.value)}
                    className="w-full px-3 py-2 bg-[#14171C] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  >
                    <option value="0">Cualquiera</option>
                    <option value="1">1+ año</option>
                    <option value="3">3+ años</option>
                    <option value="5">5+ años</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Disponibilidad
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full px-3 py-2 bg-[#14171C] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  >
                    <option value="todos">Todos</option>
                    <option value="disponible">Inmediata</option>
                    <option value="empleado_abierto">Abierto a ofertas</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
                <span className="text-xs font-semibold text-[#D0D7E2] block">
                  Nivel mínimo de verificación
                </span>
                <label className="flex items-center gap-2.5 text-xs text-[#A7B1BE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireTheory}
                    onChange={(e) => setRequireTheory(e.target.checked)}
                    className="accent-[#FF5F00] w-4 h-4 rounded"
                  />
                  <span>Formación teórica completada</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-[#A7B1BE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requirePractical}
                    onChange={(e) => setRequirePractical(e.target.checked)}
                    className="accent-[#FF5F00] w-4 h-4 rounded"
                  />
                  <span>Evaluación práctica aprobada</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-[#A7B1BE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireExternalCert}
                    onChange={(e) => setRequireExternalCert(e.target.checked)}
                    className="accent-[#FF5F00] w-4 h-4 rounded"
                  />
                  <span>Certificación externa verificada</span>
                </label>
              </div>
            </aside>

            {/* Grilla de Perfiles Verificados */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-5">
              {disclaimer && (
                <div className="p-3.5 rounded-2xl bg-[#1E232A] border border-white/[0.06] flex items-center gap-2.5 text-xs text-[#A7B1BE]">
                  <Sparkles className="w-4 h-4 text-[#FF5F00] shrink-0" />
                  <span>{disclaimer}</span>
                </div>
              )}

              {loadingProfiles ? (
                <div className="p-14 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center text-sm text-[#A7B1BE]">
                  Consultando perfiles autorizados en el Directorio de Talento Técnico...
                </div>
              ) : profiles.length === 0 ? (
                <div className="p-10 sm:p-14 rounded-3xl bg-[#1E232A] border border-white/[0.08] text-center space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-[#282F39] flex items-center justify-center text-[#FF5F00] mx-auto">
                    <UserCheck className="w-7 h-7" />
                  </div>
                  <div className="max-w-xl mx-auto space-y-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-white">
                      No hay perfiles públicos que coincidan con estos criterios en este momento
                    </h3>
                    <p className="text-xs sm:text-sm text-[#A7B1BE] leading-relaxed">
                      En cumplimiento estricto de la Ley 1581 de 2012, nunca mostramos perfiles
                      ficticios ni trabajadores sin autorización expresa. Los operadores habilitan
                      su ficha pública desde su Pasaporte Digital, y las empresas pueden publicar
                      su requerimiento para recibir postulaciones directas.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isLoggedIn) router.push("/login");
                        else setShowPublishVacancy(true);
                      }}
                      className="px-6 py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#FF5F00]/20"
                    >
                      Publicar requerimiento de personal
                    </button>
                    <Link
                      href={isLoggedIn ? "/pasaporte" : "/login"}
                      className="px-6 py-3 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white text-xs sm:text-sm font-semibold"
                    >
                      Soy operador · Activar mi perfil público
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {profiles.map((p) => {
                    const topBadge = renderHighestVerificationBadge(p.verificationStates);
                    return (
                      <div
                        key={p.publicCode}
                        className="bg-[#1E232A] rounded-3xl border border-white/[0.08] hover:border-white/[0.18] p-6 flex flex-col justify-between gap-5 transition-all shadow-lg"
                      >
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#282F39] to-[#1A1F26] border border-white/[0.1] flex items-center justify-center text-[#FF5F00] font-bold text-lg shrink-0">
                                {p.fullName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-lg font-bold text-white truncate">
                                  {p.fullName}
                                </h3>
                                <p className="text-xs text-[#A7B1BE] truncate">
                                  {p.occupationalCategory}
                                </p>
                              </div>
                            </div>

                            <div className="px-2.5 py-1 rounded-full bg-[#14171C] border border-white/[0.07] text-[11px] font-mono text-[#FF5F00] shrink-0">
                              Índice {p.objectiveScore}%
                            </div>
                          </div>

                          {/* Estado Diferenciado Principal */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-3 py-1 rounded-full border text-[11px] font-semibold ${topBadge.cls}`}
                            >
                              {topBadge.label}
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-[#14171C] text-[11px] text-[#D0D7E2]">
                              {p.availabilityStatus === "disponible"
                                ? "Disponible inmediato"
                                : "Abierto a ofertas"}
                            </span>
                          </div>

                          {p.headline && (
                            <p className="text-xs text-[#D0D7E2] leading-relaxed line-clamp-2">
                              {p.headline}
                            </p>
                          )}

                          {/* Maquinaria y Especialidades */}
                          {p.operatedEquipment.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {p.operatedEquipment.slice(0, 4).map((eq, i) => (
                                <span
                                  key={i}
                                  className="px-2.5 py-1 rounded-xl bg-[#282F39] text-[11px] text-[#D0D7E2] inline-flex items-center gap-1"
                                >
                                  <Wrench className="w-3 h-3 text-[#FF5F00]" />
                                  {eq}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                            <div className="p-2.5 rounded-2xl bg-[#14171C]">
                              <span className="text-[10px] text-[#8E99A6] block">Ubicación</span>
                              <strong className="text-white truncate block">{p.city}</strong>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-[#14171C]">
                              <span className="text-[10px] text-[#8E99A6] block">Experiencia</span>
                              <strong className="text-white font-mono">
                                {p.yearsExperience} años
                              </strong>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-[#14171C]">
                              <span className="text-[10px] text-[#8E99A6] block">Formación</span>
                              <strong className="text-white font-mono">
                                {p.totalHoursTrained} h
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2.5">
                          <Link
                            href={`/verificar?codigo=${encodeURIComponent(p.publicCode)}`}
                            className="text-xs font-mono text-[#A7B1BE] hover:text-white inline-flex items-center gap-1"
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#FF5F00]" />
                            <span>{p.publicCode}</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => setSelectedProfile(p)}
                            className="px-4 py-2 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <span>Ver ficha y contactar</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
            MODO 2: BOLSA DE OPORTUNIDADES LABORALES EMPRESARIALES
            ==================================================================== */}
        {viewMode === "vacantes" && (
          <div className="space-y-5">
            {loadingOpps ? (
              <div className="p-14 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center text-sm text-[#A7B1BE]">
                Consultando oportunidades laborales activas...
              </div>
            ) : opportunities.length === 0 ? (
              <div className="p-12 rounded-3xl bg-[#1E232A] border border-white/[0.08] text-center space-y-4">
                <Building2 className="w-10 h-10 text-[#FF5F00] mx-auto" />
                <div className="max-w-lg mx-auto space-y-1.5">
                  <h3 className="text-xl font-bold text-white">
                    Aún no hay vacantes abiertas publicadas por empresas
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A7B1BE]">
                    Las constructoras y contratistas registrados pueden publicar sus requerimientos
                    de operadores y técnicos para recibir postulaciones verificadas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!isLoggedIn) router.push("/login");
                    else setShowPublishVacancy(true);
                  }}
                  className="px-6 py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs sm:text-sm font-semibold"
                >
                  Publicar primera oportunidad laboral
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {opportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-7 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-semibold">
                          {opp.companyName}
                        </span>
                        <span className="text-xs text-[#A7B1BE] inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#FF5F00]" />
                          {opp.city}, {opp.department}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-white">{opp.title}</h3>
                      <p className="text-xs sm:text-sm text-[#A7B1BE] leading-relaxed">
                        {opp.description}
                      </p>

                      <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                        <span className="px-2.5 py-1 rounded-xl bg-[#14171C] text-[#D0D7E2]">
                          Modalidad: {MODALITY_LABELS[opp.contractModality] || opp.contractModality}
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-[#14171C] text-[#D0D7E2]">
                          Exp. mín: {opp.minYearsExperience} años
                        </span>
                        {opp.requiresPracticalEval && (
                          <span className="px-2.5 py-1 rounded-xl bg-emerald-950/70 text-emerald-300 border border-emerald-500/30">
                            Requiere práctica aprobada
                          </span>
                        )}
                        {opp.salaryRangeLabel && (
                          <span className="px-2.5 py-1 rounded-xl bg-[#282F39] text-white font-mono">
                            {opp.salaryRangeLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVacancyId(opp.id);
                          setViewMode("personal");
                        }}
                        className="text-xs font-semibold text-[#A7B1BE] hover:text-white underline underline-offset-4"
                      >
                        Buscar perfiles compatibles &rarr;
                      </button>

                      <button
                        type="button"
                        disabled={applyingOppId === opp.id}
                        onClick={() => handleQuickApply(opp.id)}
                        className="px-5 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {applyingOppId === opp.id ? "Enviando..." : "Postularme con mi Pasaporte"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            MODAL DE FICHA PÚBLICA DEL OPERADOR Y SOLICITUD DE CONTACTO
            ==================================================================== */}
        {selectedProfile && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm p-4 overflow-y-auto flex items-center justify-center">
            <div className="w-full max-w-2xl bg-[#1E232A] rounded-3xl border border-white/[0.1] p-6 sm:p-8 space-y-6 my-8 shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <span className="text-xs font-mono text-[#FF5F00]">
                    {selectedProfile.publicCode}
                  </span>
                  <h2 className="text-2xl font-bold text-white mt-0.5">
                    {selectedProfile.fullName}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A7B1BE]">
                    {selectedProfile.occupationalCategory} &bull; {selectedProfile.city},{" "}
                    {selectedProfile.department}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProfile(null)}
                  className="p-2 rounded-full bg-[#282F39] text-[#A7B1BE] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Los 6 Estados de Verificación del Trabajador */}
              <div>
                <h3 className="text-xs font-bold text-white mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#FF5F00]" />
                  <span>Trazabilidad de los 6 estados de verificación</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    { n: 1, t: "Perfil registrado", ok: selectedProfile.verificationStates.verif1Registered },
                    { n: 2, t: "Identidad verificada", ok: selectedProfile.verificationStates.verif2Identity },
                    { n: 3, t: "Teoría completada", ok: selectedProfile.verificationStates.verif3TheoryCompleted },
                    { n: 4, t: "Práctica registrada", ok: selectedProfile.verificationStates.verif4PracticeLogged },
                    { n: 5, t: "Evaluación práctica", ok: selectedProfile.verificationStates.verif5PracticalPassed },
                    { n: 6, t: "Certificación externa", ok: selectedProfile.verificationStates.verif6ExternalCert },
                  ].map((st) => (
                    <div
                      key={st.n}
                      className={`p-2.5 rounded-2xl border flex items-center gap-2 ${
                        st.ok
                          ? "bg-[#282F39] border-[#FF5F00]/40 text-white"
                          : "bg-[#14171C] border-white/[0.05] text-[#6C7785]"
                      }`}
                    >
                      {st.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5F00] shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{st.t}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Acreditaciones Vigentes */}
              {selectedProfile.verifiedCredentials.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-white">
                    Constancias y documentos verificables ({selectedProfile.verifiedCredentials.length})
                  </h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {selectedProfile.verifiedCredentials.map((cred) => (
                      <Link
                        key={cred.verificationCode}
                        href={`/verificar?codigo=${encodeURIComponent(cred.verificationCode)}`}
                        className="p-3 rounded-2xl bg-[#14171C] hover:bg-[#282F39] border border-white/[0.06] flex items-center justify-between gap-3 text-xs transition-colors"
                      >
                        <div>
                          <strong className="text-white block">{cred.title}</strong>
                          <span className="text-[#8E99A6]">
                            Expedida por: {cred.issuingEntity} ({cred.hoursIntensity}h)
                          </span>
                        </div>
                        <span className="text-[#FF5F00] font-mono inline-flex items-center gap-1 shrink-0">
                          {cred.verificationCode}
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Solicitud Formal de Contacto */}
              {selectedProfile.canReceiveContactRequests ? (
                <form
                  onSubmit={handleSendContactRequest}
                  className="p-5 rounded-2xl bg-[#14171C] border border-white/[0.08] space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      Enviar invitación o solicitud de contratación
                    </h3>
                    <span className="text-[11px] text-[#FF5F00] font-semibold">
                      Protegido Ley 1581
                    </span>
                  </div>
                  <p className="text-xs text-[#A7B1BE]">
                    Los datos directos del trabajador se desbloquean en tu panel corporativo una
                    vez él apruebe esta solicitud desde su Pasaporte Digital.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={reqProjectRole}
                      onChange={(e) => setReqProjectRole(e.target.value)}
                      placeholder="Cargo / Frente de obra ofrecido *"
                      className="w-full px-3.5 py-2.5 bg-[#1E232A] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={reqCity}
                        onChange={(e) => setReqCity(e.target.value)}
                        placeholder="Ciudad *"
                        className="w-full px-3 py-2.5 bg-[#1E232A] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                      />
                      <select
                        value={reqModality}
                        onChange={(e) => setReqModality(e.target.value)}
                        className="w-full px-2.5 py-2.5 bg-[#1E232A] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                      >
                        <option value="obra_labor">Obra/labor</option>
                        <option value="termino_fijo">Término fijo</option>
                        <option value="indefinido">Indefinido</option>
                        <option value="por_dias">Por días</option>
                      </select>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    required
                    value={reqMessage}
                    onChange={(e) => setReqMessage(e.target.value)}
                    placeholder="Detalla el equipo a operar, duración estimada del proyecto y condiciones principales..."
                    className="w-full px-3.5 py-2.5 bg-[#1E232A] rounded-xl border border-white/[0.08] text-xs text-white focus:border-[#FF5F00] focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={sendingRequest}
                    className="w-full py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {sendingRequest
                        ? "Enviando solicitud..."
                        : isLoggedIn
                          ? "Enviar solicitud formal al operador"
                          : "Iniciar sesión empresarial para contactar"}
                    </span>
                  </button>
                </form>
              ) : (
                <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06] flex items-center gap-3 text-xs text-[#A7B1BE]">
                  <AlertTriangle className="w-4 h-4 text-[#FF5F00] shrink-0" />
                  <span>
                    Este trabajador mantiene visible su ficha técnica pero desactivó temporalmente
                    la recepción de solicitudes directas de contacto.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TalentoPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 bg-[#131518] min-h-screen text-center text-sm text-[#A7B1BE]">
          Cargando Directorio de Talento Técnico Verificado...
        </div>
      }
    >
      <TalentCatalogContent />
    </Suspense>
  );
}
