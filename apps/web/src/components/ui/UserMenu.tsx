"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { bindLayer, openAttrs } from "@ui-sdk/core";
import { Award, ChevronDown, LogOut, User } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

export const UserMenu: React.FC = () => {
  const { user, openAuthModal, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfileDetails, setShowProfileDetails] = useState(false);

  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen || !popoverRef.current) return;
    return bindLayer(popoverRef.current, {
      contains: (target) => Boolean(triggerRef.current?.contains(target)),
      onDismiss: () => setMenuOpen(false)
    });
  }, [menuOpen]);

  if (!user) {
    return (
      <button
        type="button"
        onClick={() =>
          openAuthModal(
            "Iniciá sesión para guardar tus victorias, rachas y puntos de Pulpería."
          )
        }
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/75 hover:bg-[#1e150f] border border-[#C8A96A]/35 hover:border-[#C8A96A] text-[#f5e6ca] text-xs font-display tracking-wider uppercase transition backdrop-blur-md shadow-md"
      >
        <User className="w-3.5 h-3.5 text-[#C8A96A] shrink-0" />
        <span>Invitado · Iniciar Sesión</span>
      </button>
    );
  }

  const initial = user.displayName.trim()[0]?.toUpperCase() || "J";

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        {...openAttrs(menuOpen)}
        onClick={() => {
          setMenuOpen((prev) => !prev);
          setShowProfileDetails(false);
        }}
        className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-black/80 hover:bg-[#1e150f] border border-[#C8A96A]/45 text-[#f5e6ca] text-xs transition backdrop-blur-md shadow-md"
      >
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.displayName}
            className="w-6 h-6 rounded-full object-cover border border-[#C8A96A]/60"
          />
        ) : (
          <span className="w-6 h-6 rounded-full bg-[#0f3b28] border border-[#C8A96A]/70 text-[#f5e6ca] text-[11px] font-display flex items-center justify-center">
            {initial}
          </span>
        )}
        <div className="text-left leading-tight hidden sm:block">
          <span className="block font-display tracking-wider uppercase text-xs text-[#f5e6ca] max-w-[110px] truncate">
            {user.displayName}
          </span>
          <span className="block text-[9px] font-mono text-[#C8A96A]">
            {user.rankLabel} · {user.points} pts
          </span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-[#C8A96A]" />
      </button>

      {menuOpen && (
        <div
          ref={popoverRef}
          role="menu"
          aria-label="Menú de usuario"
          className="absolute right-0 mt-2 w-60 pulperia-panel border border-[#C8A96A]/30 rounded-xl p-2 text-[#f5e6ca] shadow-2xl z-50 space-y-1"
        >
          <div className="px-2.5 py-2 border-b border-[#C8A96A]/20">
            <div className="font-display tracking-wider uppercase text-sm text-[#f5e6ca] truncate">
              {user.displayName}
            </div>
            <div className="text-[10px] font-mono text-[#C8A96A]">
              {user.rankLabel} · {user.points} pts
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => setShowProfileDetails((prev) => !prev)}
            className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-display tracking-wider uppercase text-stone-200 hover:bg-white/10 hover:text-[#f5e6ca] flex items-center gap-2 transition"
          >
            <User className="w-3.5 h-3.5 text-[#C8A96A]" />
            <span>Mi Perfil</span>
          </button>

          {showProfileDetails && (
            <div className="mx-2 px-2.5 py-2 rounded-lg bg-black/60 border border-[#C8A96A]/20 text-[10px] font-mono text-stone-300 space-y-0.5">
              <div>ID: {user.id}</div>
              <div>Acceso: {user.provider.toUpperCase()}</div>
            </div>
          )}

          <Link
            href="/ranking"
            role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-display tracking-wider uppercase text-stone-200 hover:bg-white/10 hover:text-[#f5e6ca] flex items-center gap-2 transition"
          >
            <Award className="w-3.5 h-3.5 text-[#C8A96A]" />
            <span>Estadísticas</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              logout();
              setMenuOpen(false);
            }}
            className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-display tracking-wider uppercase text-rose-300 hover:bg-rose-950/50 flex items-center gap-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      )}
    </div>
  );
};
