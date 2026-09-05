"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageSquare, Send, X, ChevronRight } from "lucide-react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";

export const ChatSidebar: React.FC = () => {
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const setChatOpen = useGameStore((s) => s.setChatOpen);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const playerId = useGameStore((s) => s.playerId);

  const [inputVal, setInputVal] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, isChatOpen]);

  // Global hotkey Enter to focus chat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && document.activeElement !== inputRef.current) {
        setChatOpen(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      } else if (e.key === "Escape" && isChatOpen) {
        setChatOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isChatOpen, setChatOpen]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputVal.trim()) return;

    socketClient.sendChat(inputVal.trim());
    setInputVal("");
  };

  return (
    <div className="fixed top-0 left-0 bottom-0 z-40 flex pointer-events-none select-none">
      {/* Retractable Sidebar (Occupies ~12vw / max 320px) */}
      <div
        className={`h-full w-80 max-w-[85vw] bg-slate-950/95 backdrop-blur-2xl border-r border-slate-800 shadow-2xl flex flex-col pointer-events-auto transition-transform duration-300 ease-out ${
          isChatOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-mono font-bold tracking-wider text-slate-200 uppercase">
              Chat & Registro
            </span>
          </div>
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
            title="Cerrar (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs font-sans">
          {chatMessages.length === 0 ? (
            <div className="text-center text-slate-500 py-8 italic text-[11px]">
              No hay mensajes ni eventos registrados aun.
            </div>
          ) : (
            chatMessages.map((msg) => {
              const isMe = msg.senderId === playerId;

              if (msg.isSystem) {
                return (
                  <div
                    key={msg.id}
                    className="p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 text-amber-200/90 text-[11px] font-mono leading-relaxed"
                  >
                    {msg.text}
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <span className="text-[10px] font-semibold text-slate-400 mb-0.5 px-1">
                    {msg.senderDisplayName}
                  </span>
                  <div
                    className={`px-3 py-1.5 rounded-xl max-w-[90%] break-words text-xs ${
                      isMe
                        ? "bg-amber-600 text-white rounded-br-none"
                        : "bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700/60"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Footer */}
        <form
          onSubmit={handleSend}
          className="p-3 border-t border-slate-800 bg-slate-900/80 flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Escribir mensaje... (Enter)"
            maxLength={250}
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={!inputVal.trim()}
            className="p-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:hover:bg-amber-600 text-white rounded-xl transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Floating Left Toggle Tab (when sidebar is closed) */}
      {!isChatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="self-center ml-2 pointer-events-auto bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 px-2.5 py-3 rounded-r-xl shadow-xl flex items-center gap-1.5 transition active:scale-95 group"
          title="Abrir Chat y Registro (Enter)"
        >
          <MessageSquare className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
            Chat
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}
    </div>
  );
};
