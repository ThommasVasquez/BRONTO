"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import { coursesData } from "@/data/coursesData";
import { siteConfig } from "@/data/siteConfig";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  HardHat,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";

const PWA_THEORY_QUESTIONS = [
  {
    q: "Antes de encender un equipo pesado en obra, ¿cuál es el primer paso obligatorio?",
    options: [
      "Acelerar a fondo en frío",
      "Realizar la inspección preoperacional completa y registrar hallazgos",
      "Omitir revisión si operó ayer",
    ],
    correct: 1,
  },
  {
    q: "Ante una fuga activa de aceite hidráulico a alta presión, ¿qué debes hacer?",
    options: [
      "Buscar la fuga con la mano enguantada",
      "Apagar, despresurizar, aplicar bloqueo LOTO y nunca usar las manos",
      "Seguir operando hasta terminar turno",
    ],
    correct: 1,
  },
  {
    q: "¿Cómo debe ubicarse la máquina respecto al borde de una excavación o talud?",
    options: [
      "Con distancia de seguridad y tren de rodaje perpendicular al borde para salida rápida",
      "Pegada al borde sin entibado",
      "Con giro brusco sobre la berma",
    ],
    correct: 0,
  },
  {
    q: "¿Cuál es el alcance real de una constancia teórica emitida en plataforma?",
    options: [
      "Certifica automáticamente como operador ONAC",
      "Acredita fundamentación teórica, pero NO sustituye la evaluación práctica presencial",
      "Reemplaza permisos de alto riesgo",
    ],
    correct: 1,
  },
  {
    q: "En maniobras con puntos ciegos y personal en piso, ¿qué regla aplica?",
    options: [
      "Guiarse solo por espejos",
      "Coordinar con vigía/señalero y detenerse de inmediato si se pierde contacto visual",
      "Retroceder pitando una sola vez",
    ],
    correct: 1,
  },
];

interface PwaPassportAndAccountTabProps {
  isStandalone: boolean;
  onInstallClick: () => void;
  onOpenVerifyCode: (code?: string) => void;
  showToast: (msg: string) => void;
}

