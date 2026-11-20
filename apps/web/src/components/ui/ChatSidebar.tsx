"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  bindLayer,
  createInputHistory,
  createStickToBottom,
  openAttrs
} from "@ui-sdk/core";
import { ArrowDown, ChevronRight, MessageSquare, Send, X } from "lucide-react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";

function formatSystemEntry(text: string): { tag: string; body: string; tone: string } {
  const match = text.match(/^\[([A-Z]+)\]\s*(.*)$/);
  if (!match) {
    return { tag: "MESA", body: text, tone: "text-[#e3be74] border-[#c59b4f]/35" };
  }
  const tag = match[1];
  const body = match[2];
  switch (tag) {
    case "TRUCO":
      return { tag, body, tone: "text-[#e3be74] border-[#c59b4f]/60 bg-[#2e1b0e]/80" };
    case "ENVIDO":
      return { tag, body, tone: "text-emerald-300 border-emerald-500/40 bg-[#0f3b28]/60" };
    case "MAZO":
      return { tag, body, tone: "text-rose-300 border-rose-500/40 bg-[#4f1219]/60" };
    case "BAZA":
      return { tag, body, tone: "text-[#f3e6cc] border-[#c59b4f]/40 bg-[#1a0f0a]/80" };
    default:
      return { tag, body, tone: "text-[#bfa984] border-[#c59b4f]/25 bg-[#120a06]/80" };
  }
}

