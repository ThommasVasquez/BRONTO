"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  HardHat,
  Lock,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Sliders,
  Wrench,
} from "lucide-react";

interface PassportEnrollment {
  id: string;
  courseId: string;
  courseTitle: string;
  courseCategory: string;
  courseCategoryLabel: string;
  targetMachines: string;
  totalHours: number;
  hoursCompleted: number;
  modality: string;
  badgeTitle: string;
  badgeLevel: string;
  status: string;
  theoryScore: number | null;
  practicalScore: number | null;
  practiceDate: string | null;
  practiceEquipment: string | null;
  evaluatorName: string | null;
  partnerEntityName: string | null;
  enrolledAt: string;
}

interface PassportCredential {
  id: string;
  verificationCode: string;
  credentialKind:
    | "constancia_capacitacion"
    | "acta_evaluacion_practica"
    | "certificacion_externa_verificada";
  title: string;
  scopeDescription: string;
  hoursIntensity: number;
  theoryResult: number | null;
  practicalResult: number | null;
  issuingEntity: string;
  isOfficialAccreditedOrg: boolean;
  authorizedSignerName: string;
  authorizedSignerRole: string;
  externalReferenceCode: string | null;
  issuedAt: string;
  expiresAt: string | null;
  status: string;
  signatureHash: string;
}

interface CatalogCourseOption {
  id: string;
  category: string;
  categoryLabel: string;
  title: string;
  targetMachines: string;
  durationLabel: string;
  hours: number;
  modality: string;
}

interface AuditLogEntry {
  id: string;
  actionType: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

const THEORY_QUESTIONS = [
  {
    q: "Antes de encender un equipo pesado o iniciar turno en obra, ¿cuál es el primer procedimiento obligatorio?",
    options: [
      "Acelerar el motor al máximo para calentar el fluido hidráulico",
      "Ejecutar la inspección preoperacional visual y funcional alrededor del equipo y registrar hallazgos",
      "Desactivar las alarmas sonoras de retroceso si hay personal cerca",
    ],
    correct: 1,
  },
  {
    q: "Ante una fuga activa de aceite hidráulico a alta presión en una manguera, ¿qué acción de seguridad aplica?",
    options: [
      "Buscar el poro pasando la mano con guante de carnaza",
      "Apagar, despresurizar el sistema, aplicar bloqueo/etiquetado (LOTO) y nunca buscar fugas con las manos",
      "Continuar operando hasta el cierre de jornada si el equipo aún responde",
    ],
    correct: 1,
  },
  {
    q: "¿Cuál es la regla crítica al operar cerca de taludes, zanjas o bordes de excavación?",
    options: [
      "Respetar la distancia de seguridad al borde, evaluar estabilidad del terreno y orientar el tren de rodaje perpendicular a la salida",
      "Ubicar los estabilizadores justo sobre el borde sin entibar",
      "Girar bruscamente con el balde lleno en el punto más alto",
    ],
    correct: 0,
  },
  {
    q: "Respecto a una constancia teórica emitida en plataforma digital, ¿cuál es su alcance normativo real?",
    options: [
      "Habilita automáticamente como operador certificado por organismo ONAC sin prueba en máquina",
      "Acredita la fundamentación teórica cursada, pero NO sustituye la evaluación práctica presencial ni una certificación oficial de competencias",
      "Reemplaza el permiso de trabajo de alto riesgo en obra",
    ],
    correct: 1,
  },
  {
    q: "En maniobras con puntos ciegos e interacción con cuadrillas en piso, ¿cómo debe proceder el operador?",
    options: [
      "Confiar únicamente en los espejos laterales",
      "Mantener contacto visual o radial permanente con un señalero/vigía designado y detener la maniobra si lo pierde de vista",
      "Pitar una vez y retroceder de inmediato",
    ],
    correct: 1,
  },
];

export default function OperatorPassportPage() {
  const router = useRouter();
  const { account, isLoggedIn, isLoadingSession, authFetch, logout, updateConsents } =
    useClientAuth();

  const [activeTab, setActiveTab] = useState<
    "formacion" | "credenciales" | "oportunidades" | "perfil" | "privacidad"
  >("formacion");

  const [incomingRequests, setIncomingRequests] = useState<
    Array<{
      id: string;
      companyName: string;
      companyEmail: string | null;
      projectOrRole: string;
      message: string;
      offeredModality: string;
      city: string;
      status: "pendiente" | "autorizada_por_operador" | "rechazada";
      createdAt: string;
    }>
  >([]);
  const [myApplications, setMyApplications] = useState<
    Array<{
      id: string;
      opportunityTitle: string;
      companyName: string;
      city: string;
      contractModality: string;
      status: string;
      createdAt: string;
    }>
  >([]);

  const [loadingData, setLoadingData] = useState(true);
  const [publicCode, setPublicCode] = useState("");
  const [verifStates, setVerifStates] = useState({
    verif1Registered: true,
    verif2Identity: false,
    verif3TheoryCompleted: false,
    verif4PracticeLogged: false,
    verif5PracticalPassed: false,
    verif6ExternalCert: false,
  });

  const [enrollments, setEnrollments] = useState<PassportEnrollment[]>([]);
  const [credentials, setCredentials] = useState<PassportCredential[]>([]);
  const [coursesCatalog, setCoursesCatalog] = useState<CatalogCourseOption[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Estado perfil editable
  const [occCategory, setOccCategory] = useState("");
  const [headline, setHeadline] = useState("");
  const [yearsExp, setYearsExp] = useState("0");
  const [specialtiesText, setSpecialtiesText] = useState("");
  const [equipmentText, setEquipmentText] = useState("");
  const [availability, setAvailability] = useState("disponible");
  const [contractModality, setContractModality] = useState("obra_labor");
  const [city, setCity] = useState("Bogotá D.C.");
  const [department, setDepartment] = useState("Cundinamarca");

  // Consentimientos Ley 1581
  const [cPassport, setCPassport] = useState(true);
  const [cDirectory, setCDirectory] = useState(false);
  const [cPhoto, setCPhoto] = useState(false);
  const [cContact, setCContact] = useState(false);

  // Evaluación teórica modal/inline
  const [activeQuizEnrollment, setActiveQuizEnrollment] = useState<PassportEnrollment | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Registro de certificado externo para revisión
  const [extTitle, setExtTitle] = useState("");
  const [extIssuer, setExtIssuer] = useState("");
  const [extRef, setExtRef] = useState("");
  const [extHours, setExtHours] = useState("24");
  const [extExpires, setExtExpires] = useState("");
  const [submittingExt, setSubmittingExt] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadPassport = useCallback(async () => {
    if (!isLoggedIn) return;
    setLoadingData(true);
    try {
      const res = await authFetch("/api/passport");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.profile) {
          setPublicCode(data.profile.publicCode || "");
          setVerifStates(data.profile.verificationStates);
          setOccCategory(data.profile.occupationalCategory || "");
          setHeadline(data.profile.headline || "");
          setYearsExp(String(data.profile.yearsExperience ?? 0));
          setSpecialtiesText((data.profile.specialties || []).join(", "));
          setEquipmentText((data.profile.operatedEquipment || []).join(", "));
          setAvailability(data.profile.availabilityStatus || "disponible");
          setContractModality(data.profile.contractModality || "obra_labor");
        }
        if (data.holder) {
          setCity(data.holder.city || "Bogotá D.C.");
          setDepartment(data.holder.department || "Cundinamarca");
        }
        if (data.consents) {
          setCPassport(Boolean(data.consents.consentPublicPassport));
          setCDirectory(Boolean(data.consents.consentPublicDirectory));
          setCPhoto(Boolean(data.consents.consentPublicPhoto));
          setCContact(Boolean(data.consents.consentShareContact));
        }
        setEnrollments(data.enrollments || []);
        setCredentials(data.credentials || []);
        setCoursesCatalog(data.coursesCatalog || []);
      }
    } finally {
      setLoadingData(false);
    }
  }, [isLoggedIn, authFetch]);

