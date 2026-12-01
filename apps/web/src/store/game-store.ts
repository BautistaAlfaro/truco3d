import { setTouchHaptics } from "../lib/touch-gameplay";
import { setHighContrastCards } from "../lib/card-accessibility";
import { create } from "zustand";
import {
  HallChatMessageEvent,
  LobbyHallSnapshot,
  SignalGestureEvent,
  InvitedSpectatorSeat,
  PlayerGameView,
  RematchVoteSnapshot,
  SignalAccusationEvent,
  SpectatorRosterSnapshot,
  PublicEmoteEvent,
  TableActivityPulse,
  TeammateSignalEvent
} from "@liars-truco/shared";

export type HallStationId =
  | "MOSTRADOR"
  | "PIZARRA_TORNEOS"
  | "MESA_MAESTRO"
  | "CUADRO_HONOR"
  | "EL_RESERVADO";

export interface FreeRoamTarget {
  x: number;
  z: number;
  yaw?: number;
  barSeatIndex?: number;
  stationId?: HallStationId;
  tableRoomId?: string;
}

export interface NearestHallPrompt {
  key: string;
  kind: "BAR_STOOL" | "STATION" | "TABLE";
  label: string;
  seatIndex?: number;
  stationId?: HallStationId;
  tableRoomId?: string;
}

export interface LobbyPlayer {
  id: string;
  displayName: string;
  teamId: string;
  seat: number;
  connected: boolean;
  ready: boolean;
}

export interface LobbyInfo {
  roomId: string;
  code: string;
  status: "LOBBY" | "PLAYING" | "FINISHED";
  config: {
    withFlor?: boolean;
    targetScore: 15 | 30;
    mode: "1V1" | "2V2";
  };
  players: LobbyPlayer[];
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderDisplayName: string;
  text: string;
  timestamp: number;
  isSystem: boolean;
}

interface GameStoreState {
  connected: boolean;
  latencyMs: number | null;
  sessionToken: string | null;
  playerId: string | null;
  displayName: string;
  roomId: string | null;
  roomCode: string | null;
  teamId: string | null;
  seat: number | null;

  lobbyInfo: LobbyInfo | null;
  gameState: PlayerGameView | null;
  rematchVote: RematchVoteSnapshot | null;
  spectatorRoster: SpectatorRosterSnapshot | null;
  spectatorSession: { roomId: string; displayName: string; sessionToken?: string; seat?: InvitedSpectatorSeat } | null;

  selectedCardId: string | null;
  isSignalMenuOpen: boolean;
  signalCooldownUntil: number;
  signalGestures: Record<string, SignalGestureEvent>;
  setSignalGestures: (events: Record<string, SignalGestureEvent>) => void;
  activeTeammateSignal: TeammateSignalEvent | null;
  isEmoteWheelOpen: boolean;
  emoteCooldownUntil: number;
  activePublicEmote: PublicEmoteEvent | null;
  pendingActionId: string | null;
  lastError: string | null;

  // 3x3 Matrix + Continuous Free Gaze (LT-213 / LT-228)
  currentLook: { row: number; col: number };
  playerLooks: Record<string, { row: number; col: number }>;
  freeGaze: { yaw: number; pitch: number };
  playerFreeGazes: Record<string, { yaw: number; pitch: number }>;
  voiceMuted: boolean;
  lastSignalAccusation: SignalAccusationEvent | null;
  viralClipCue: { caption: string; triggeredAt: number } | null;

  // Chat & Round Logs
  chatMessages: ChatMessage[];
  isChatOpen: boolean;

  // Real-time character skin overrides per seat (North / Partner, West / Rival 1, East / Rival 2)
  seatCharacters: {
    partner: string;
    rivalLeft: string;
    rivalRight: string;
  };
  isCharacterModalOpen: boolean;

