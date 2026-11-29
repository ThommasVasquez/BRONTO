"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

interface PwaVerifySheetProps {
  initialCode?: string;
  onClose: () => void;
}

export const PwaVerifySheet: React.FC<PwaVerifySheetProps> = ({ initialCode = "", onClose }) => {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);

  const runLookup = useCallback(async (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/verify?code=${encodeURIComponent(clean)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Código inválido.");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setErrorMsg("Error de red al verificar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      runLookup(initialCode);
    }
  }, [initialCode, runLookup]);

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[90dvh] rounded-t-[28px] bg-[#1C2027] border-t border-white/[0.1] p-5 space-y-4 overflow-y-auto"
        style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom, 22px))" }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#FF5F00] inline-flex items-center gap-1.5">
            <QrCode className="w-4 h-4" />
            <span>Verificador Criptográfico BRONTO®</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/[0.07] flex items-center justify-center text-[#B8C2CE]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLookup(code);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#8E99A8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="BRT-VER-... u OP-BRT-..."
              className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#14171C] border border-white/[0.08] text-[16px] text-white font-mono uppercase placeholder:font-sans placeholder:normal-case placeholder-[#8E99A8] focus:border-[#FF5F00] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 h-11 rounded-xl bg-[#FF5F00] text-white text-xs font-semibold shrink-0"
          >
            {loading ? "..." : "Validar"}
          </button>
        </form>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/30 text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        {result && !result.found && (
          <div className="p-5 rounded-2xl bg-[#14171C] border border-amber-500/30 text-center space-y-1.5">
            <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
            <p className="text-sm font-bold text-white">Código no registrado</p>
            <p className="text-xs text-[#9BA5B4]">
              No existe constancia ni pasaporte activo con el código {result.queriedCode}.
            </p>
          </div>
        )}

        {result && result.found && result.restrictedByPrivacy && (
          <div className="p-5 rounded-2xl bg-[#14171C] text-center space-y-1.5">
            <Lock className="w-7 h-7 text-[#FF5F00] mx-auto" />
            <p className="text-sm font-bold text-white">Consulta restringida Ley 1581</p>
            <p className="text-xs text-[#9BA5B4]">{result.message}</p>
          </div>
        )}

        {result && result.found && !result.restrictedByPrivacy && result.credential && (
          <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.08] space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {result.credential.cryptographicValid ? "Firma HMAC Válida" : "Firma Inválida"}
                </span>
              </span>
              <span className="font-mono text-[#D0D7E2] uppercase">{result.credential.status}</span>
            </div>

            <div className="p-3 rounded-xl bg-[#1C2027] border border-[#FF5F00]/30 space-y-1">
              <strong className="text-[#FF5F00] block flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{result.credential.credentialClassificationLabel}</span>
              </strong>
              <p className="text-[11px] text-[#9BA5B4] leading-relaxed">
                {result.credential.scopeDescription}
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <div>
                <span className="text-[#8E99A8]">Titular: </span>
                <strong className="text-white">{result.credential.holderName}</strong>
              </div>
              <div>
                <span className="text-[#8E99A8]">Documento: </span>
                <strong className="text-white">{result.credential.title}</strong>
              </div>
              <div>
                <span className="text-[#8E99A8]">Emisor: </span>
                <strong className="text-white">{result.credential.issuingEntity}</strong>
              </div>
              <div>
                <span className="text-[#8E99A8]">Intensidad: </span>
                <strong className="text-white font-mono">
                  {result.credential.hoursIntensity} horas
                </strong>
              </div>
            </div>
          </div>
        )}

        {result && result.found && !result.restrictedByPrivacy && result.passport && (
          <div className="p-4 rounded-2xl bg-[#14171C] border border-white/[0.08] space-y-3 text-xs">
            <div>
              <span className="text-[#FF5F00] font-mono font-bold">
                {result.passport.publicCode}
              </span>
              <h4 className="text-base font-bold text-white mt-0.5">
                {result.passport.holderName}
              </h4>
              <p className="text-[#9BA5B4]">
                {result.passport.occupationalCategory} · {result.passport.location}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                { t: "1. Registrado", ok: result.passport.verificationStates.verif1Registered },
                { t: "2. Identidad", ok: result.passport.verificationStates.verif2Identity },
                { t: "3. Teoría", ok: result.passport.verificationStates.verif3TheoryCompleted },
                { t: "4. Práctica reg.", ok: result.passport.verificationStates.verif4PracticeLogged },
                { t: "5. Práctica aprob.", ok: result.passport.verificationStates.verif5PracticalPassed },
                { t: "6. Cert. externa", ok: result.passport.verificationStates.verif6ExternalCert },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-xl border flex items-center gap-1.5 ${
                    s.ok
                      ? "bg-[#282F3A] border-[#FF5F00]/40 text-white"
                      : "bg-[#1C2027] border-white/[0.05] text-[#6C7785]"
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
        )}
      </div>
    </div>
  );
};
