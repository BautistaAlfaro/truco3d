import { randomUUID } from "node:crypto";
import { InvitedSpectatorSeat } from "@liars-truco/shared";
interface Reservation {
  invitationToken: string; actionId: string; seat: InvitedSpectatorSeat; expiresAt: number;
  sessionToken?: string; socketId?: string; displayName?: string;
}
/** Three server-assigned seats per host, with no unbounded history or background timers. */
export class SpectatorSeats {
  private readonly reservations = new Map<string, Reservation>();
  private generation = -1;
  constructor(private readonly now: () => number = Date.now, private readonly token: () => string = randomUUID) {}
  get size(): number { this.prune(); return this.reservations.size; }
  sync(generation: number): void { if (this.generation !== generation) { for (const [key,value] of this.reservations) if (!value.sessionToken) this.reservations.delete(key); this.generation = generation; this.prune(); } }
  clear(): void { this.reservations.clear(); }
  private prune(): void { for (const [key,value] of this.reservations) if (!value.socketId && value.expiresAt <= this.now()) this.reservations.delete(key); }
  invite(hostPlayerId: string, hostSeat: number, actionId: string) {
    this.prune();
    const existing = [...this.reservations.values()].find(r=>r.seat.hostPlayerId===hostPlayerId && r.actionId===actionId);
    if (existing) return { invitationToken: existing.invitationToken, expiresAt: existing.expiresAt, seat: existing.seat };
    if (this.reservations.size >= 12) throw new Error("No quedan asientos de invitados.");
    const occupied = new Set([...this.reservations.values()].filter(r=>r.seat.hostPlayerId===hostPlayerId).map(r=>r.seat.slot));
    const slot = ([0,1,2] as const).find(index=>!occupied.has(index));
    if (slot===undefined) throw new Error("Ya reservaste tus tres asientos de invitados.");
    const reservation: Reservation={invitationToken:this.token(),actionId,seat:{hostPlayerId,hostSeat,slot},expiresAt:this.now()+120000};
    this.reservations.set(reservation.invitationToken,reservation);
    return {invitationToken:reservation.invitationToken,expiresAt:reservation.expiresAt,seat:reservation.seat};
  }
  join(invitationToken: string, socketId: string, displayName: string) {
    this.prune();const reservation=this.reservations.get(invitationToken);
    if(!reservation || (reservation.sessionToken && reservation.socketId !== socketId))throw new Error("La invitación ya fue usada o venció.");
    if(reservation.sessionToken)return {seat:reservation.seat,sessionToken:reservation.sessionToken,displayName:reservation.displayName!};
    this.release(socketId);
    reservation.sessionToken=this.token();reservation.socketId=socketId;reservation.displayName=displayName;
    return {seat:reservation.seat,sessionToken:reservation.sessionToken,displayName};
  }
  forSocket(socketId: string) {
    this.prune();
    const reservation=[...this.reservations.values()].find(value=>value.socketId===socketId && value.sessionToken);
    return reservation ? {seat:reservation.seat,sessionToken:reservation.sessionToken!,displayName:reservation.displayName!} : null;
  }
  resume(sessionToken: string, socketId: string) {
    this.prune();const reservation=[...this.reservations.values()].find(r=>r.sessionToken===sessionToken);
    if(!reservation)throw new Error("El asiento de espectador venció.");
    const previousSocketId=reservation.socketId;
    if(previousSocketId!==socketId)this.release(socketId);
    reservation.socketId=socketId;
    return {seat:reservation.seat,sessionToken,displayName:reservation.displayName!,previousSocketId};
  }
  disconnect(socketId: string): void {
    for(const reservation of this.reservations.values())if(reservation.socketId===socketId){reservation.socketId=undefined;reservation.expiresAt=this.now()+60000;}
  }
  release(socketId: string): void {for(const [key,reservation] of this.reservations)if(reservation.socketId===socketId)this.reservations.delete(key);}
}
