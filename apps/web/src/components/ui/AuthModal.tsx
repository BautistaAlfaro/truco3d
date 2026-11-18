"use client";

import React, { useEffect, useRef, useState } from "react";
import { bindLayer, checkedAttrs } from "@ui-sdk/core";
import { ChevronDown, ChevronUp, KeyRound, Mail, ShieldCheck, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

export const AuthModal: React.FC = () => {
  const {
    authModalState,
    closeAuthModal,
    continueAsGuest,
    loginWithProvider,
    loginWithEmail
  } = useAuth();

  const [emailOpen, setEmailOpen] = useState(false);
  const [emailMode, setEmailMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authModalState.open || !dialogRef.current) return;
    return bindLayer(dialogRef.current, {
      modal: true,
      onDismiss: closeAuthModal
    });
  }, [authModalState.open, closeAuthModal]);

  useEffect(() => {
    if (authModalState.open) {
      setErrorMsg(null);
    }
  }, [authModalState.open]);

  if (!authModalState.open) return null;

  const handleProviderLogin = async (provider: "google" | "discord") => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await loginWithProvider(provider);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo iniciar sesión."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await loginWithEmail({
        email,
        password,
        displayName: emailMode === "register" ? displayName : undefined,
        mode: emailMode
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Credenciales inválidas."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-black/85 via-black/75 to-black/90 backdrop-blur-md p-4 select-none pointer-events-auto"
      onClick={closeAuthModal}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md pulperia-panel border border-[#C8A96A]/25 rounded-2xl p-6 text-[#f5e6ca] shadow-[0_24px_65px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#C8A96A]/20">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-[#C8A96A]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Pulpería Noir · Cuenta</span>
            </span>
            <h2
              id="auth-modal-title"
              className="mt-1 text-2xl font-display tracking-wider uppercase text-[#f5e6ca]"
            >
              Entrá con tu Nombre
            </h2>
            <p className="mt-1 text-xs text-stone-300 leading-relaxed">
              {authModalState.reason ||
                "Guardá tus victorias, tu racha y tus puntos al cambiar de mesa."}
            </p>
          </div>

          <button
            type="button"
            aria-label="Cerrar autenticación"
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-stone-400 hover:text-[#f5e6ca] hover:bg-white/10 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 p-2.5 rounded-xl bg-[#4f1219]/90 border border-[#c23b4b]/60 text-xs text-[#f5e6ca]"
          >
            {errorMsg}
          </div>
        )}

        {/* 1-Click OAuth Providers */}
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleProviderLogin("google")}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#f5e6ca] to-[#e6d1ab] hover:brightness-105 active:scale-[0.99] disabled:opacity-50 text-[#140e0a] font-display text-base tracking-wider uppercase transition flex items-center justify-center gap-2.5 shadow-lg"
          >
            <span className="w-5 h-5 rounded-full bg-[#140e0a] text-[#f5e6ca] text-[11px] font-mono font-black flex items-center justify-center">
              G
            </span>
            <span>Continuar con Google</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleProviderLogin("discord")}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#5865F2]/90 via-[#4752C4]/90 to-[#3942A0]/90 hover:brightness-110 active:scale-[0.99] disabled:opacity-50 text-white border border-indigo-300/30 font-display text-base tracking-wider uppercase transition flex items-center justify-center gap-2.5 shadow-lg"
          >
            <span className="w-5 h-5 rounded-full bg-black/30 text-white text-[11px] font-mono font-black flex items-center justify-center">
              D
            </span>
            <span>Continuar con Discord</span>
          </button>
        </div>

        {/* Collapsible Email & Password */}
        <div className="mt-4 pt-3 border-t border-[#C8A96A]/15">
          <button
            type="button"
            aria-expanded={emailOpen}
            onClick={() => setEmailOpen((prev) => !prev)}
            className="w-full py-2 px-3 rounded-xl bg-black/50 hover:bg-black/70 border border-[#C8A96A]/20 text-xs font-display tracking-wider uppercase text-stone-200 flex items-center justify-between transition"
          >
            <span className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#C8A96A]" />
              <span>Email y Contraseña</span>
            </span>
            {emailOpen ? (
              <ChevronUp className="w-4 h-4 text-[#C8A96A]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#C8A96A]" />
            )}
          </button>

          {emailOpen && (
            <form onSubmit={handleEmailSubmit} className="mt-3 space-y-3">
              <div
                role="tablist"
                aria-label="Modo de acceso por correo"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/65 border border-[#C8A96A]/20"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={emailMode === "login"}
                  {...checkedAttrs(emailMode === "login")}
                  onClick={() => setEmailMode("login")}
                  className={`py-1.5 rounded-lg font-display text-xs tracking-wider uppercase transition ${
                    emailMode === "login"
                      ? "bg-[#C8A96A]/30 text-[#f5e6ca]"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={emailMode === "register"}
                  {...checkedAttrs(emailMode === "register")}
                  onClick={() => setEmailMode("register")}
                  className={`py-1.5 rounded-lg font-display text-xs tracking-wider uppercase transition ${
                    emailMode === "register"
                      ? "bg-[#C8A96A]/30 text-[#f5e6ca]"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  Registro
                </button>
              </div>

              {emailMode === "register" && (
                <div>
                  <label
                    htmlFor="auth-email-alias"
                    className="block text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-1"
                  >
                    Apodo en la Mesa
                  </label>
                  <input
                    id="auth-email-alias"
                    type="text"
                    maxLength={24}
                    placeholder="Ej: Don Renzo"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/70 border border-[#C8A96A]/25 text-sm text-[#f5e6ca] placeholder-stone-500 focus:outline-none focus:border-[#C8A96A]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email-address"
                  className="block text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-1"
                >
                  Correo Electrónico
                </label>
                <input
                  id="auth-email-address"
                  type="email"
                  required
                  placeholder="gaucho@pulperia.ar"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/70 border border-[#C8A96A]/25 text-sm text-[#f5e6ca] placeholder-stone-500 focus:outline-none focus:border-[#C8A96A]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-email-password"
                  className="block text-[10px] font-mono uppercase tracking-widest text-stone-400 mb-1"
                >
                  Contraseña
                </label>
                <input
                  id="auth-email-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/70 border border-[#C8A96A]/25 text-sm text-[#f5e6ca] placeholder-stone-500 focus:outline-none focus:border-[#C8A96A]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl pulperia-baize-surface hover:brightness-110 disabled:opacity-50 text-[#f5e6ca] font-display text-sm tracking-wider uppercase transition flex items-center justify-center gap-2"
              >
                <KeyRound className="w-4 h-4 text-[#C8A96A]" />
                <span>
                  {submitting
                    ? "Migrando historial..."
                    : emailMode === "register"
                    ? "Crear Cuenta y Guardar Progreso"
                    : "Ingresar"}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Soft Gate Guest Escape */}
        <div className="mt-5 pt-3 border-t border-[#C8A96A]/15 flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono text-stone-400">
            Tu progreso actual se migra automáticamente.
          </span>
          <button
            type="button"
            onClick={continueAsGuest}
            className="text-xs font-display tracking-wider uppercase text-[#C8A96A] hover:text-[#f5e6ca] underline underline-offset-4 transition shrink-0"
          >
            Seguir como invitado
          </button>
        </div>
      </div>
    </div>
  );
};