export const ChatSidebar: React.FC<{ hideFloatingToggle?: boolean }> = ({
  hideFloatingToggle = false
}) => {
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const setChatOpen = useGameStore((s) => s.setChatOpen);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const playerId = useGameStore((s) => s.playerId);
  const isSignalMenuOpen = useGameStore((s) => s.isSignalMenuOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);

  const [inputVal, setInputVal] = useState("");
  const [sentHistory, setSentHistory] = useState<string[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isFollowingBottom, setIsFollowingBottom] = useState(true);

  const drawerRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputValRef = useRef(inputVal);
  inputValRef.current = inputVal;
  const sentHistoryRef = useRef(sentHistory);
  sentHistoryRef.current = sentHistory;
  const prevCountRef = useRef(chatMessages.length);

  // Track unread entries while drawer is closed
  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0);
      prevCountRef.current = chatMessages.length;
      return;
    }
    const delta = chatMessages.length - prevCountRef.current;
    if (delta > 0) {
      setUnreadCount((c) => c + delta);
    }
    prevCountRef.current = chatMessages.length;
  }, [chatMessages.length, isChatOpen]);

  // @ui-sdk/core StickToBottom for action log & chat feed
  const stickToBottom = useMemo(
    () =>
      createStickToBottom({
        onChange: (state) => {
          setIsFollowingBottom(state.following);
        }
      }),
    []
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    return stickToBottom.connect(el);
  }, [stickToBottom]);

  useEffect(() => {
    if (isChatOpen && isFollowingBottom) {
      stickToBottom.scrollToBottom({ behavior: "smooth" });
    }
  }, [chatMessages.length, isChatOpen, isFollowingBottom, stickToBottom]);

  // @ui-sdk/core InputHistory (ArrowUp/ArrowDown recalls prior sent messages)
  const inputHistory = useMemo(
    () =>
      createInputHistory<string>({
        entries: () => sentHistoryRef.current,
        read: () => inputValRef.current,
        write: (value) => {
          setInputVal(value);
        }
      }),
    []
  );

  // @ui-sdk/core bindLayer for Escape / outside-press dismissal when drawer is open
  useEffect(() => {
    if (!isChatOpen || !drawerRef.current) return;
    return bindLayer(drawerRef.current, {
      onDismiss: () => setChatOpen(false)
    });
  }, [isChatOpen, setChatOpen]);

  // Enter hotkey opens chat when no other modal or input is focused
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        (document.activeElement as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if (isSignalMenuOpen || isSettingsOpen || isCharacterModalOpen) return;

      if (e.key === "Enter" && !isChatOpen) {
        e.preventDefault();
        setChatOpen(true);
        setTimeout(() => inputRef.current?.focus(), 60);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isChatOpen, isSignalMenuOpen, isSettingsOpen, isCharacterModalOpen, setChatOpen]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputVal.trim();
    if (!trimmed) return;

    socketClient.sendChat(trimmed);
    setSentHistory((prev) => [...prev.slice(-24), trimmed]);
    inputHistory.reset();
    setInputVal("");
  };

  return (
    <div className="fixed top-0 left-0 bottom-0 z-30 flex pointer-events-none select-none">
      {/* Retractable Pulpería Bitácora & Chat Drawer */}
      <aside
        ref={drawerRef}
        aria-label="Bitácora y Chat de la Mesa"
        aria-hidden={!isChatOpen}
        {...openAttrs(isChatOpen)}
        className={`h-full w-80 max-w-[85vw] pulperia-panel border-y-0 border-l-0 flex flex-col pointer-events-auto transition-transform duration-300 ease-out ${
          isChatOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#c59b4f]/25 bg-[#120a06]/80">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#c59b4f]" />
            <span className="text-xs font-mono font-bold tracking-[0.18em] text-[#f3e6cc] uppercase">
              Bitácora &amp; Chat
            </span>
          </div>
          <button
            type="button"
            aria-label="Cerrar bitácora"
            onClick={() => setChatOpen(false)}
            className="p-1 hover:bg-[#2a1810] rounded-lg text-[#bfa984] hover:text-[#f3e6cc] transition"
            title="Cerrar (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feed */}
        <div
          ref={scrollerRef}
          className="relative flex-1 overflow-y-auto p-3 space-y-2 text-xs font-sans pulperia-scroll"
        >
          {chatMessages.length === 0 ? (
            <div className="text-center text-[#bfa984]/65 py-8 italic text-[11px] font-serif">
              La mesa está en silencio. Las jugadas aparecerán aquí.
            </div>
          ) : (
            chatMessages.map((msg) => {
              const isMe = msg.senderId === playerId;

              if (msg.isSystem) {
                const parsed = formatSystemEntry(msg.text);
                return (
                  <div
                    key={msg.id}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] leading-snug flex items-start gap-2 ${parsed.tone}`}
                  >
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1 py-0.2 rounded bg-black/30 shrink-0 mt-0.5">
                      {parsed.tag}
                    </span>
                    <span className="text-[#f3e6cc]/90">{parsed.body}</span>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <span className="text-[10px] font-mono text-[#bfa984] mb-0.5 px-1">
                    {msg.senderDisplayName}
                  </span>
                  <div
                    className={`px-3 py-1.5 rounded-xl max-w-[90%] break-words text-xs border ${
                      isMe
                        ? "bg-[#0f3b28] border-[#c59b4f]/50 text-[#f3e6cc] rounded-br-none"
                        : "bg-[#22140d] border-[#c59b4f]/25 text-[#f3e6cc] rounded-bl-none"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!isFollowingBottom && chatMessages.length > 0 && (
          <div className="px-3 pb-1.5 flex justify-center">
            <button
              type="button"
              onClick={() => stickToBottom.scrollToBottom({ behavior: "smooth" })}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1a0f0a] border border-[#c59b4f]/60 text-[10px] font-mono text-[#e3be74] hover:bg-[#2a1810] transition shadow-md"
            >
              <ArrowDown className="w-3 h-3" />
              <span>Últimos eventos</span>
            </button>
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="p-3 border-t border-[#c59b4f]/25 bg-[#120a06]/90 flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (inputHistory.keydown(e.nativeEvent)) {
                e.preventDefault();
              }
            }}
            placeholder="Escribir mensaje... (↑↓ historial)"
            maxLength={250}
            className="flex-1 bg-[#1a0f0a] border border-[#c59b4f]/35 rounded-xl px-3 py-2 text-xs text-[#f3e6cc] placeholder-[#bfa984]/45 focus:outline-none focus:border-[#c59b4f]"
          />
          <button
            type="submit"
            aria-label="Enviar mensaje"
            disabled={!inputVal.trim()}
            className="p-2 bg-[#0f3b28] hover:bg-[#185a3e] disabled:opacity-40 text-[#f3e6cc] border border-[#c59b4f]/50 rounded-xl transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>

      {/* Flush Left Toggle Tab */}
      {!isChatOpen && !hideFloatingToggle && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="fixed left-0 bottom-[76px] xl:bottom-8 pointer-events-auto pulperia-panel border-l-0 pl-2.5 sm:pl-3 pr-3 sm:pr-3.5 py-2 sm:py-2.5 rounded-r-xl flex items-center gap-2 transition active:scale-95 group z-30"
          title="Abrir Bitácora y Chat (Enter)"
        >
          <MessageSquare className="w-4 h-4 text-[#ff9b54] group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-wider text-[#f5e6ca]">
            Bitácora
          </span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-[#0f3b28] border border-[#c59b4f]/60 text-[10px] font-mono text-emerald-200">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-[#bfa984] group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}
    </div>
  );
};