  // Settings Modal, Graphics & Accessibility
  isSettingsOpen: boolean;
  isShortcutsOpen: boolean;
  graphicsSettings: {
    bloom: boolean;
    vignette: boolean;
    highQuality: boolean;
    qualityTier: "HIGH" | "MEDIUM" | "LOW";
  };
  deckStyle: "CLASSIC" | "MEME";
  accessibilitySettings: {
    reduceEffects: boolean;
    mutePublicEmotes: boolean;
    highContrastCards: boolean;
    touchHaptics: boolean;
  };

  // Navigation Screen (Landing -> Menu -> Game Table)
  currentScreen: "LANDING" | "MENU" | "GAME_TABLE";
  lobbyCameraFocus: "DEFAULT" | "CHAIR" | "TABLE_PROPS" | "PARROQUIANO";
  previewCharacterId: string | null;

  // Dynamic robot size scale (Default 1.15x)
  robotScale: number;

  // 3 Selectable Camera POVs (Jugador, Saloon, Mesa)
  activePov: 1 | 2 | 3;

  // Grand Hall Live Feed & Free-Roam State (LT-172 / LT-174 / LT-175)
  hallSnapshot: LobbyHallSnapshot | null;
  hallPulses: TableActivityPulse[];
  hallChatMessages: HallChatMessageEvent[];
  freeRoamMode: boolean;
  activeBarSeat: number | null;
  activeStation: HallStationId | null;
  inspectedTableRoomId: string | null;
  freeRoamTarget: FreeRoamTarget | null;
  nearestHallPrompt: NearestHallPrompt | null;

  // Actions
  setHallSnapshot: (snapshot: LobbyHallSnapshot | null) => void;
  pushHallPulse: (pulse: TableActivityPulse) => void;
  pushHallChatMessage: (message: HallChatMessageEvent) => void;
  setFreeRoamMode: (enabled: boolean) => void;
  setActiveBarSeat: (seatIndex: number | null) => void;
  setActiveStation: (stationId: HallStationId | null) => void;
  setInspectedTableRoomId: (roomId: string | null) => void;
  setFreeRoamTarget: (target: FreeRoamTarget | null) => void;
  setNearestHallPrompt: (prompt: NearestHallPrompt | null) => void;
  exitFreeRoam: () => void;
  setCurrentScreen: (screen: "LANDING" | "MENU" | "GAME_TABLE") => void;
  setLobbyCameraFocus: (focus: "DEFAULT" | "CHAIR" | "TABLE_PROPS" | "PARROQUIANO") => void;
  setPreviewCharacterId: (id: string | null) => void;
  setRobotScale: (scale: number) => void;
  setActivePov: (pov: 1 | 2 | 3) => void;
  setConnected: (connected: boolean) => void;
  setLatencyMs: (latencyMs: number | null) => void;
  setSession: (session: {
    sessionToken: string;
    playerId: string;
    displayName: string;
    roomId: string;
    roomCode: string;
    teamId: string;
    seat: number;
  }) => void;
  setSpectatorSession: (session: { roomId: string; displayName: string; sessionToken?: string; seat?: InvitedSpectatorSeat } | null) => void;
  setSpectatorRoster: (snapshot: SpectatorRosterSnapshot | null) => void;
  setRematchVote: (snapshot: RematchVoteSnapshot | null) => void;
  setLobbyInfo: (info: LobbyInfo) => void;
  setGameState: (state: PlayerGameView) => void;
  setSelectedCardId: (cardId: string | null) => void;
  setSignalMenuOpen: (open: boolean) => void;
  setSignalCooldownUntil: (until: number) => void;
  setTeammateSignal: (signal: TeammateSignalEvent | null) => void;
  setEmoteWheelOpen: (open: boolean) => void;
  setEmoteCooldownUntil: (until: number) => void;
  setActivePublicEmote: (emote: PublicEmoteEvent | null) => void;
  setCurrentLook: (look: { row: number; col: number }) => void;
  setPlayerLook: (playerId: string, look: { row: number; col: number }) => void;
  setFreeGaze: (gaze: { yaw: number; pitch: number }) => void;
  setPlayerFreeGaze: (playerId: string, gaze: { yaw: number; pitch: number }) => void;
  setVoiceMuted: (muted: boolean) => void;
  setLastSignalAccusation: (ev: SignalAccusationEvent | null) => void;
  setViralClipCue: (cue: { caption: string; triggeredAt: number } | null) => void;
  setPendingActionId: (actionId: string | null) => void;
  setLastError: (error: string | null) => void;
  addChatMessage: (message: ChatMessage) => void;
  setChatOpen: (open: boolean) => void;
  setSeatCharacter: (seat: "partner" | "rivalLeft" | "rivalRight", characterId: string) => void;
  setCharacterModalOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setGraphicsSettings: (settings: Partial<{ bloom: boolean; vignette: boolean; highQuality: boolean; qualityTier: "HIGH" | "MEDIUM" | "LOW" }>) => void;
  setDeckStyle: (style: "CLASSIC" | "MEME") => void;
  setAccessibilitySettings: (settings: Partial<{ reduceEffects: boolean; mutePublicEmotes: boolean; highContrastCards: boolean; touchHaptics: boolean }>) => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  connected: false,
  latencyMs: null,
  sessionToken: null,
  playerId: null,
  displayName: "",
  roomId: null,
  roomCode: null,
  teamId: null,
  seat: null,

