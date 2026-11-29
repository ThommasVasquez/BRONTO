"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { DynastesBeetleSymbol } from "@/components/common/BrandLogo";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  FileCheck2,
  HardHat,
  Lock,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
  User,
} from "lucide-react";

type RegisterRoleChoice = "worker" | "company" | "partner";

export default function LoginPage() {
  const router = useRouter();
  const { isLoggedIn, account, operatorProfile, login, register, logout } = useClientAuth();

  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Registro Multi-Rol Real
  const [regRole, setRegRole] = useState<RegisterRoleChoice>("worker");
  const [regFullName, setRegFullName] = useState("");
  const [regCompanyName, setRegCompanyName] = useState("");
  const [regDocType, setRegDocType] = useState("CC");
  const [regDocNumber, setRegDocNumber] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regCity, setRegCity] = useState("Bogotá D.C.");
  const [regDepartment, setRegDepartment] = useState("Cundinamarca");
  const [regCategory, setRegCategory] = useState("Operador de Maquinaria Pesada");

  // Consentimientos Ley 1581 de 2012
  const [consentDataTreatment, setConsentDataTreatment] = useState(false);
  const [consentPublicPassport, setConsentPublicPassport] = useState(true);
  const [consentPublicDirectory, setConsentPublicDirectory] = useState(false);
  const [consentShareContact, setConsentShareContact] = useState(false);

  const destinationForRole = (role?: string) => {
    if (role === "worker") return "/pasaporte";
    return "/portal-clientes";
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (res.success) {
        router.push(destinationForRole(res.role));
      } else {
        setErrorMessage(res.error || "Credenciales inválidas.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    if (!consentDataTreatment) {
      setErrorMessage(
        "Debes autorizar el tratamiento de datos personales conforme a la Ley 1581 de 2012 para continuar."
      );
      return;
    }
    setIsLoading(true);
    try {
      const res = await register({
        email: regEmail.trim(),
        password: regPassword,
        fullName: regFullName.trim(),
        role: regRole,
        companyName: regRole !== "worker" ? regCompanyName.trim() : undefined,
        nitOrDocType: regRole === "company" ? "NIT" : regDocType,
        documentNumber: regDocNumber.trim() || undefined,
        phone: regPhone.trim() || undefined,
        city: regCity,
        department: regDepartment,
        occupationalCategory: regRole === "worker" ? regCategory : undefined,
        consentDataTreatment,
        consentPublicPassport,
        consentPublicDirectory,
        consentShareContact,
      });
      if (res.success) {
        router.push(destinationForRole(res.role));
      } else {
        setErrorMessage(res.error || "No se pudo completar el registro.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoggedIn && account) {
    const primaryHref = account.role === "worker" ? "/pasaporte" : "/portal-clientes";
    const primaryLabel =
      account.role === "worker" ? "Abrir mi Pasaporte Digital" : "Ir al panel corporativo";

    return (
      <div className="py-10 pb-24 bg-[#131518] min-h-screen">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Acceso al Ecosistema" }, { label: "Sesión activa" }]} />

          <div className="my-12 max-w-xl mx-auto bg-[#1E232A] rounded-3xl border border-white/[0.08] p-8 sm:p-10 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 bg-[#FF5F00]/15 border border-[#FF5F00]/40 rounded-2xl flex items-center justify-center mx-auto text-[#FF5F00]">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-semibold">
                {account.role === "worker"
                  ? "Perfil Técnico Operador"
                  : account.role === "partner" || account.role === "instructor"
                    ? "Aliado / Evaluador Autorizado"
                    : "Cuenta Empresarial"}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white pt-1">
                {account.companyName || account.fullName}
              </h1>
              <p className="text-sm text-[#A7B1BE]">
                {account.email} &bull; {account.city}, {account.department}
              </p>
              {operatorProfile?.publicCode && (
                <p className="text-xs font-mono text-[#D0D7E2] pt-1">
                  Código Pasaporte: <span className="text-[#FF5F00]">{operatorProfile.publicCode}</span>
                </p>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={primaryHref}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 shadow-lg shadow-[#FF5F00]/20"
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/verificar"
                className="w-full sm:w-auto px-5 py-3.5 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white font-medium text-sm transition-colors"
              >
                Verificar credenciales
              </Link>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              className="text-xs text-[#8E99A6] hover:text-white underline underline-offset-4"
            >
              Cerrar sesión actual
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 pb-24 bg-[#131518] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Acceso al Ecosistema BRONTO®" }]} />

        <div className="py-6 sm:py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.07]">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E232A] border border-white/[0.08] text-xs font-semibold text-[#FF5F00]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Ecosistema Técnico, Formativo y Corporativo
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Acceso unificado BRONTO®
            </h1>
            <p className="text-sm sm:text-base text-[#A7B1BE] leading-relaxed">
              Gestiona tu Pasaporte Digital de Operador, administra equipos y formación de tu
              empresa, o registra evaluaciones prácticas como centro aliado autorizado.
            </p>
          </div>

          <Link
            href="/verificar"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E232A] hover:bg-[#282F39] border border-white/[0.08] text-xs sm:text-sm font-semibold text-white transition-colors self-start lg:self-auto"
          >
            <QrCode className="w-4 h-4 text-[#FF5F00]" />
            <span>Consulta pública de credenciales</span>
          </Link>
        </div>

        <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Columna Informativa del Ecosistema */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-7 sm:p-8 space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#282F39] border border-white/[0.08] flex items-center justify-center shrink-0">
                  <DynastesBeetleSymbol className="w-8 h-8" size={36} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Trazabilidad real en campo</h2>
                  <p className="text-xs text-[#A7B1BE]">
                    Arquitectura verificable bajo normativa colombiana
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-2 border-t border-white/[0.07]">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#282F39] flex items-center justify-center text-[#FF5F00] shrink-0 mt-0.5">
                    <HardHat className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Pasaporte Digital del Operador
                    </h3>
                    <p className="text-xs text-[#A7B1BE] leading-relaxed mt-0.5">
                      Historial formativo, horas cursadas, evaluaciones prácticas en pista y 6
                      estados diferenciados de verificación sin certificaciones automáticas.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#282F39] flex items-center justify-center text-[#FF5F00] shrink-0 mt-0.5">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Panel Empresarial y Registro QR de Flota
                    </h3>
                    <p className="text-xs text-[#A7B1BE] leading-relaxed mt-0.5">
                      Control de equipos por frente de obra con código QR único, seguimiento de
                      horómetros y verificación documental de operadores.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#282F39] flex items-center justify-center text-[#FF5F00] shrink-0 mt-0.5">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Aliados e Instructores Evaluadores
                    </h3>
                    <p className="text-xs text-[#A7B1BE] leading-relaxed mt-0.5">
                      Registro trazable de prácticas presenciales y expedición firmada
                      criptográficamente diferenciando constancias propias de certificaciones ONAC.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#15181D] border border-white/[0.06] flex items-start gap-3">
                <FileCheck2 className="w-4 h-4 text-[#FF5F00] shrink-0 mt-0.5" />
                <p className="text-xs text-[#A7B1BE] leading-relaxed">
                  <strong className="text-white">Protección Ley 1581 de 2012:</strong> Tu número de
                  documento privado, teléfono y correo nunca se exponen en consultas públicas sin
                  tu autorización expresa y auditable.
                </p>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Login / Registro */}
          <div className="lg:col-span-7 bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 sm:p-9 shadow-xl">
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#14171C] border border-white/[0.06] mb-7">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("login");
                  setErrorMessage("");
                }}
                className={`py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === "login"
                    ? "bg-[#282F39] text-white shadow-sm"
                    : "text-[#A7B1BE] hover:text-white"
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("register");
                  setErrorMessage("");
                }}
                className={`py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === "register"
                    ? "bg-[#282F39] text-white shadow-sm"
                    : "text-[#A7B1BE] hover:text-white"
                }`}
              >
                Crear cuenta nueva
              </button>
            </div>

            {errorMessage && (
              <div className="mb-6 p-4 rounded-2xl bg-red-950/50 border border-red-500/30 text-red-200 text-xs sm:text-sm">
                {errorMessage}
              </div>
            )}

            {activeTab === "login" ? (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-2">
                    Correo electrónico registrado
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8E99A6] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="operador@correo.com o ingenieria@empresa.com"
                      className="w-full pl-11 pr-4 py-3 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white placeholder:text-[#6C7785] focus:border-[#FF5F00] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-2">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8E99A6] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ingresa tu contraseña"
                      className="w-full pl-11 pr-4 py-3 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white placeholder:text-[#6C7785] focus:border-[#FF5F00] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-6 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-[#FF5F00]/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>{isLoading ? "Verificando sesión..." : "Ingresar a mi cuenta"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-center text-xs text-[#8E99A6] pt-2">
                  ¿Aún no tienes Pasaporte Digital o cuenta empresarial?{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("register")}
                    className="text-[#FF5F00] font-semibold hover:underline"
                  >
                    Regístrate aquí
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                {/* Selector de Perfil */}
                <div>
                  <label className="block text-xs font-semibold text-[#D0D7E2] mb-2">
                    Selecciona el tipo de cuenta
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      {
                        id: "worker" as const,
                        title: "Operador / Técnico",
                        desc: "Pasaporte digital y cursos",
                        icon: HardHat,
                      },
                      {
                        id: "company" as const,
                        title: "Empresa / Obra",
                        desc: "Flota QR y personal",
                        icon: Building2,
                      },
                      {
                        id: "partner" as const,
                        title: "Centro Aliado",
                        desc: "Evaluación e instructores",
                        icon: Award,
                      },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const selected = regRole === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRegRole(opt.id)}
                          className={`p-3.5 rounded-2xl border text-left transition-all ${
                            selected
                              ? "bg-[#282F39] border-[#FF5F00] text-white shadow-md"
                              : "bg-[#14171C] border-white/[0.07] text-[#A7B1BE] hover:border-white/20"
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 mb-1.5 ${
                              selected ? "text-[#FF5F00]" : "text-[#8E99A6]"
                            }`}
                          />
                          <div className="text-xs font-bold text-white">{opt.title}</div>
                          <div className="text-[11px] text-[#8E99A6] mt-0.5">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {regRole !== "worker" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                        {regRole === "company"
                          ? "Razón social de la empresa *"
                          : "Nombre del centro aliado o escuela *"}
                      </label>
                      <input
                        type="text"
                        required
                        value={regCompanyName}
                        onChange={(e) => setRegCompanyName(e.target.value)}
                        placeholder="Ej: Ingeniería Sabana S.A.S."
                        className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                        NIT corporativo *
                      </label>
                      <input
                        type="text"
                        required
                        value={regDocNumber}
                        onChange={(e) => setRegDocNumber(e.target.value)}
                        placeholder="900.000.000-1"
                        className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none font-mono"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      {regRole === "worker"
                        ? "Nombre profesional completo *"
                        : "Nombre del responsable / instructor *"}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#8E99A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Nombre y apellidos"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                      />
                    </div>
                  </div>

                  {regRole === "worker" ? (
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                          Tipo
                        </label>
                        <select
                          value={regDocType}
                          onChange={(e) => setRegDocType(e.target.value)}
                          className="w-full px-2.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                        >
                          <option value="CC">C.C.</option>
                          <option value="CE">C.E.</option>
                          <option value="PPT">PPT</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                          Documento (Privado)
                        </label>
                        <input
                          type="text"
                          value={regDocNumber}
                          onChange={(e) => setRegDocNumber(e.target.value)}
                          placeholder="Protegido Ley 1581"
                          className="w-full px-3.5 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none font-mono"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                        Teléfono móvil / WhatsApp
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#8E99A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+57 300 000 0000"
                          className="w-full pl-10 pr-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {regRole === "worker" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                        Categoría ocupacional principal
                      </label>
                      <select
                        value={regCategory}
                        onChange={(e) => setRegCategory(e.target.value)}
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
                        Teléfono móvil (Privado)
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#8E99A6] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+57 300 000 0000"
                          className="w-full pl-10 pr-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Correo electrónico *
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="correo@dominio.com"
                      className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Contraseña segura (mín. 8 caracteres) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Ciudad / Municipio *
                    </label>
                    <input
                      type="text"
                      required
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#D0D7E2] mb-1.5">
                      Departamento *
                    </label>
                    <input
                      type="text"
                      required
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      className="w-full px-4 py-2.5 bg-[#14171C] rounded-2xl border border-white/[0.08] text-sm text-white focus:border-[#FF5F00] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Bloque de Consentimientos Granulares Ley 1581 de 2012 */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#14171C] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Autorizaciones de Privacidad (Ley 1581 de 2012)
                    </span>
                    <span className="text-[11px] font-mono text-[#FF5F00]">Habeas Data</span>
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentDataTreatment}
                      onChange={(e) => setConsentDataTreatment(e.target.checked)}
                      className="mt-1 accent-[#FF5F00] w-4 h-4 rounded shrink-0"
                    />
                    <span className="text-xs text-[#D0D7E2] leading-relaxed">
                      <strong className="text-white">(Obligatorio)</strong> Autorizo de manera
                      previa, expresa e informada el tratamiento de mis datos personales por BRONTO®
                      conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentPublicPassport}
                      onChange={(e) => setConsentPublicPassport(e.target.checked)}
                      className="mt-1 accent-[#FF5F00] w-4 h-4 rounded shrink-0"
                    />
                    <span className="text-xs text-[#A7B1BE] leading-relaxed">
                      Permitir validar la autenticidad de mis constancias mediante código único de
                      verificación (sin mostrar documento de identidad, teléfono ni correo).
                    </span>
                  </label>

                  {regRole === "worker" && (
                    <>
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={consentPublicDirectory}
                          onChange={(e) => setConsentPublicDirectory(e.target.checked)}
                          className="mt-1 accent-[#FF5F00] w-4 h-4 rounded shrink-0"
                        />
                        <span className="text-xs text-[#A7B1BE] leading-relaxed">
                          (Opcional) Autorizo aparecer en el Directorio de Talento Técnico
                          Verificado para empresas registradas. Puedo revocarlo en cualquier
                          momento.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={consentShareContact}
                          onChange={(e) => setConsentShareContact(e.target.checked)}
                          className="mt-1 accent-[#FF5F00] w-4 h-4 rounded shrink-0"
                        />
                        <span className="text-xs text-[#A7B1BE] leading-relaxed">
                          (Opcional) Autorizo compartir mis datos de contacto ante solicitudes
                          laborales de empresas verificadas.
                        </span>
                      </label>
                    </>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-6 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-[#FF5F00]/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>
                    {isLoading
                      ? "Creando cuenta verificable..."
                      : regRole === "worker"
                        ? "Crear mi Pasaporte Digital"
                        : "Registrar cuenta institucional"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