export const PwaPassportAndAccountTab: React.FC<PwaPassportAndAccountTabProps> = ({
  isStandalone,
  onInstallClick,
  onOpenVerifyCode,
  showToast,
}) => {
  const {
    isLoggedIn,
    isLoadingSession,
    account,
    login,
    register,
    logout,
    updateConsents,
    authFetch,
  } = useClientAuth();

  // Auth mode (when logged out)
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regRole, setRegRole] = useState<"worker" | "company" | "partner">("worker");
  const [regName, setRegName] = useState("");
  const [regCompany, setRegCompany] = useState("");
  const [regDoc, setRegDoc] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regCity, setRegCity] = useState("Bogotá D.C.");
  const [cData, setCData] = useState(false);
  const [cDir, setCDir] = useState(false);
  const [cShare, setCShare] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState("");

  // Worker Passport sub-navigation
  const [workerSub, setWorkerSub] = useState<"cursos" | "empresas" | "perfil" | "ley1581">(
    "cursos"
  );
  // Company / Partner sub-navigation
  const [corpSub, setCorpSub] = useState<"flota" | "talento" | "pista">("flota");

  // Worker state
  const [publicCode, setPublicCode] = useState("");
  const [verifStates, setVerifStates] = useState({
    verif1Registered: true,
    verif2Identity: false,
    verif3TheoryCompleted: false,
    verif4PracticeLogged: false,
    verif5PracticalPassed: false,
    verif6ExternalCert: false,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [enrollments, setEnrollments] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [credentials, setCredentials] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [incomingReqs, setIncomingReqs] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const [occCat, setOccCat] = useState("");
  const [yearsExp, setYearsExp] = useState("0");
  const [equipText, setEquipText] = useState("");
  const [specText, setSpecText] = useState("");
  const [avail, setAvail] = useState("disponible");

  const [swPassport, setSwPassport] = useState(true);
  const [swDirectory, setSwDirectory] = useState(false);
  const [swPhoto, setSwPhoto] = useState(false);
  const [swContact, setSwContact] = useState(false);

  // Quiz Bottom Sheet
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [quizEnrollment, setQuizEnrollment] = useState<any | null>(null);
  const [quizAns, setQuizAns] = useState<Record<number, number>>({});
  const [quizBusy, setQuizBusy] = useState(false);

  // External Cert Form
  const [showExtSheet, setShowExtSheet] = useState(false);
  const [extTitle, setExtTitle] = useState("");
  const [extIssuer, setExtIssuer] = useState("");
  const [extRef, setExtRef] = useState("");

  // Corporate state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [fleet, setFleet] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [sentReqs, setSentReqs] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [myOpps, setMyOpps] = useState<any[]>([]);
  const [showEqSheet, setShowEqSheet] = useState(false);
  const [eqName, setEqName] = useState("");
  const [eqBrand, setEqBrand] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqSerial, setEqSerial] = useState("");
  const [eqProject, setEqProject] = useState("");

  // Partner Practical Eval state
  const [pOpId, setPOpId] = useState("");
  const [pCourse, setPCourse] = useState(coursesData[0]?.id || "excavadora-orugas");
  const [pScore, setPScore] = useState("90");
  const [pEquip, setPEquip] = useState("");
  const [pBusy, setPBusy] = useState(false);

  const loadWorkerData = useCallback(async () => {
    const [pRes, tRes, aRes] = await Promise.all([
      authFetch("/api/passport"),
      authFetch("/api/talent/my-activity"),
      authFetch("/api/privacy/audit"),
    ]);
    const pData = await pRes.json().catch(() => ({}));
    const tData = await tRes.json().catch(() => ({}));
    const aData = await aRes.json().catch(() => ({}));

    if (pRes.ok && pData.ok) {
      if (pData.profile) {
        setPublicCode(pData.profile.publicCode || "");
        setVerifStates(pData.profile.verificationStates);
        setOccCat(pData.profile.occupationalCategory || "");
        setYearsExp(String(pData.profile.yearsExperience ?? 0));
        setEquipText((pData.profile.operatedEquipment || []).join(", "));
        setSpecText((pData.profile.specialties || []).join(", "));
        setAvail(pData.profile.availabilityStatus || "disponible");
      }
      if (pData.consents) {
        setSwPassport(Boolean(pData.consents.consentPublicPassport));
        setSwDirectory(Boolean(pData.consents.consentPublicDirectory));
        setSwPhoto(Boolean(pData.consents.consentPublicPhoto));
        setSwContact(Boolean(pData.consents.consentShareContact));
      }
      setEnrollments(pData.enrollments || []);
      setCredentials(pData.credentials || []);
    }
    if (tRes.ok && tData.ok) {
      setIncomingReqs(tData.incomingRequests || []);
    }
    if (aRes.ok && aData.ok) {
      setAuditLogs(aData.auditLogs || []);
    }
  }, [authFetch]);

  const loadCorpData = useCallback(async () => {
    const [fRes, tRes] = await Promise.all([
      authFetch("/api/company/fleet"),
      authFetch("/api/talent/my-activity"),
    ]);
    const fData = await fRes.json().catch(() => ({}));
    const tData = await tRes.json().catch(() => ({}));
    if (fRes.ok && fData.ok) setFleet(fData.fleet || []);
    if (tRes.ok && tData.ok) {
      setSentReqs(tData.sentRequests || []);
      setMyOpps(tData.myOpportunities || []);
    }
  }, [authFetch]);

  useEffect(() => {
    if (!isLoggedIn || !account) return;
    if (account.role === "worker") {
      loadWorkerData();
    } else {
      loadCorpData();
    }
  }, [isLoggedIn, account, loadWorkerData, loadCorpData]);

  const handlePwaLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    setAuthBusy(true);
    try {
      const res = await login(email.trim(), password);
      if (res.success) {
        showToast("Sesión iniciada");
      } else {
        setAuthErr(res.error || "Credenciales incorrectas");
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePwaRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr("");
    if (!cData) {
      setAuthErr("Debes aceptar el tratamiento de datos Ley 1581 de 2012.");
      return;
    }
    setAuthBusy(true);
    try {
      const res = await register({
        email: email.trim(),
        password,
        fullName: regName.trim(),
        role: regRole,
        companyName: regRole !== "worker" ? regCompany.trim() : undefined,
        nitOrDocType: regRole === "company" ? "NIT" : "CC",
        documentNumber: regDoc.trim() || undefined,
        phone: regPhone.trim() || undefined,
        city: regCity,
        department: "Cundinamarca",
        consentDataTreatment: true,
        consentPublicPassport: true,
        consentPublicDirectory: cDir,
        consentShareContact: cShare,
      });
      if (res.success) {
        showToast("Cuenta creada en BRONTO®");
      } else {
        setAuthErr(res.error || "No fue posible crear la cuenta");
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizEnrollment) return;
    if (Object.keys(quizAns).length < PWA_THEORY_QUESTIONS.length) {
      showToast("Responde las 5 preguntas");
      return;
    }
    let okCount = 0;
    PWA_THEORY_QUESTIONS.forEach((item, idx) => {
      if (quizAns[idx] === item.correct) okCount++;
    });
    const score = Math.round((okCount / PWA_THEORY_QUESTIONS.length) * 100);
    setQuizBusy(true);
    try {
      const res = await authFetch("/api/enrollments/theory-assessment", {
        method: "POST",
        body: JSON.stringify({ enrollmentId: quizEnrollment.id, score }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.passed) {
          showToast(`Aprobado (${score}/100) · ${data.verificationCode}`);
          setQuizEnrollment(null);
          setQuizAns({});
          await loadWorkerData();
        } else {
          showToast(`Puntaje ${score}/100 · Mínimo requerido 80`);
        }
      }
    } finally {
      setQuizBusy(false);
    }
  };

  const handleSaveWorkerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/passport/profile", {
      method: "PATCH",
      body: JSON.stringify({
        occupationalCategory: occCat,
        yearsExperience: Number(yearsExp || 0),
        operatedEquipment: equipText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        specialties: specText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        availabilityStatus: avail,
        contractModality: "obra_labor",
      }),
    });
    if (res.ok) {
      showToast("Perfil técnico guardado");
      await loadWorkerData();
    }
  };

  const handleToggleSwitch = async (
    field:
      | "consentPublicPassport"
      | "consentPublicDirectory"
      | "consentPublicPhoto"
      | "consentShareContact",
    val: boolean
  ) => {
    if (field === "consentPublicPassport") setSwPassport(val);
    if (field === "consentPublicDirectory") setSwDirectory(val);
    if (field === "consentPublicPhoto") setSwPhoto(val);
    if (field === "consentShareContact") setSwContact(val);
    const res = await updateConsents({ [field]: val });
    if (res.success) {
      showToast("Privacidad Ley 1581 actualizada");
      await loadWorkerData();
    }
  };

  const handleRespondReq = async (
    requestId: string,
    decision: "autorizada_por_operador" | "rechazada"
  ) => {
    const res = await authFetch("/api/talent/contact-request", {
      method: "PATCH",
      body: JSON.stringify({ requestId, decision }),
    });
    if (res.ok) {
      showToast(
        decision === "autorizada_por_operador" ? "Contacto autorizado" : "Solicitud declinada"
      );
      await loadWorkerData();
    }
  };

  const handleAddExternalCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/passport/external-cert", {
      method: "POST",
      body: JSON.stringify({
        title: extTitle,
        issuingEntity: extIssuer,
        externalReferenceCode: extRef,
        hoursIntensity: 24,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      showToast(`Radicado en revisión: ${data.verificationCode}`);
      setShowExtSheet(false);
      setExtTitle("");
      setExtIssuer("");
      setExtRef("");
      await loadWorkerData();
    }
  };

  const handleAddEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/company/fleet", {
      method: "POST",
      body: JSON.stringify({
        equipmentName: eqName,
        manufacturer: eqBrand,
        model: eqModel,
        serialOrInternalCode: eqSerial,
        nominalCapacity: "Estándar obra",
        projectName: eqProject,
        projectLocation: "Bogotá D.C.",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      showToast(`QR generado: ${data.qrCode}`);
      setShowEqSheet(false);
      setEqName("");
      setEqBrand("");
      setEqModel("");
      setEqSerial("");
      setEqProject("");
      await loadCorpData();
    }
  };

  const handleIssuePracticalPwa = async (e: React.FormEvent) => {
    e.preventDefault();
    setPBusy(true);
    try {
      const res = await authFetch("/api/credentials/issue-practical", {
        method: "POST",
        body: JSON.stringify({
          operatorIdentifier: pOpId.trim(),
          courseId: pCourse,
          practicalScore: Number(pScore),
          practiceEquipment: pEquip.trim(),
          verifyIdentity: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        showToast(
          data.verificationCode
            ? `Acta emitida: ${data.verificationCode}`
            : "Práctica registrada"
        );
        setPOpId("");
        setPEquip("");
      } else {
        showToast(data.error || "No se pudo emitir acta");
      }
    } finally {
      setPBusy(false);
    }
  };

  if (isLoadingSession) {
    return (
      <div className="rounded-2xl bg-[#1E232B] p-8 text-center text-xs text-[#9BA5B4]">
        Verificando sesión segura...
      </div>
    );
  }

  return (
    <div className="space-y-3 min-w-0">
      {/* Barra Superior de Herramientas Nativas: Verificador QR + Instalar */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onOpenVerifyCode("")}
          className="py-2.5 px-3 rounded-2xl bg-[#1E232B] active:bg-[#282F3A] border border-white/[0.08] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <QrCode className="w-4 h-4 text-[#FF5F00] shrink-0" />
          <span className="truncate">Verificar código QR</span>
        </button>

        {!isStandalone ? (
          <button
            type="button"
            onClick={onInstallClick}
            className="py-2.5 px-3 rounded-2xl bg-[#282F3A] active:bg-[#323B47] border border-white/[0.08] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4 text-[#FF5F00] shrink-0" />
            <span className="truncate">Instalar App</span>
          </button>
        ) : (
          <a
            href={`https://wa.me/${siteConfig.contact.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-3 rounded-2xl bg-[#282F3A] border border-white/[0.08] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 text-[#FF5F00] shrink-0" />
            <span className="truncate">Soporte Patio</span>
          </a>
        )}
      </div>

      {/* ====================================================================
          1. SI NO HA INICIADO SESIÓN: LOGIN / REGISTRO NATIVO MULTI-ROL + LEY 1581
          ==================================================================== */}
      {!isLoggedIn || !account ? (
        <div className="rounded-3xl bg-[#1E232B] border border-white/[0.08] p-4 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#14171C]">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setAuthErr("");
              }}
              className={`py-2 rounded-xl text-xs font-semibold ${
                authTab === "login" ? "bg-[#282F3A] text-white" : "text-[#9BA5B4]"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setAuthErr("");
              }}
              className={`py-2 rounded-xl text-xs font-semibold ${
                authTab === "register" ? "bg-[#282F3A] text-white" : "text-[#9BA5B4]"
              }`}
            >
              Crear Pasaporte / Cuenta
            </button>
          </div>

          {authErr && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/30 text-red-200 text-xs">
              {authErr}
            </div>
          )}

          {authTab === "login" ? (
            <form onSubmit={handlePwaLogin} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Correo electrónico"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white placeholder-[#8E99A8] focus:border-[#FF5F00] focus:outline-none"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white placeholder-[#8E99A8] focus:border-[#FF5F00] focus:outline-none"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 rounded-2xl bg-[#FF5F00] active:bg-[#FF711A] text-white text-sm font-semibold shadow-lg shadow-[#FF5F00]/25"
              >
                {authBusy ? "Validando..." : "Ingresar en la App"}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePwaRegister} className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "worker" as const, l: "Operador" },
                  { id: "company" as const, l: "Empresa" },
                  { id: "partner" as const, l: "Aliado" },
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRegRole(r.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      regRole === r.id
                        ? "bg-[#282F3A] border-[#FF5F00] text-white"
                        : "bg-[#14171C] border-white/[0.06] text-[#9BA5B4]"
                    }`}
                  >
                    {r.l}
                  </button>
                ))}
              </div>

              {regRole !== "worker" && (
                <input
                  type="text"
                  required
                  value={regCompany}
                  onChange={(e) => setRegCompany(e.target.value)}
                  placeholder="Razón social / Centro aliado *"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
              )}

              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder={
                  regRole === "worker" ? "Nombre profesional completo *" : "Nombre responsable *"
                }
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={regDoc}
                  onChange={(e) => setRegDoc(e.target.value)}
                  placeholder={regRole === "company" ? "NIT *" : "C.C. (Privado)"}
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="Celular"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Correo *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Clave (8+) *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>

              <input
                type="text"
                required
                value={regCity}
                onChange={(e) => setRegCity(e.target.value)}
                placeholder="Ciudad *"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />

              <div className="p-3 rounded-2xl bg-[#14171C] border border-white/[0.06] space-y-2 text-[11px] text-[#C8D1DC]">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cData}
                    onChange={(e) => setCData(e.target.checked)}
                    className="mt-0.5 accent-[#FF5F00] w-4 h-4 shrink-0"
                  />
                  <span>
                    <strong>(Obligatorio)</strong> Autorizo tratamiento de datos Ley 1581 de 2012.
                  </span>
                </label>
                {regRole === "worker" && (
                  <>
                    <label className="flex items-start gap-2 cursor-pointer text-[#9BA5B4]">
                      <input
                        type="checkbox"
                        checked={cDir}
                        onChange={(e) => setCDir(e.target.checked)}
                        className="mt-0.5 accent-[#FF5F00] w-4 h-4 shrink-0"
                      />
                      <span>(Opcional) Aparecer en el Directorio de Talento Técnico.</span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer text-[#9BA5B4]">
                      <input
                        type="checkbox"
                        checked={cShare}
                        onChange={(e) => setCShare(e.target.checked)}
                        className="mt-0.5 accent-[#FF5F00] w-4 h-4 shrink-0"
                      />
                      <span>(Opcional) Recibir solicitudes laborales de empresas.</span>
                    </label>
                  </>
                )}
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3.5 rounded-2xl bg-[#FF5F00] text-white text-sm font-semibold"
              >
                {authBusy ? "Creando..." : "Crear cuenta ahora"}
              </button>
            </form>
          )}
        </div>
      ) : account.role === "worker" ? (
        /* ====================================================================
           2. PASAPORTE DIGITAL MÓVIL DEL OPERADOR
           ==================================================================== */
        <>
          <div className="rounded-3xl bg-[#1E232B] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#282F3A] text-[#FF5F00] text-[11px] font-mono font-semibold">
                    {publicCode || "OP-BRT"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!publicCode) return;
                      navigator.clipboard?.writeText(
                        `${window.location.origin}/verificar?codigo=${publicCode}`
                      );
                      showToast("Enlace público copiado");
                    }}
                    className="p-1 text-[#9BA5B4] hover:text-white"
                    title="Copiar enlace"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h2 className="text-base font-bold text-white truncate mt-1">
                  {account.fullName}
                </h2>
                <p className="text-xs text-[#9BA5B4] truncate">
                  {occCat} · {account.city}
                </p>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await logout();
                  showToast("Sesión cerrada");
                }}
                className="p-2 rounded-xl bg-[#14171C] text-[#9BA5B4] hover:text-rose-400 shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* 6 Estados de Verificación Compactos */}
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { n: "01", l: "Registro", ok: verifStates.verif1Registered },
                { n: "02", l: "Identidad", ok: verifStates.verif2Identity },
                { n: "03", l: "Teoría", ok: verifStates.verif3TheoryCompleted },
                { n: "04", l: "Práctica", ok: verifStates.verif4PracticeLogged },
                { n: "05", l: "Evaluación", ok: verifStates.verif5PracticalPassed },
                { n: "06", l: "Cert. Ext.", ok: verifStates.verif6ExternalCert },
              ].map((st) => (
                <div
                  key={st.n}
                  className={`p-2 rounded-xl border flex items-center justify-between ${
                    st.ok
                      ? "bg-[#282F3A] border-[#FF5F00]/40 text-white"
                      : "bg-[#14171C] border-white/[0.05] text-[#6C7785]"
                  }`}
                >
                  <span className="truncate font-semibold">{st.l}</span>
                  {st.ok ? (
                    <CheckCircle2 className="w-3 h-3 text-[#FF5F00] shrink-0" />
                  ) : (
                    <Clock className="w-3 h-3 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Sub-pestañas móviles del Pasaporte */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#1E232B] border border-white/[0.07] text-[11px] font-semibold">
            {[
              { id: "cursos" as const, l: "Cursos" },
              { id: "empresas" as const, l: `Empresas (${incomingReqs.length})` },
              { id: "perfil" as const, l: "Perfil" },
              { id: "ley1581" as const, l: "Ley 1581" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setWorkerSub(t.id)}
                className={`py-2 px-1 rounded-xl truncate ${
                  workerSub === t.id ? "bg-[#282F3A] text-white" : "text-[#9BA5B4]"
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>

          {/* SUB 1: CURSOS, EXAMEN TEÓRICO Y CONSTANCIAS */}
          {workerSub === "cursos" && (
            <div className="space-y-2.5">
              {enrollments.length === 0 ? (
                <div className="rounded-2xl bg-[#1E232B] p-5 text-center space-y-2">
                  <BookOpen className="w-6 h-6 text-[#FF5F00] mx-auto" />
                  <p className="text-xs font-semibold text-white">
                    Aún no tienes cursos vinculados
                  </p>
                  <p className="text-[11px] text-[#9BA5B4]">
                    Ve a la pestaña Academia abajo para vincular cualquier programa a tu Pasaporte.
                  </p>
                </div>
              ) : (
                enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#FF5F00] font-semibold">{enr.courseCategoryLabel}</span>
                      <span className="font-mono text-[#C8D1DC]">
                        {enr.hoursCompleted}/{enr.totalHours}h
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white leading-snug">{enr.courseTitle}</h4>
                    <div className="flex items-center justify-between pt-1 border-t border-white/[0.06] text-[11px]">
                      <span className="text-[#9BA5B4]">
                        Teoría:{" "}
                        <strong className="text-white">
                          {enr.theoryScore !== null ? `${enr.theoryScore}/100` : "Pendiente"}
                        </strong>
                      </span>
                      {(enr.theoryScore === null || enr.theoryScore < 80) && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuizEnrollment(enr);
                            setQuizAns({});
                          }}
                          className="px-3 py-1.5 rounded-full bg-[#FF5F00] text-white font-semibold"
                        >
                          Presentar examen
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}

              {/* Constancias y Certificaciones */}
              <div className="pt-1 flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Constancias y soportes ({credentials.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowExtSheet(true)}
                  className="text-[11px] font-semibold text-[#FF5F00]"
                >
                  + Radicar cert. externo
                </button>
              </div>

              {credentials.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onOpenVerifyCode(c.verificationCode)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onOpenVerifyCode(c.verificationCode);
                  }}
                  className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[#FF5F00] font-semibold">
                      {c.verificationCode}
                    </span>
                    <span className="uppercase text-[#C8D1DC]">{c.status}</span>
                  </div>
                  <div className="text-xs font-bold text-white">{c.title}</div>
                  <div className="text-[11px] text-[#9BA5B4]">{c.issuingEntity}</div>
                </div>
              ))}
            </div>
          )}

          {/* SUB 2: SOLICITUDES DE EMPRESAS INTERESADAS */}
          {workerSub === "empresas" && (
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-[#1E232B] border border-white/[0.07] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block truncate">
                    {swDirectory ? "Visible en Directorio" : "Oculto en Directorio"}
                  </span>
                  <span className="text-[11px] text-[#9BA5B4]">
                    {swContact ? "Solicitudes activas" : "Solicitudes desactivadas"}
                  </span>
                </div>
                {!swDirectory && (
                  <button
                    type="button"
                    onClick={async () => {
                      await handleToggleSwitch("consentPublicDirectory", true);
                      await handleToggleSwitch("consentShareContact", true);
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#FF5F00] text-white text-xs font-semibold shrink-0"
                  >
                    Activar
                  </button>
                )}
              </div>

              {incomingReqs.length === 0 ? (
                <div className="rounded-2xl bg-[#1E232B] p-6 text-center text-xs text-[#9BA5B4]">
                  Aún no tienes solicitudes directas de empresas.
                </div>
              ) : (
                incomingReqs.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex justify-between">
                      <strong className="text-[#FF5F00]">{r.companyName}</strong>
                      <span className="text-[10px] uppercase text-[#9BA5B4]">{r.status}</span>
                    </div>
                    <div className="font-bold text-white">
                      {r.projectOrRole} · {r.city}
                    </div>
                    <p className="text-[#C8D1DC]">{r.message}</p>
                    {r.status === "pendiente" ? (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleRespondReq(r.id, "autorizada_por_operador")}
                          className="py-2 rounded-xl bg-[#FF5F00] text-white font-semibold"
                        >
                          Autorizar contacto
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondReq(r.id, "rechazada")}
                          className="py-2 rounded-xl bg-[#282F3A] text-[#9BA5B4] font-semibold"
                        >
                          Declinar
                        </button>
                      </div>
                    ) : (
                      r.companyEmail && (
                        <div className="text-emerald-300 font-mono text-[11px]">
                          Correo empresa: {r.companyEmail}
                        </div>
                      )
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* SUB 3: PERFIL Y EQUIPOS OPERADOS */}
          {workerSub === "perfil" && (
            <form
              onSubmit={handleSaveWorkerProfile}
              className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-4 space-y-2.5"
            >
              <input
                type="text"
                value={occCat}
                onChange={(e) => setOccCat(e.target.value)}
                placeholder="Categoría ocupacional"
                className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={yearsExp}
                  onChange={(e) => setYearsExp(e.target.value)}
                  placeholder="Años exp."
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
                <select
                  value={avail}
                  onChange={(e) => setAvail(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[14px] text-white focus:border-[#FF5F00] focus:outline-none"
                >
                  <option value="disponible">Disponible</option>
                  <option value="empleado_abierto">En obra (abierto)</option>
                  <option value="no_disponible">No disponible</option>
                </select>
              </div>
              <input
                type="text"
                value={equipText}
                onChange={(e) => setEquipText(e.target.value)}
                placeholder="Equipos (ej: Excavadora 20T, Minicargador)"
                className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />
              <input
                type="text"
                value={specText}
                onChange={(e) => setSpecText(e.target.value)}
                placeholder="Especialidades separadas por coma"
                className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FF5F00] text-white text-xs font-semibold"
              >
                Guardar perfil técnico
              </button>
            </form>
          )}

          {/* SUB 4: CENTRO MÓVIL LEY 1581 Y AUDITORÍA */}
          {workerSub === "ley1581" && (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-2.5">
                {[
                  {
                    f: "consentPublicPassport" as const,
                    l: "Validación pública de códigos QR",
                    v: swPassport,
                  },
                  {
                    f: "consentPublicDirectory" as const,
                    l: "Aparecer en Directorio de Talento",
                    v: swDirectory,
                  },
                  {
                    f: "consentPublicPhoto" as const,
                    l: "Mostrar fotografía opcional",
                    v: swPhoto,
                  },
                  {
                    f: "consentShareContact" as const,
                    l: "Recibir solicitudes de contacto",
                    v: swContact,
                  },
                ].map((item) => (
                  <div
                    key={item.f}
                    className="flex items-center justify-between gap-2 py-1.5 text-xs"
                  >
                    <span className="text-white">{item.l}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.v}
                      onClick={() => handleToggleSwitch(item.f, !item.v)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                        item.v ? "bg-[#FF5F00]" : "bg-[#282F3A]"
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                          item.v ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-2">
                <span className="text-xs font-bold text-white block">
                  Últimos eventos en auditoría
                </span>
                {auditLogs.slice(0, 6).map((l) => (
                  <div
                    key={l.id}
                    className="p-2 rounded-xl bg-[#14171C] flex items-center justify-between text-[10px]"
                  >
                    <span className="font-mono text-white truncate max-w-[190px]">
                      {l.actionType}
                    </span>
                    <span className="text-[#8E99A8] shrink-0">
                      {new Date(l.createdAt).toLocaleDateString("es-CO")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        /* ====================================================================
           3. PANEL MÓVIL EMPRESA / ALIADO E INSTRUCTOR EN APP
           ==================================================================== */
        <>
          <div className="rounded-3xl bg-[#1E232B] border border-white/[0.08] p-4 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-[#FF5F00] block">
                {account.role === "company" ? "Cuenta Empresarial" : "Aliado Evaluador"}
              </span>
              <h2 className="text-base font-bold text-white truncate">
                {account.companyName || account.fullName}
              </h2>
              <p className="text-xs text-[#9BA5B4] truncate">{account.email}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                showToast("Sesión cerrada");
              }}
              className="p-2 rounded-xl bg-[#14171C] text-[#9BA5B4] hover:text-rose-400 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#1E232B] border border-white/[0.07] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setCorpSub("flota")}
              className={`py-2 rounded-xl ${
                corpSub === "flota" ? "bg-[#282F3A] text-white" : "text-[#9BA5B4]"
              }`}
            >
              Flota QR ({fleet.length})
            </button>
            <button
              type="button"
              onClick={() => setCorpSub("talento")}
              className={`py-2 rounded-xl ${
                corpSub === "talento" ? "bg-[#282F3A] text-white" : "text-[#9BA5B4]"
              }`}
            >
              Personal
            </button>
            {["partner", "instructor", "admin"].includes(account.role) && (
              <button
                type="button"
                onClick={() => setCorpSub("pista")}
                className={`py-2 rounded-xl ${
                  corpSub === "pista" ? "bg-[#282F3A] text-white" : "text-[#9BA5B4]"
                }`}
              >
                Eval. Pista
              </button>
            )}
          </div>

          {corpSub === "flota" && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowEqSheet(true)}
                className="w-full py-3 rounded-2xl bg-[#FF5F00] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar máquina con código QR</span>
              </button>

              {fleet.length === 0 ? (
                <div className="rounded-2xl bg-[#1E232B] p-6 text-center text-xs text-[#9BA5B4]">
                  Aún no has registrado equipos propios con QR.
                </div>
              ) : (
                fleet.map((eq) => (
                  <div
                    key={eq.id}
                    className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-1 text-xs"
                  >
                    <div className="flex justify-between">
                      <span className="font-mono text-[#FF5F00] font-semibold">{eq.qrCode}</span>
                      <span className="text-emerald-400">{eq.horometerHours}h</span>
                    </div>
                    <div className="font-bold text-white">
                      {eq.equipmentName} · {eq.manufacturer} {eq.model}
                    </div>
                    <div className="text-[#9BA5B4]">Frente: {eq.projectName}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {corpSub === "talento" && (
            <div className="space-y-2.5 text-xs">
              <span className="font-bold text-white block">
                Solicitudes enviadas ({sentReqs.length})
              </span>
              {sentReqs.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-1"
                >
                  <div className="flex justify-between">
                    <strong className="text-white">{r.operatorName}</strong>
                    <span className="font-mono text-[#FF5F00]">{r.publicCode}</span>
                  </div>
                  <div className="text-[#9BA5B4]">
                    {r.projectOrRole} · {r.status.replace(/_/g, " ")}
                  </div>
                  {(r.authorizedPhone || r.authorizedEmail) && (
                    <div className="pt-1 text-emerald-300 font-mono">
                      {r.authorizedPhone || r.authorizedEmail}
                    </div>
                  )}
                </div>
              ))}

              <span className="font-bold text-white block pt-2">
                Postulantes en mis vacantes ({myOpps.length})
              </span>
              {myOpps.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-3.5 space-y-1.5"
                >
                  <div className="font-bold text-white">{o.title}</div>
                  {o.applicants.map(
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    (a: any) => (
                      <div
                        key={a.applicationId}
                        className="p-2 rounded-xl bg-[#14171C] flex justify-between"
                      >
                        <span className="text-white">{a.operatorName}</span>
                        <span className="text-emerald-300 font-mono">
                          {a.phone || a.email || a.publicCode}
                        </span>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}

          {corpSub === "pista" && (
            <form
              onSubmit={handleIssuePracticalPwa}
              className="rounded-2xl bg-[#1E232B] border border-white/[0.07] p-4 space-y-2.5"
            >
              <span className="text-xs font-bold text-[#FF5F00] block">
                Emitir Acta de Evaluación Práctica en Pista
              </span>
              <input
                type="text"
                required
                value={pOpId}
                onChange={(e) => setPOpId(e.target.value)}
                placeholder="Código OP-BRT-... o correo *"
                className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white font-mono focus:border-[#FF5F00] focus:outline-none"
              />
              <select
                value={pCourse}
                onChange={(e) => setPCourse(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[14px] text-white focus:border-[#FF5F00] focus:outline-none"
              >
                {coursesData.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={pScore}
                  onChange={(e) => setPScore(e.target.value)}
                  placeholder="Puntaje (0-100)"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={pEquip}
                  onChange={(e) => setPEquip(e.target.value)}
                  placeholder="Máquina usada *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={pBusy}
                className="w-full py-3 rounded-xl bg-[#FF5F00] text-white text-xs font-semibold"
              >
                {pBusy ? "Firmando acta..." : "Emitir acta firmada"}
              </button>
            </form>
          )}
        </>
      )}

      {/* Accesos Rápidos de Patio y Web */}
      <div className="rounded-3xl bg-[#1E232B] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden text-xs">
        <a
          href={`tel:${siteConfig.contact.phoneFormatted}`}
          className="p-3.5 flex items-center justify-between active:bg-[#262C36]"
        >
          <span className="flex items-center gap-2.5 text-white font-medium">
            <Phone className="w-4 h-4 text-[#FF5F00] shrink-0" />
            <span>Llamar a patio ({siteConfig.contact.phone})</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#8E99A8]" />
        </a>
        <Link
          href="/"
          className="p-3.5 flex items-center justify-between active:bg-[#262C36] text-[#B8C2CE]"
        >
          <span>Abrir escaparate web completo</span>
          <ExternalLink className="w-4 h-4 text-[#8E99A8]" />
        </Link>
      </div>

      {/* SHEET: EVALUACIÓN TEÓRICA EN APP */}
      {quizEnrollment && (
        <div
          onClick={() => setQuizEnrollment(null)}
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[90dvh] rounded-t-[28px] bg-[#1C2027] border-t border-white/[0.1] p-5 space-y-4 overflow-y-auto"
            style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#FF5F00]">
                Evaluación Teórica (Mín. 80/100)
              </span>
              <button
                type="button"
                onClick={() => setQuizEnrollment(null)}
                className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-[#B8C2CE]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-sm font-bold text-white">{quizEnrollment.courseTitle}</h3>
            <form onSubmit={handleQuizSubmit} className="space-y-3">
              {PWA_THEORY_QUESTIONS.map((qItem, qIdx) => (
                <div key={qIdx} className="p-3 rounded-2xl bg-[#14171C] space-y-2 text-xs">
                  <p className="font-semibold text-white">
                    {qIdx + 1}. {qItem.q}
                  </p>
                  {qItem.options.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className="flex items-start gap-2 text-[#C8D1DC] cursor-pointer py-1"
                    >
                      <input
                        type="radio"
                        name={`pwa-q-${qIdx}`}
                        checked={quizAns[qIdx] === optIdx}
                        onChange={() => setQuizAns((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className="mt-0.5 accent-[#FF5F00]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ))}
              <button
                type="submit"
                disabled={quizBusy}
                className="w-full py-3.5 rounded-2xl bg-[#FF5F00] text-white text-sm font-semibold"
              >
                {quizBusy ? "Firmando constancia..." : "Enviar y calificar"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SHEET: RADICAR CERTIFICADO EXTERNO */}
      {showExtSheet && (
        <div
          onClick={() => setShowExtSheet(false)}
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-[28px] bg-[#1C2027] border-t border-white/[0.1] p-5 space-y-3"
            style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Radicar certificación externa</h3>
              <button
                type="button"
                onClick={() => setShowExtSheet(false)}
                className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-[#B8C2CE]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddExternalCert} className="space-y-2.5">
              <input
                type="text"
                required
                value={extTitle}
                onChange={(e) => setExtTitle(e.target.value)}
                placeholder="Nombre de la norma o certificado *"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white"
              />
              <input
                type="text"
                required
                value={extIssuer}
                onChange={(e) => setExtIssuer(e.target.value)}
                placeholder="Organismo acreditado (SENA / ONAC) *"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white"
              />
              <input
                type="text"
                required
                value={extRef}
                onChange={(e) => setExtRef(e.target.value)}
                placeholder="Código / Radicado oficial *"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white font-mono"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FF5F00] text-white text-xs font-semibold"
              >
                Radicar para revisión documental
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SHEET: REGISTRAR EQUIPO EMPRESARIAL CON QR */}
      {showEqSheet && (
        <div
          onClick={() => setShowEqSheet(false)}
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-[28px] bg-[#1C2027] border-t border-white/[0.1] p-5 space-y-3"
            style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Registrar equipo con QR</h3>
              <button
                type="button"
                onClick={() => setShowEqSheet(false)}
                className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-[#B8C2CE]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddEquipment} className="space-y-2.5">
              <input
                type="text"
                required
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="Equipo (ej: Excavadora 20T) *"
                className="w-full h-11 px-3.5 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={eqBrand}
                  onChange={(e) => setEqBrand(e.target.value)}
                  placeholder="Marca *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white"
                />
                <input
                  type="text"
                  required
                  value={eqModel}
                  onChange={(e) => setEqModel(e.target.value)}
                  placeholder="Modelo *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={eqSerial}
                  onChange={(e) => setEqSerial(e.target.value)}
                  placeholder="Serial / Código *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white font-mono"
                />
                <input
                  type="text"
                  required
                  value={eqProject}
                  onChange={(e) => setEqProject(e.target.value)}
                  placeholder="Frente obra *"
                  className="w-full h-11 px-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FF5F00] text-white text-xs font-semibold"
              >
                Guardar y generar QR
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