  lobbyInfo: null,
  gameState: null,
  rematchVote: null,
  spectatorRoster: null,
  spectatorSession: null,

  selectedCardId: null,
  isSignalMenuOpen: false,
  signalCooldownUntil: 0,
  signalGestures: {},
  activeTeammateSignal: null,
  isEmoteWheelOpen: false,
  emoteCooldownUntil: 0,
  activePublicEmote: null,
  pendingActionId: null,
  lastError: null,

  currentLook: { row: 1, col: 1 },
  playerLooks: {},
  freeGaze: { yaw: 0, pitch: 0 },
  playerFreeGazes: {},
  voiceMuted: false,
  lastSignalAccusation: null,
  viralClipCue: null,

  chatMessages: [],
  isChatOpen: false,

  seatCharacters: {
    partner: "el_zorro",
    rivalLeft: "el_chancho",
    rivalRight: "el_chancho"
  },
  isCharacterModalOpen: false,

  isSettingsOpen: false,
  isShortcutsOpen: false,
  graphicsSettings: {
    bloom: true,
    vignette: true,
    highQuality: true,
    qualityTier: "HIGH"
  },
  deckStyle:
    typeof window !== "undefined" && window.localStorage?.getItem("liars_truco_deck_style") === "MEME"
      ? "MEME"
      : "CLASSIC",
  accessibilitySettings: {
    reduceEffects: false,
    mutePublicEmotes: false,
    highContrastCards: false,
    touchHaptics: false
  },

  currentScreen: "LANDING",
  lobbyCameraFocus: "DEFAULT",
  previewCharacterId: "el_zorro",
  robotScale: 1.15,
  activePov: 1,

  hallSnapshot: null,
  hallPulses: [],
  hallChatMessages: [],
  freeRoamMode: false,
  activeBarSeat: null,
  activeStation: null,
  inspectedTableRoomId: null,
  freeRoamTarget: null,
  nearestHallPrompt: null,

