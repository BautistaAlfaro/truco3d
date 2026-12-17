"use client";
import React, { useRef, useState } from "react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
export function FlorPanel() {
    const submitting = useRef(false);
    const pendingActionId = useGameStore(store => store.pendingActionId);
    const state = useGameStore(store => store.gameState);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const flor = state?.flor, actions = state?.availableActions;
    if (!flor || (flor.status !== "DECLARING" && flor.status !== "PENDING_RESPONSE") || !actions)
        return null;
    const options = ([
        [actions.canCallFlor, "call_flor", "Flor"], [actions.canPassFlor, "pass_flor", "Sin Flor"],
        [actions.canCallContraflor, "call_contraflor", "Contraflor"], [actions.canCallContraflorAlResto, "call_contraflor_al_resto", "Contraflor al resto"],
        [actions.canAcceptCall, "accept_call", "Con Flor quiero"], [actions.canRejectCall, "reject_call", "Con Flor me achico"]
    ] as const).filter(([enabled]) => enabled);
    return <section aria-label="Cantos de Flor" className="fixed top-20 max-h-[clamp(5rem,calc(100dvh-15rem),37dvh)] overflow-y-auto lg:top-auto lg:bottom-32 lg:max-h-[calc(100dvh-10rem)] left-1/2 z-40 w-[min(92vw,35rem)] -translate-x-1/2 rounded-lg border border-amber-700 bg-black/95 p-4 text-amber-100"><h2 className="font-serif text-xl">{flor.status === "DECLARING" ? "Declaración de Flor" : flor.stage.replaceAll("_", " ")}</h2><p className="my-2 text-xs">{flor.status === "DECLARING" ? `Declaran todos en orden de mano (${flor.checkedPlayerIds.length}/${state!.players.length}).` : `${flor.declaredPlayerIds.length} flores declaradas · ${flor.stage === "CONTRAFLOR_AL_RESTO" ? "quien gana, gana el chico" : `${flor.pointsAtStake} puntos`}. Achico: 4 puntos fijos.`}</p>{flor.status === "PENDING_RESPONSE" && <p className="mb-2 text-xs text-stone-300">Regla de la casa: Flor enfrentada y Contraflor tienen el mismo pozo (3 por Flor). Achico siempre paga 4, incluso si el pozo era mayor.</p>}{options.length === 0 ? <p role="status">Esperando la declaración o respuesta de la mesa.</p> : <div className="flex flex-wrap gap-2">{options.map(([, event, label]) => <button key={event} type="button" disabled={pending || pendingActionId != null} className="min-h-11 rounded border border-amber-600 px-3 py-2 text-sm disabled:opacity-50" onClick={async () => { if (submitting.current || useGameStore.getState().pendingActionId !== null)
        return; submitting.current = true; setPending(true); setError(""); try {
        await socketClient.sendAction(event);
    }
    catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo confirmar el canto.");
    }
    finally {
        submitting.current = false;
        setPending(false);
    } }}>{label}</button>)}</div>}{error && <p role="alert" className="mt-2 text-red-300">{error}</p>}</section>;
}
