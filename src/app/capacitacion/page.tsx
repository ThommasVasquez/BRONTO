"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { siteConfig } from "@/data/siteConfig";
import { coursesData } from "@/data/coursesData";
import { useClientAuth } from "@/components/auth/ClientAuthProvider";
import { DynastesBeetleSymbol } from "@/components/common/BrandLogo";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Flame,
  GraduationCap,
  HardHat,
  PhoneCall,
  QrCode,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";

export default function CapacitacionPage() {
  const router = useRouter();
  const { isLoggedIn, account, authFetch } = useClientAuth();

  const [selectedCategory, setSelectedCategory] = useState<
    "todas" | "operacion" | "tecnica" | "seguridad" | "mantenimiento"
  >("todas");
  const [certQuery, setCertQuery] = useState("");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const filteredCourses =
    selectedCategory === "todas"
      ? coursesData
      : coursesData.filter((c) => c.category === selectedCategory);

  const handleEnrollFromCatalog = async (courseId: string) => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    if (account?.role !== "worker") {
      router.push(`/cotizar?servicio=capacitacion-y-certificacion-de-operadores&curso=${courseId}`);
      return;
    }
    setEnrollingId(courseId);
    try {
      await authFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({ courseId }),
      });
      router.push("/pasaporte");
    } finally {
      setEnrollingId(null);
    }
  };

  const handleVerifyRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certQuery.trim()) return;
    router.push(`/verificar?codigo=${encodeURIComponent(certQuery.trim().toUpperCase())}`);
  };

  return (
    <div className="py-8 sm:py-10 pb-24 bg-[#131518] min-h-screen text-white">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Servicios", href: "/servicios" },
            { label: "Academia y Escuela Técnica BRONTO®" },
          ]}
        />

        {/* Hero de Academia Técnica */}
        <section className="py-10 border-b border-white/[0.07] grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E232A] border border-white/[0.08] text-xs font-semibold text-[#FF5F00]">
              <GraduationCap className="w-4 h-4" />
              Ecosistema de Formación Técnica, Seguridad HSE y Pasaporte Digital
            </span>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
              Escuela técnica de maquinaria y operación industrial
            </h1>

            <p className="text-base sm:text-lg text-[#A7B1BE] leading-relaxed max-w-3xl">
              Entrenamiento teórico-práctico riguroso para operadores, cuadrillas técnicas y
              empresas constructoras en Bogotá y la Sabana. Cada proceso queda registrado con
              trazabilidad auditable en el Pasaporte Digital del Operador.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/pasaporte"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-sm shadow-lg shadow-[#FF5F00]/20 transition-all"
              >
                <HardHat className="w-4 h-4" />
                <span>Abrir mi Pasaporte Digital</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/verificar"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1E232A] hover:bg-[#282F39] border border-white/[0.08] text-white font-semibold text-sm transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#FF5F00]" />
                <span>Verificar credencial o código</span>
              </Link>

              <a
                href={`https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(
                  "Hola BRONTO, solicito información sobre capacitación técnica In-Company o en Patio Central."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-[#1E232A] hover:bg-[#282F39] border border-white/[0.08] text-[#D0D7E2] hover:text-white text-sm font-medium transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-[#FF5F00]" />
                <span>Asesoría corporativa</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FF5F00]">
              <AlertTriangle className="w-4 h-4" />
              <span>Transparencia normativa</span>
            </div>
            <p className="text-xs text-[#A7B1BE] leading-relaxed">
              Diferenciamos claramente nuestras <strong className="text-white">constancias de capacitación técnica</strong>{" "}
              y <strong className="text-white">actas de evaluación práctica en pista</strong> de las
              certificaciones oficiales de competencias laborales expedidas por organismos
              habilitados.
            </p>
          </div>
        </section>

        {/* 4 Pilares */}
        <section className="py-12 border-b border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Flame,
              title: "Productividad y ahorro diésel",
              desc: "Control de revoluciones, ciclos hidráulicos y posicionamiento que reducen el consumo entre 12% y 18%.",
            },
            {
              icon: Wrench,
              title: "Inspección de 40 puntos",
              desc: "Rutinas preoperacionales para detectar fugas, holguras y desgastes antes de parar el frente.",
            },
            {
              icon: ShieldCheck,
              title: "Seguridad HSE en obra",
              desc: "Prevención de volcamientos, control de puntos ciegos, LOTO y protocolos Res. 4272.",
            },
            {
              icon: Award,
              title: "Pasaporte con firma HMAC",
              desc: "Trazabilidad verificable en línea respetando la protección de datos de la Ley 1581 de 2012.",
            },
          ].map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-[#282F39] flex items-center justify-center text-[#FF5F00]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">{p.title}</h3>
                <p className="text-xs text-[#A7B1BE] leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Catálogo Oficial de los 8 Programas Reales */}
        <section className="py-14 border-b border-white/[0.07]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
            <div>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Programas de formación técnica ({coursesData.length})
              </h2>
              <p className="text-sm text-[#A7B1BE] mt-1">
                Inscríbete directamente en tu Pasaporte Digital o cotiza grupos cerrados para tu
                obra.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: "todas" as const, label: `Todos (${coursesData.length})` },
                { id: "operacion" as const, label: "Operación" },
                { id: "seguridad" as const, label: "Seguridad HSE" },
                { id: "mantenimiento" as const, label: "Mantenimiento" },
                { id: "tecnica" as const, label: "Concretos" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedCategory === cat.id
                      ? "bg-[#FF5F00] text-white shadow-md shadow-[#FF5F00]/20"
                      : "bg-[#1E232A] border border-white/[0.07] text-[#A7B1BE] hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="bg-[#1E232A] rounded-3xl border border-white/[0.07] hover:border-white/[0.16] flex flex-col justify-between p-6 sm:p-7 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#282F39] text-[#FF5F00] text-xs font-semibold">
                      {course.categoryLabel}
                    </span>
                    <span className="text-xs text-[#A7B1BE] inline-flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5 text-[#FF5F00]" />
                      {course.hours}h
                    </span>
                  </div>

                  <h3 className="text-xl font-bold tracking-tight text-white leading-snug">
                    {course.title}
                  </h3>

                  <p className="text-xs text-[#A7B1BE] leading-relaxed">{course.summary}</p>

                  <div className="pt-1 space-y-1.5">
                    <span className="text-xs font-semibold text-[#D0D7E2] block">
                      Competencias clave:
                    </span>
                    <ul className="space-y-1.5 text-xs text-[#A7B1BE]">
                      {course.syllabus.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5F00] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/[0.07] space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#A7B1BE]">
                    <span>Modalidad: {course.modality}</span>
                    <strong className="text-white font-mono">
                      ${course.priceCOP.toLocaleString("es-CO")}
                    </strong>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnrollFromCatalog(course.id)}
                      className="py-2.5 px-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-xs text-center transition-colors"
                    >
                      {enrollingId === course.id ? "Vinculando..." : "Iniciar en Pasaporte"}
                    </button>
                    <Link
                      href={`/cotizar?servicio=capacitacion-y-certificacion-de-operadores&curso=${course.id}`}
                      className="py-2.5 px-3 rounded-full bg-[#282F39] hover:bg-[#323B47] text-white font-semibold text-xs text-center transition-colors"
                    >
                      Cotizar empresa
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Modalidades */}
        <section className="py-14 border-b border-white/[0.07] grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Building2,
              title: "In-Company en frente de obra",
              desc: "Desplazamos instructores autorizados a su proyecto en Bogotá o Sabana adaptando horarios para no detener producción.",
            },
            {
              icon: HardHat,
              title: "Patio Central Calle 80",
              desc: "Prácticas presenciales controladas con maquinaria real, bancos de inspección y registro directo de evaluación práctica.",
            },
            {
              icon: FileCheck2,
              title: "Evaluación práctica y trazabilidad",
              desc: "Registro auditable de horas, puntajes e instructor evaluador con código único verificable por interventoría.",
            },
          ].map((m, i) => {
            const Icon = m.icon;
            return (
              <div
                key={i}
                className="bg-[#1E232A] rounded-3xl border border-white/[0.07] p-7 space-y-3"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#282F39] flex items-center justify-center text-[#FF5F00]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white">{m.title}</h3>
                <p className="text-xs sm:text-sm text-[#A7B1BE] leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Verificador Real Conectado a /verificar */}
        <section className="py-14">
          <div className="bg-[#1E232A] rounded-3xl border border-white/[0.08] p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#282F39] flex items-center justify-center text-[#FF5F00] mx-auto">
              <DynastesBeetleSymbol className="w-7 h-7" size={32} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Consulta oficial de credenciales y pasaportes
            </h2>
            <p className="text-sm text-[#A7B1BE] max-w-xl mx-auto">
              Ingresa el código único impreso en la constancia, acta práctica o pasaporte digital
              para verificar su firma criptográfica en tiempo real.
            </p>
            <form
              onSubmit={handleVerifyRedirect}
              className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E99A6] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={certQuery}
                  onChange={(e) => setCertQuery(e.target.value)}
                  placeholder="Código BRT-VER-... u OP-BRT-..."
                  className="w-full pl-11 pr-4 py-3 bg-[#14171C] rounded-full border border-white/[0.1] text-sm text-white font-mono uppercase placeholder:normal-case placeholder:font-sans placeholder:text-[#6C7785] focus:border-[#FF5F00] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-full bg-[#FF5F00] hover:bg-[#FF711A] text-white font-semibold text-sm shrink-0"
              >
                Consultar registro
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
