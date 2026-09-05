import { create } from "zustand";
import { PlayerGameView, TeammateSignalEvent } from "@liars-truco/shared";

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
  sessionToken: string | null;
  playerId: string | null;
  displayName: string;
  roomId: string | null;
  roomCode: string | null;
  teamId: string | null;
  seat: number | null;

  lobbyInfo: LobbyInfo | null;
  gameState: PlayerGameView | null;

  selectedCardId: string | null;
  isSignalMenuOpen: boolean;
  signalCooldownUntil: number;
  activeTeammateSignal: TeammateSignalEvent | null;
  pendingActionId: string | null;
  lastError: string | null;

  // 3x3 Matrix Gaze / Look
  currentLook: { row: number; col: number };
  playerLooks: Record<string, { row: number; col: number }>;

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

  // Actions
  setConnected: (connected: boolean) => void;
  setSession: (session: {
    sessionToken: string;
    playerId: string;
    displayName: string;
    roomId: string;
    roomCode: string;
    teamId: string;
    seat: number;
  }) => void;
  setLobbyInfo: (info: LobbyInfo) => void;
  setGameState: (state: PlayerGameView) => void;
  setSelectedCardId: (cardId: string | null) => void;
  setSignalMenuOpen: (open: boolean) => void;
  setSignalCooldownUntil: (until: number) => void;
  setTeammateSignal: (signal: TeammateSignalEvent | null) => void;
  setCurrentLook: (look: { row: number; col: number }) => void;
  setPlayerLook: (playerId: string, look: { row: number; col: number }) => void;
  setPendingActionId: (actionId: string | null) => void;
  setLastError: (error: string | null) => void;
  addChatMessage: (message: ChatMessage) => void;
  setChatOpen: (open: boolean) => void;
  setSeatCharacter: (seat: "partner" | "rivalLeft" | "rivalRight", characterId: string) => void;
  setCharacterModalOpen: (open: boolean) => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  connected: false,
  sessionToken: null,
  playerId: null,
  displayName: "",
  roomId: null,
  roomCode: null,
  teamId: null,
  seat: null,

  lobbyInfo: null,
  gameState: null,

  selectedCardId: null,
  isSignalMenuOpen: false,
  signalCooldownUntil: 0,
  activeTeammateSignal: null,
  pendingActionId: null,
  lastError: null,

  currentLook: { row: 1, col: 1 },
  playerLooks: {},

  chatMessages: [],
  isChatOpen: false,

  seatCharacters: {
    partner: "goku",
    rivalLeft: "beerus",
    rivalRight: "mario"
  },
  isCharacterModalOpen: false,

  setConnected: (connected) => set({ connected }),
  setSession: (session) => set(session),
  setLobbyInfo: (lobbyInfo) => set({ lobbyInfo }),
  setGameState: (gameState) => {
    set((prev) => {
      // Monotonic version check
      if (prev.gameState && gameState.version <= prev.gameState.version) {
        return prev;
      }
      return { gameState, pendingActionId: null };
    });
  },
  setSelectedCardId: (selectedCardId) => set({ selectedCardId }),
  setSignalMenuOpen: (isSignalMenuOpen) => set({ isSignalMenuOpen }),
  setSignalCooldownUntil: (signalCooldownUntil) => set({ signalCooldownUntil }),
  setTeammateSignal: (activeTeammateSignal) => set({ activeTeammateSignal }),
  setCurrentLook: (currentLook) => set({ currentLook }),
  setPlayerLook: (playerId, look) =>
    set((prev) => ({
      playerLooks: { ...prev.playerLooks, [playerId]: look }
    })),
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
  resetGame: () =>
    set({
      roomId: null,
      roomCode: null,
      lobbyInfo: null,
      gameState: null,
      selectedCardId: null,
      isSignalMenuOpen: false,
      activeTeammateSignal: null,
      pendingActionId: null,
      lastError: null,
      chatMessages: [],
      isChatOpen: false,
      isCharacterModalOpen: false
    })
}));