  const loadAuditLogs = useCallback(async () => {
    if (!isLoggedIn) return;
    const res = await authFetch("/api/privacy/audit");
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      setAuditLogs(data.auditLogs || []);
    }
  }, [isLoggedIn, authFetch]);

  const loadTalentActivity = useCallback(async () => {
    if (!isLoggedIn) return;
    const res = await authFetch("/api/talent/my-activity");
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok && data.role === "worker") {
      setIncomingRequests(data.incomingRequests || []);
      setMyApplications(data.myApplications || []);
    }
  }, [isLoggedIn, authFetch]);

  useEffect(() => {
    if (isLoggedIn) {
      loadPassport();
      loadTalentActivity();
    } else if (!isLoadingSession) {
      setLoadingData(false);
    }
  }, [isLoggedIn, isLoadingSession, loadPassport, loadTalentActivity]);

  const handleRespondCompanyRequest = async (
    requestId: string,
    decision: "autorizada_por_operador" | "rechazada"
  ) => {
    setBanner(null);
    const res = await authFetch("/api/talent/contact-request", {
      method: "PATCH",
      body: JSON.stringify({ requestId, decision }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      setBanner({
        type: "ok",
        text:
          decision === "autorizada_por_operador"
            ? "Has autorizado compartir tus datos de contacto con esta empresa."
            : "Solicitud empresarial declinada; tus datos permanecen ocultos.",
      });
      await loadTalentActivity();
    }
  };

  useEffect(() => {
    if (activeTab === "privacidad" && isLoggedIn) {
      loadAuditLogs();
    }
  }, [activeTab, isLoggedIn, loadAuditLogs]);

  const handleCopyVerifyLink = () => {
    if (!publicCode || typeof window === "undefined") return;
    const link = `${window.location.origin}/verificar?codigo=${encodeURIComponent(publicCode)}`;
    navigator.clipboard?.writeText(link);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleEnroll = async (courseId: string) => {
    setBanner(null);
    const res = await authFetch("/api/enrollments", {
      method: "POST",
      body: JSON.stringify({ courseId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      setBanner({
        type: "ok",
        text: data.alreadyEnrolled
          ? "Ya te encuentras inscrito en este programa formativo."
          : "Inscripción registrada en tu Pasaporte Digital. Ya puedes presentar la evaluación teórica.",
      });
      await loadPassport();
    } else {
      setBanner({ type: "err", text: data.error || "No fue posible inscribir el curso." });
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuizEnrollment) return;
    if (Object.keys(quizAnswers).length < THEORY_QUESTIONS.length) {
      setBanner({ type: "err", text: "Responde todas las preguntas antes de enviar." });
      return;
    }

    let correctCount = 0;
    THEORY_QUESTIONS.forEach((item, idx) => {
      if (quizAnswers[idx] === item.correct) correctCount++;
    });
    const score = Math.round((correctCount / THEORY_QUESTIONS.length) * 100);

    setSubmittingQuiz(true);
    setBanner(null);
    try {
      const res = await authFetch("/api/enrollments/theory-assessment", {
        method: "POST",
        body: JSON.stringify({
          enrollmentId: activeQuizEnrollment.id,
          score,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.passed) {
          setBanner({
            type: "ok",
            text: `Evaluación teórica aprobada (${score}/100). Se habilitó el Estado 3 y se emitió tu Constancia de Fundamentación Teórica con código ${data.verificationCode}.`,
          });
          setActiveQuizEnrollment(null);
          setQuizAnswers({});
          await loadPassport();
        } else {
          setBanner({
            type: "err",
            text: `Puntaje obtenido: ${score}/100. Se requiere mínimo 80/100 para aprobar la fundamentación teórica. Revisa los principios de seguridad y vuelve a intentarlo.`,
          });
        }
      }
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const specialties = specialtiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const operatedEquipment = equipmentText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await authFetch("/api/passport/profile", {
      method: "PATCH",
      body: JSON.stringify({
        occupationalCategory: occCategory,
        headline,
        yearsExperience: Number(yearsExp || 0),
        specialties,
        operatedEquipment,
        availabilityStatus: availability,
        contractModality,
        city,
        department,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      setBanner({
        type: "ok",
        text: "Perfil profesional y habilidades de maquinaria actualizados correctamente.",
      });
      await loadPassport();
    } else {
      setBanner({ type: "err", text: data.error || "Error al guardar el perfil." });
    }
  };

  const handleSubmitExternalCert = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingExt(true);
    setBanner(null);
    try {
      const res = await authFetch("/api/passport/external-cert", {
        method: "POST",
        body: JSON.stringify({
          title: extTitle,
          issuingEntity: extIssuer,
          externalReferenceCode: extRef,
          hoursIntensity: Number(extHours || 16),
          expiresAt: extExpires || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setBanner({
          type: "ok",
          text: `Certificación externa radicada (${data.verificationCode}) en estado de revisión documental. El Estado 6 se activará tras validación del organismo emisor.`,
        });
        setExtTitle("");
        setExtIssuer("");
        setExtRef("");
        setExtExpires("");
        await loadPassport();
      } else {
        setBanner({ type: "err", text: data.error || "No se pudo radicar el soporte externo." });
      }
    } finally {
      setSubmittingExt(false);
    }
  };

  const handleToggleConsent = async (
    field:
      | "consentPublicPassport"
      | "consentPublicDirectory"
      | "consentPublicPhoto"
      | "consentShareContact",
    nextVal: boolean
  ) => {
    setBanner(null);
    if (field === "consentPublicPassport") setCPassport(nextVal);
    if (field === "consentPublicDirectory") setCDirectory(nextVal);
    if (field === "consentPublicPhoto") setCPhoto(nextVal);
    if (field === "consentShareContact") setCContact(nextVal);

    const res = await updateConsents({ [field]: nextVal });
    if (res.success) {
      setBanner({
        type: "ok",
        text: "Preferencia Ley 1581 actualizada y registrada en la bitácora de auditoría.",
      });
      await loadAuditLogs();
    } else {
      setBanner({ type: "err", text: res.error || "No se pudo actualizar el consentimiento." });
    }
  };

  if (isLoadingSession || loadingData) {
    return (
      <div className="py-24 bg-[#131518] min-h-screen flex items-center justify-center">
        <div className="text-sm text-[#A7B1BE]">Cargando Pasaporte Digital del Operador...</div>
      </div>
    );
  }

  if (!isLoggedIn || !account) {
    return (
      <div className="py-10 pb-24 bg-[#131518] min-h-screen">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Pasaporte Digital del Operador" }]} />
          <div className="my-12 max-w-2xl mx-auto bg-[#1E232A] rounded-3xl border border-white/[0.08] p-8 sm:p-12 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-[#FF5F00]/15 border border-[#FF5F00]/35 flex items-center justify-center text-[#FF5F00] mx-auto">
              <HardHat className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Pasaporte Digital del Operador
              </h1>
              <p className="text-sm sm:text-base text-[#A7B1BE] leading-relaxed">
                Crea o consulta tu expediente técnico verificable: cursos cursados, intensidad
                horaria, evaluaciones teóricas y prácticas, constancias con código único y control
                total de privacidad bajo la Ley 1581 de 2012.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-sm shadow-lg shadow-[#FF5F00]/20"
              >
                <span>Iniciar sesión o crear Pasaporte</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/verificar"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white font-medium text-sm"
              >
                <QrCode className="w-4 h-4 text-[#FF5F00]" />
                <span>Verificar un código público</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const verificationMatrix = [
    {
      step: 1,
      title: "Perfil registrado",
      desc: "Cuenta técnica creada con aceptación de política Ley 1581.",
      active: verifStates.verif1Registered,
    },
    {
      step: 2,
      title: "Identidad verificada",
      desc: "Validación documental presencial ante instructor o centro aliado.",
      active: verifStates.verif2Identity,
    },
    {
      step: 3,
      title: "Formación teórica completada",
      desc: "Aprobación de evaluación técnica de seguridad y operación (≥ 80%).",
      active: verifStates.verif3TheoryCompleted,
    },
    {
      step: 4,
      title: "Práctica presencial registrada",
      desc: "Horas de pista u obra registradas con identificación de máquina.",
      active: verifStates.verif4PracticeLogged,
    },
    {
      step: 5,
      title: "Evaluación práctica aprobada",
      desc: "Destreza operativa avalada en campo por instructor autorizado.",
      active: verifStates.verif5PracticalPassed,
    },
    {
      step: 6,
      title: "Certificación externa verificada",
      desc: "Certificado de competencias expedido por organismo acreditado habilitado.",
      active: verifStates.verif6ExternalCert,
    },
  ];

  const totalHoursCompleted = enrollments.reduce((acc, e) => acc + e.hoursCompleted, 0);
  const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));

  return (
    <div className="py-8 sm:py-10 pb-24 bg-[#131518] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Breadcrumbs
          items={[{ label: "Ecosistema Formativo", href: "/capacitacion" }, { label: "Pasaporte Digital" }]}
        />

        {/* Tarjeta Principal del Pasaporte Digital */}
        <section className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-6 sm:p-9 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF5F00] to-[#D94E00] text-white flex items-center justify-center font-bold text-2xl shrink-0 shadow-lg shadow-[#FF5F00]/20">
                {account.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-mono font-semibold">
                    {publicCode || "PERFIL-ACTIVO"}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#14171C] border border-white/[0.07] text-xs text-[#D0D7E2]">
                    {availability === "disponible"
                      ? "Disponible para contratación"
                      : availability === "empleado_abierto"
                        ? "En obra (abierto a ofertas)"
                        : "No disponible actualmente"}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                  {account.fullName}
                </h1>
                <p className="text-sm text-[#A7B1BE] flex flex-wrap items-center gap-3">
                  <span>{occCategory || "Operador Técnico"}</span>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF5F00]" />
                    {city}, {department}
                  </span>
                  <span>&bull;</span>
                  <span className="font-mono text-xs text-[#D0D7E2]">
                    {totalHoursCompleted} h acreditadas
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {publicCode && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyVerifyLink}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#282F39] hover:bg-[#323B47] border border-white/[0.08] text-xs font-semibold text-white transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#FF5F00]" />
                    <span>{copiedCode ? "¡Enlace copiado!" : "Copiar enlace verificable"}</span>
                  </button>
                  <Link
                    href={`/verificar?codigo=${encodeURIComponent(publicCode)}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-xs font-semibold text-white transition-colors shadow-lg shadow-[#FF5F00]/20"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Vista pública</span>
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/login");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#14171C] hover:bg-red-950/50 border border-white/[0.07] text-xs font-medium text-[#A7B1BE] hover:text-red-200 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            </div>
          </div>

          {/* Matriz de los 6 Estados Diferenciados de Verificación */}
          <div className="mt-8 pt-7 border-t border-white/[0.07]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF5F00]" />
                <span>Estados diferenciados de verificación técnica (1 a 6)</span>
              </h2>
              <span className="text-xs text-[#A7B1BE]">
                Progreso real verificable &bull; Sin asignación automática de certificación
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              {verificationMatrix.map((st) => (
                <div
                  key={st.step}
                  className={`rounded-2xl p-4 border transition-all ${
                    st.active
                      ? "bg-[#282F39] border-[#FF5F00]/50"
                      : "bg-[#14171C] border-white/[0.06] opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold text-[#A7B1BE]">
                      ESTADO 0{st.step}
                    </span>
                    {st.active ? (
                      <CheckCircle2 className="w-4 h-4 text-[#FF5F00]" />
                    ) : (
                      <Clock className="w-4 h-4 text-[#6C7785]" />
                    )}
                  </div>
                  <div className="text-xs font-bold text-white leading-snug">{st.title}</div>
                  <p className="text-[11px] text-[#A7B1BE] mt-1 leading-relaxed">{st.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3.5 rounded-2xl bg-[#14171C] border border-white/[0.06] flex items-start gap-2.5 text-xs text-[#A7B1BE]">
              <AlertTriangle className="w-4 h-4 text-[#FF5F00] shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Alcance transparente:</strong> Completar un curso en
                nuestra plataforma habilita constancias propias de formación (Estado 3), pero no
                otorga automáticamente la condición de operador certificado (Estados 5 y 6), la cual
                exige evaluación práctica presencial y/o expedición por organismo habilitado.
              </span>
            </div>
          </div>
        </section>

        {banner && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-center gap-3 ${
              banner.type === "ok"
                ? "bg-emerald-950/50 border-emerald-500/30 text-emerald-200"
                : "bg-red-950/50 border-red-500/30 text-red-200"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{banner.text}</span>
          </div>
        )}

        {/* Pestañas del Pasaporte Digital */}
        <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[#1E232A] border border-white/[0.07]">
          {[
            { id: "formacion" as const, label: "Formación y Evaluaciones", icon: BookOpen },
            {
              id: "credenciales" as const,
              label: `Documentos (${credentials.length})`,
              icon: Award,
            },
            {
              id: "oportunidades" as const,
              label: `Empresas y Vacantes (${incomingRequests.length})`,
              icon: Briefcase,
            },
            { id: "perfil" as const, label: "Perfil y Equipos", icon: Wrench },
            { id: "privacidad" as const, label: "Privacidad Ley 1581", icon: Lock },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[180px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all ${
                  active
                    ? "bg-[#282F39] text-white shadow-sm"
                    : "text-[#A7B1BE] hover:text-white"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-[#FF5F00]" : "text-[#8E99A6]"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: FORMACIÓN Y EVALUACIONES */}
        {activeTab === "formacion" && (
          <div className="space-y-8">
            {activeQuizEnrollment && (
              <form
                onSubmit={handleQuizSubmit}
                className="bg-[#1E232A] rounded-3xl border border-[#FF5F00]/40 p-6 sm:p-8 space-y-6 shadow-2xl"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
                  <div>
                    <span className="text-xs font-semibold text-[#FF5F00]">
                      Evaluación Técnica de Fundamentación Teórica (Mínimo 80/100)
                    </span>
                    <h3 className="text-xl font-bold text-white mt-0.5">
                      {activeQuizEnrollment.courseTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveQuizEnrollment(null)}
                    className="text-xs text-[#A7B1BE] hover:text-white"
                  >
                    Cerrar evaluación
                  </button>
                </div>

                <div className="space-y-5">
                  {THEORY_QUESTIONS.map((qItem, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06] space-y-2.5"
                    >
                      <p className="text-xs sm:text-sm font-semibold text-white">
                        {qIdx + 1}. {qItem.q}
                      </p>
                      <div className="space-y-2">
                        {qItem.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className="flex items-start gap-2.5 text-xs text-[#D0D7E2] cursor-pointer p-2 rounded-xl hover:bg-white/[0.03]"
                          >
                            <input
                              type="radio"
                              name={`q-${qIdx}`}
                              checked={quizAnswers[qIdx] === optIdx}
                              onChange={() =>
                                setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                              }
                              className="mt-0.5 accent-[#FF5F00]"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="submit"
                    disabled={submittingQuiz}
                    className="px-6 py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#FF5F00]/20"
                  >
                    {submittingQuiz
                      ? "Calificando y firmando constancia..."
                      : "Calificar evaluación teórica"}
                  </button>
                </div>
              </form>
            )}

            {/* Mis Cursos Inscritos */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white">Mi historial formativo</h2>
              {enrollments.length === 0 ? (
                <div className="p-8 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center space-y-2">
                  <p className="text-sm font-semibold text-white">
                    Aún no tienes programas inscritos en tu Pasaporte Digital
                  </p>
                  <p className="text-xs text-[#A7B1BE]">
                    Selecciona cualquiera de los programas técnicos disponibles abajo para iniciar
                    tu trazabilidad formativa.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {enrollments.map((enr) => (
                    <div
                      key={enr.id}
                      className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-semibold">
                            {enr.courseCategoryLabel}
                          </span>
                          <span className="text-xs font-mono text-[#D0D7E2]">
                            {enr.hoursCompleted} / {enr.totalHours} h
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white leading-snug">
                          {enr.courseTitle}
                        </h3>
                        <p className="text-xs text-[#A7B1BE]">{enr.targetMachines}</p>

                        <div className="grid grid-cols-2 gap-2.5 pt-2">
                          <div className="p-3 rounded-2xl bg-[#14171C] border border-white/[0.05]">
                            <span className="text-[11px] text-[#8E99A6] block">
                              Resultado teórico
                            </span>
                            <strong className="text-sm font-mono text-white">
                              {enr.theoryScore !== null ? `${enr.theoryScore}/100` : "Pendiente"}
                            </strong>
                          </div>
                          <div className="p-3 rounded-2xl bg-[#14171C] border border-white/[0.05]">
                            <span className="text-[11px] text-[#8E99A6] block">
                              Práctica presencial
                            </span>
                            <strong className="text-sm font-mono text-white">
                              {enr.practicalScore !== null
                                ? `${enr.practicalScore}/100`
                                : "No registrada"}
                            </strong>
                          </div>
                        </div>

                        {enr.evaluatorName && (
                          <p className="text-xs text-[#A7B1BE] pt-1">
                            Evaluador en pista:{" "}
                            <strong className="text-white">{enr.evaluatorName}</strong> (
                            {enr.partnerEntityName})
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
                        <span className="text-xs text-[#A7B1BE]">
                          Estado:{" "}
                          <strong className="text-white">
                            {enr.status.replace(/_/g, " ")}
                          </strong>
                        </span>
                        {(enr.theoryScore === null || enr.theoryScore < 80) && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveQuizEnrollment(enr);
                              setQuizAnswers({});
                            }}
                            className="px-4 py-2 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold"
                          >
                            Presentar examen teórico
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Catálogo de Programas para Inscripción Directa */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">
                  Programas técnicos disponibles ({coursesCatalog.length})
                </h2>
                <Link
                  href="/capacitacion"
                  className="text-xs font-semibold text-[#FF5F00] hover:underline"
                >
                  Ver detalles de Academia &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {coursesCatalog.map((c) => {
                  const already = enrolledCourseIds.has(c.id);
                  return (
                    <div
                      key={c.id}
                      className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <span className="text-[11px] font-semibold text-[#FF5F00]">
                          {c.categoryLabel} &bull; {c.hours}h
                        </span>
                        <h3 className="text-sm font-bold text-white leading-snug">{c.title}</h3>
                        <p className="text-xs text-[#8E99A6] line-clamp-2">{c.targetMachines}</p>
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => handleEnroll(c.id)}
                        className={`w-full py-2.5 px-4 rounded-full text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                          already
                            ? "bg-[#282F39] text-[#8E99A6] cursor-default"
                            : "bg-[#282F39] hover:bg-[#FF5F00] text-white"
                        }`}
                      >
                        {already ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5F00]" />
                            <span>Inscrito en pasaporte</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Vincular programa</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DOCUMENTOS, CONSTANCIAS Y CERTIFICACIONES */}
        {activeTab === "credenciales" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-xl font-bold text-white">
                Documentos emitidos y soportes verificables
              </h2>
              {credentials.length === 0 ? (
                <div className="p-8 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center space-y-2">
                  <FileCheck2 className="w-8 h-8 text-[#FF5F00] mx-auto" />
                  <p className="text-sm font-semibold text-white">
                    Aún no registras constancias ni certificaciones emitidas
                  </p>
                  <p className="text-xs text-[#A7B1BE]">
                    Aprueba la evaluación teórica de un curso inscrito o radica tus certificados
                    oficiales externos para revisión documental.
                  </p>
                </div>
              ) : (
                credentials.map((cred) => (
                  <div
                    key={cred.id}
                    className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          cred.credentialKind === "certificacion_externa_verificada"
                            ? "bg-sky-950/70 border border-sky-500/30 text-sky-300"
                            : cred.credentialKind === "acta_evaluacion_practica"
                              ? "bg-emerald-950/70 border border-emerald-500/30 text-emerald-300"
                              : "bg-[#282F39] text-[#FF5F00]"
                        }`}
                      >
                        {cred.credentialKind === "certificacion_externa_verificada"
                          ? "Certificación Oficial Externa"
                          : cred.credentialKind === "acta_evaluacion_practica"
                            ? "Acta de Evaluación Práctica Presencial"
                            : "Constancia de Capacitación Propia BRONTO®"}
                      </span>

                      <span className="text-xs font-mono text-[#D0D7E2]">
                        {cred.verificationCode}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">{cred.title}</h3>
                      <p className="text-xs text-[#A7B1BE] mt-1 leading-relaxed">
                        {cred.scopeDescription}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-white/[0.07]">
                      <div>
                        <span className="text-[#8E99A6] block">Entidad emisora</span>
                        <strong className="text-white">{cred.issuingEntity}</strong>
                      </div>
                      <div>
                        <span className="text-[#8E99A6] block">Intensidad</span>
                        <strong className="text-white font-mono">{cred.hoursIntensity} horas</strong>
                      </div>
                      <div>
                        <span className="text-[#8E99A6] block">Estado</span>
                        <strong className="text-white uppercase">{cred.status}</strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[11px] font-mono text-[#8E99A6]">
                        Firma HMAC: {cred.signatureHash}...
                      </span>
                      <Link
                        href={`/verificar?codigo=${encodeURIComponent(cred.verificationCode)}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5F00] hover:underline"
                      >
                        <span>Abrir página pública de verificación</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Formulario para Radicar Certificación Oficial Externa (Estado 6 sujeto a verificación) */}
            <form
              onSubmit={handleSubmitExternalCert}
              className="lg:col-span-5 bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 sm:p-7 space-y-4"
            >
              <div>
                <span className="text-xs font-semibold text-[#FF5F00]">
                  Homologación Documental Externa
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Registrar certificación oficial de competencias
                </h3>
                <p className="text-xs text-[#A7B1BE] mt-1 leading-relaxed">
                  Si cuentas con certificación vigente expedida por SENA, organismo acreditado ONAC
                  o centro autorizado Res. 4272, radícala aquí para verificación documental.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Denominación de la norma o certificado *
                </label>
                <input
                  type="text"
                  required
                  value={extTitle}
                  onChange={(e) => setExtTitle(e.target.value)}
                  placeholder="Ej: Trabajo Seguro en Alturas Nivel Avanzado Res. 4272"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Organismo certificador habilitado *
                </label>
                <input
                  type="text"
                  required
                  value={extIssuer}
                  onChange={(e) => setExtIssuer(e.target.value)}
                  placeholder="Ej: SENA / Organismo Acreditado ONAC"
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Radicado / Serial oficial *
                  </label>
                  <input
                    type="text"
                    required
                    value={extRef}
                    onChange={(e) => setExtRef(e.target.value)}
                    placeholder="RAD-2026-8891"
                    className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                    Intensidad (horas)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={extHours}
                    onChange={(e) => setExtHours(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Fecha de vencimiento (si aplica)
                </label>
                <input
                  type="date"
                  value={extExpires}
                  onChange={(e) => setExtExpires(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingExt}
                className="w-full py-3 px-5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs sm:text-sm font-semibold transition-all"
              >
                {submittingExt ? "Radicando soporte..." : "Enviar para verificación documental"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: PERFIL Y EQUIPOS OPERADOS */}
        {activeTab === "perfil" && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 sm:p-9 space-y-6 max-w-4xl"
          >
            <div>
              <h2 className="text-xl font-bold text-white">
                Perfil técnico, maquinaria y disponibilidad laboral
              </h2>
              <p className="text-xs text-[#A7B1BE] mt-1">
                Esta información alimenta tu Pasaporte Digital y, únicamente si lo autorizas en la
                pestaña de Privacidad, tu ficha en el Directorio de Talento Técnico.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Categoría ocupacional
                </label>
                <input
                  type="text"
                  value={occCategory}
                  onChange={(e) => setOccCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Años de experiencia declarada en campo
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={yearsExp}
                  onChange={(e) => setYearsExp(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white font-mono focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                Resumen profesional
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Ej: Operador de excavación profunda, zanjeo urbano y perfilado de taludes"
                className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Equipos que sabes operar (separados por coma)
                </label>
                <input
                  type="text"
                  value={equipmentText}
                  onChange={(e) => setEquipmentText(e.target.value)}
                  placeholder="Excavadora 20T, Retroexcavadora 4x4, Minicargador"
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Especialidades técnicas (separadas por coma)
                </label>
                <input
                  type="text"
                  value={specialtiesText}
                  onChange={(e) => setSpecialtiesText(e.target.value)}
                  placeholder="Movimiento de tierras, Izaje seguro, Andamios Ringlock"
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">Ciudad</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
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
                  className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Disponibilidad laboral
                </label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  <option value="disponible">Disponible inmediato</option>
                  <option value="empleado_abierto">Trabajando (abierto a ofertas)</option>
                  <option value="no_disponible">No disponible</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                  Modalidad buscada
                </label>
                <select
                  value={contractModality}
                  onChange={(e) => setContractModality(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  <option value="obra_labor">Obra o labor</option>
                  <option value="termino_fijo">Término fijo</option>
                  <option value="indefinido">Término indefinido</option>
                  <option value="por_dias">Relevo / Por días</option>
                  <option value="cualquiera">Cualquier modalidad</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#FF5F00]/20"
            >
              Guardar perfil profesional
            </button>
          </form>
        )}

        {/* TAB 4: CENTRO DE PRIVACIDAD LEY 1581 Y BITÁCORA AUDITADA */}
        {activeTab === "privacidad" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-5 h-5 text-[#FF5F00]" />
                <h2 className="text-xl font-bold text-white">
                  Control granular de datos (Ley 1581 de 2012)
                </h2>
              </div>
              <p className="text-xs text-[#A7B1BE] leading-relaxed">
                Administra en tiempo real qué información autorizas publicar o consultar. Tu número
                de cédula, teléfono y correo electrónico nunca son visibles públicamente.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  {
                    field: "consentPublicPassport" as const,
                    title: "Consulta pública de código de verificación",
                    desc: "Permite que interventores validen tus códigos BRT-VER / OP-BRT en línea.",
                    val: cPassport,
                  },
                  {
                    field: "consentPublicDirectory" as const,
                    title: "Visibilidad en el Directorio de Talento Técnico",
                    desc: "Autoriza aparecer en búsquedas empresariales de operadores.",
                    val: cDirectory,
                  },
                  {
                    field: "consentPublicPhoto" as const,
                    title: "Mostrar fotografía profesional en perfil",
                    desc: "Autoriza visualizar tu fotografía opcional en el directorio.",
                    val: cPhoto,
                  },
                  {
                    field: "consentShareContact" as const,
                    title: "Recepción de solicitudes de contacto laboral",
                    desc: "Permite que empresas verificadas soliciten contactarte para vacantes.",
                    val: cContact,
                  },
                ].map((item) => (
                  <div
                    key={item.field}
                    className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.06] flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs sm:text-sm font-semibold text-white">
                        {item.title}
                      </div>
                      <p className="text-xs text-[#8E99A6] mt-0.5">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.val}
                      onClick={() => handleToggleConsent(item.field, !item.val)}
                      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                        item.val ? "bg-[#FF5F00]" : "bg-[#282F39]"
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                          item.val ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-white">Bitácora inmutable de trazabilidad</h2>
              <p className="text-xs text-[#A7B1BE]">
                Registro auditable de accesos, cambios de consentimiento, inscripciones y consultas
                públicas sobre tus credenciales.
              </p>
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#8E99A6] py-6 text-center">
                    Cargando registros de auditoría...
                  </p>
                ) : (
                  auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-2xl bg-[#14171C] border border-white/[0.06] flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <strong className="text-white font-mono text-[11px] block">
                          {log.actionType}
                        </strong>
                        <span className="text-[#8E99A6]">
                          Entidad: {log.entityType} {log.entityId ? `(${log.entityId.slice(0, 14)})` : ""}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#A7B1BE] shrink-0">
                        {new Date(log.createdAt).toLocaleString("es-CO", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB OPORTUNIDADES Y SOLICITUDES DE EMPRESAS INTERESADAS */}
        {activeTab === "oportunidades" && (
          <div className="space-y-6">
            <div className="p-5 sm:p-6 rounded-3xl bg-[#1E232A] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#FF5F00]">
                  Estado en el Directorio de Talento Técnico
                </span>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  {cDirectory
                    ? "Tu ficha profesional está visible para empresas contratantes"
                    : "Tu ficha está oculta actualmente en el directorio público"}
                </h2>
                <p className="text-xs text-[#A7B1BE] mt-0.5">
                  {cContact
                    ? "Recepción de invitaciones empresariales: ACTIVA (bajo aprobación previa)."
                    : "Recepción de invitaciones empresariales: DESACTIVADA."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                {!cDirectory && (
                  <button
                    type="button"
                    onClick={async () => {
                      await handleToggleConsent("consentPublicDirectory", true);
                      await handleToggleConsent("consentShareContact", true);
                    }}
                    className="px-4 py-2.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold"
                  >
                    Activar aparición en Directorio
                  </button>
                )}
                <Link
                  href="/talento?vista=vacantes"
                  className="px-4 py-2.5 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Explorar vacantes abiertas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                <h3 className="text-lg font-bold text-white">
                  Empresas interesadas en contratarte ({incomingRequests.length})
                </h3>
                {incomingRequests.length === 0 ? (
                  <div className="p-8 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center space-y-2">
                    <Building2 className="w-8 h-8 text-[#FF5F00] mx-auto" />
                    <p className="text-sm font-semibold text-white">
                      Aún no tienes solicitudes directas de empresas
                    </p>
                    <p className="text-xs text-[#A7B1BE]">
                      Mantén actualizado tu perfil de equipos operados y activa tu visibilidad para
                      recibir invitaciones laborales.
                    </p>
                  </div>
                ) : (
                  incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#FF5F00]">{req.companyName}</span>
                        <span className="text-[11px] font-mono text-[#A7B1BE] uppercase">
                          {req.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-white">
                        {req.projectOrRole} &bull; {req.city}
                      </h4>
                      <p className="text-xs text-[#D0D7E2] leading-relaxed">{req.message}</p>

                      {req.status === "pendiente" ? (
                        <div className="pt-2 flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleRespondCompanyRequest(req.id, "autorizada_por_operador")
                            }
                            className="px-4 py-2 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white text-xs font-semibold"
                          >
                            Autorizar compartir mi contacto
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespondCompanyRequest(req.id, "rechazada")}
                            className="px-4 py-2 rounded-full bg-[#282F39] hover:bg-[#323B47] text-[#A7B1BE] text-xs font-semibold"
                          >
                            Declinar
                          </button>
                        </div>
                      ) : (
                        req.companyEmail && (
                          <div className="p-3 rounded-2xl bg-[#14171C] text-xs text-emerald-300">
                            Contacto corporativo habilitado: <strong>{req.companyEmail}</strong>
                          </div>
                        )
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <h3 className="text-lg font-bold text-white">
                  Mis postulaciones ({myApplications.length})
                </h3>
                {myApplications.length === 0 ? (
                  <div className="p-8 rounded-3xl bg-[#1E232A] border border-white/[0.07] text-center space-y-2">
                    <p className="text-xs text-[#A7B1BE]">
                      No te has postulado a vacantes empresariales todavía.
                    </p>
                  </div>
                ) : (
                  myApplications.map((app) => (
                    <div
                      key={app.id}
                      className="bg-[#1E232A] rounded-2xl border border-white/[0.07] p-4 space-y-1"
                    >
                      <div className="text-xs font-semibold text-[#FF5F00]">{app.companyName}</div>
                      <div className="text-sm font-bold text-white">{app.opportunityTitle}</div>
                      <div className="text-xs text-[#A7B1BE]">
                        {app.city} &bull; Estado: <strong className="text-white">{app.status}</strong>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
