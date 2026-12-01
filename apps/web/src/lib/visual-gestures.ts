import { SignalGestureEvent, SignalGestureEventSchema } from "@liars-truco/shared";
type Context = { roomId: string; matchGeneration: number; roundNumber: number; actors: readonly string[] };
export class VisualGestureBuffer {
  private events = new Map<string, SignalGestureEvent>();
  private context = "";
  reset(): void { this.events.clear(); this.context = ""; }
  receive(payload: unknown, context: Context, now: number): boolean {
    const key = `${context.roomId}:${context.matchGeneration}:${context.roundNumber}`;
    if (key !== this.context) { this.reset(); this.context = key; }
    const parsed = SignalGestureEventSchema.safeParse(payload);
    if (!parsed.success) return false;
    const event = parsed.data;
    if (event.roomId !== context.roomId || event.matchGeneration !== context.matchGeneration || event.roundNumber !== context.roundNumber || !context.actors.includes(event.actorPlayerId) || event.issuedAt > now + 1000 || event.issuedAt + event.durationMs <= now) return false;
    const previous = this.events.get(event.actorPlayerId);
    if (previous && (previous.eventId === event.eventId || previous.issuedAt >= event.issuedAt)) return false;
    this.events.set(event.actorPlayerId, event);
    return true;
  }
  snapshot(now: number): Record<string, SignalGestureEvent> {
    return Object.fromEntries([...this.events].filter(([, event]) => event.issuedAt + event.durationMs > now));
  }
}