  setHallSnapshot: (hallSnapshot) => set({ hallSnapshot }),
  pushHallPulse: (pulse) =>
    set((prev) => ({
      hallPulses: [pulse, ...prev.hallPulses].slice(0, 24)
    })),
  pushHallChatMessage: (message) =>
    set((prev) => ({
      hallChatMessages: [...prev.hallChatMessages.slice(-39), message]
    })),
  setFreeRoamMode: (freeRoamMode) =>
    set(
      freeRoamMode
        ? { freeRoamMode: true, currentScreen: "MENU" }
        : {
            freeRoamMode: false,
            activeBarSeat: null,
            activeStation: null,
            inspectedTableRoomId: null,
            freeRoamTarget: null,
            nearestHallPrompt: null
          }
    ),
  setActiveBarSeat: (activeBarSeat) =>
    set((prev) => ({
      activeBarSeat,
      activeStation: activeBarSeat !== null ? null : prev.activeStation,
      inspectedTableRoomId: activeBarSeat !== null ? null : prev.inspectedTableRoomId
    })),
  setActiveStation: (activeStation) =>
    set((prev) => ({
      activeStation,
      inspectedTableRoomId: activeStation !== null ? null : prev.inspectedTableRoomId
    })),
  setInspectedTableRoomId: (inspectedTableRoomId) =>
    set((prev) => ({
      inspectedTableRoomId,
      activeStation: inspectedTableRoomId !== null ? null : prev.activeStation
    })),
  setFreeRoamTarget: (freeRoamTarget) => set({ freeRoamTarget }),
  setNearestHallPrompt: (nearestHallPrompt) =>
    set((prev) =>
      prev.nearestHallPrompt?.key === nearestHallPrompt?.key ? prev : { nearestHallPrompt }
    ),
  exitFreeRoam: () =>
    set({
      freeRoamMode: false,
      activeBarSeat: null,
      activeStation: null,
      inspectedTableRoomId: null,
      freeRoamTarget: null,
      nearestHallPrompt: null
    }),

  setCurrentScreen: (currentScreen) => set({ currentScreen }),
  setLobbyCameraFocus: (lobbyCameraFocus) => set({ lobbyCameraFocus }),
  setPreviewCharacterId: (previewCharacterId) => set({ previewCharacterId }),
  setRobotScale: (robotScale) => set({ robotScale }),
  setActivePov: (activePov) => set(state => state.spectatorSession ? {} : { activePov: state.gameState ? 1 : activePov }),

  setConnected: (connected) => set({ connected }),
  setLatencyMs: (latencyMs) => set({ latencyMs }),
  setSession: (session) =>
    set({
      ...session,
      freeRoamMode: false,
      activeBarSeat: null,
      activeStation: null,
      inspectedTableRoomId: null,
      freeRoamTarget: null
    }),
  setSpectatorSession: (spectatorSession) =>
    set({
      spectatorSession,
      ...(spectatorSession
        ? {
            freeRoamMode: false,
            activeBarSeat: null,
            activeStation: null,
            inspectedTableRoomId: null,
            freeRoamTarget: null
          }
        : {})
    }),
  setSpectatorRoster: (spectatorRoster) => set({ spectatorRoster }),
  setRematchVote: (rematchVote) => set(state => ({ rematchVote, signalGestures: state.rematchVote?.matchGeneration === rematchVote?.matchGeneration ? state.signalGestures : {} })),
  setLobbyInfo: (lobbyInfo) => set({ lobbyInfo }),
  setGameState: (gameState) => {
    set((prev) => {
      // Monotonic version check
      if (prev.gameState && gameState.version <= prev.gameState.version) {
        return prev;
      }
      return {
        gameState,
        activePov: 1,
        freeRoamMode: false,
        activeBarSeat: null,
        activeStation: null,
        inspectedTableRoomId: null,
        freeRoamTarget: null,
        signalGestures: prev.gameState?.roundNumber === gameState.roundNumber ? prev.signalGestures : {},
        pendingActionId: null,
        activeTeammateSignal: prev.gameState?.roundNumber === gameState.roundNumber ? prev.activeTeammateSignal : null
      };
    });
  },
  setSelectedCardId: (selectedCardId) => set({ selectedCardId }),
  setSignalMenuOpen: (isSignalMenuOpen) => set({ isSignalMenuOpen }),
  setSignalCooldownUntil: (signalCooldownUntil) => set({ signalCooldownUntil }),
  setSignalGestures: (signalGestures) => set({ signalGestures }),
  setTeammateSignal: (activeTeammateSignal) => set({ activeTeammateSignal }),
  setEmoteWheelOpen: (isEmoteWheelOpen) => set({ isEmoteWheelOpen }),
  setEmoteCooldownUntil: (emoteCooldownUntil) => set({ emoteCooldownUntil }),
  setActivePublicEmote: (activePublicEmote) => set({ activePublicEmote }),
  setCurrentLook: (currentLook) => set(state => state.spectatorSession ? {} : { currentLook }),
  setPlayerLook: (playerId, look) =>
    set((prev) => ({
      playerLooks: { ...prev.playerLooks, [playerId]: look }
    })),
  setFreeGaze: (freeGaze) => set((state) => (state.spectatorSession ? {} : { freeGaze })),
  setPlayerFreeGaze: (playerId, gaze) =>
    set((prev) => ({
      playerFreeGazes: { ...prev.playerFreeGazes, [playerId]: gaze }
    })),
  setVoiceMuted: (voiceMuted) => set({ voiceMuted }),
  setLastSignalAccusation: (lastSignalAccusation) => set({ lastSignalAccusation }),
  setViralClipCue: (viralClipCue) => set({ viralClipCue }),
  setPendingActionId: (pendingActionId) => set({ pendingActionId }),
  setLastError: (lastError) => set({ lastError }),
  addChatMessage: (message) =>
    set((prev) => ({
      chatMessages: [...prev.chatMessages.slice(-99), message]
    })),
  setChatOpen: (isChatOpen) => set({ isChatOpen }),
  setSeatCharacter: (seat, characterId) =>
    set((prev) => ({
      seatCharacters: { ...prev.seatCharacters, [seat]: characterId }
    })),
  setCharacterModalOpen: (isCharacterModalOpen) => set({ isCharacterModalOpen }),
  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
  setShortcutsOpen: (isShortcutsOpen) => set({ isShortcutsOpen }),
  setGraphicsSettings: (settings) =>
    set((prev) => ({
      graphicsSettings: { ...prev.graphicsSettings, ...settings }
    })),
  setDeckStyle: (deckStyle) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage?.setItem("liars_truco_deck_style", deckStyle);
      } catch {
        // Ignore storage errors
      }
    }
    set({ deckStyle });
  },
  setAccessibilitySettings: (settings) => {
    if (settings.highContrastCards !== undefined) setHighContrastCards(settings.highContrastCards);
    if (settings.touchHaptics !== undefined) setTouchHaptics(settings.touchHaptics);
    set(prev => ({ accessibilitySettings: { ...prev.accessibilitySettings, ...settings } }));
  },
  resetGame: () =>
    set({
      // Leaving a room invalidates its credentials and any seat-specific
      // state; the transport itself may remain connected.
      sessionToken: null,
      playerId: null,
      displayName: "",
      teamId: null,
      seat: null,
      playerLooks: {},
      currentLook: { row: 1, col: 1 },
      freeGaze: { yaw: 0, pitch: 0 },
      playerFreeGazes: {},
      lastSignalAccusation: null,
      viralClipCue: null,
      signalCooldownUntil: 0,
      roomId: null,
      roomCode: null,
      lobbyInfo: null,
      gameState: null,
      rematchVote: null,
      spectatorRoster: null,
      spectatorSession: null,
      selectedCardId: null,
      isSignalMenuOpen: false,
      signalGestures: {},
      activeTeammateSignal: null,
      isEmoteWheelOpen: false,
      activePublicEmote: null,
      pendingActionId: null,
      lastError: null,
      chatMessages: [],
      isChatOpen: false,
      isCharacterModalOpen: false,
      freeRoamMode: false,
      activeBarSeat: null,
      activeStation: null,
      inspectedTableRoomId: null,
      freeRoamTarget: null
    })
}));
