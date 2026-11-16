/**
 * Prevent a single participant flooding other clients with head rotation
 * packets, without blocking the main turn-based game commands.
 */
export class GazeThrottle {
  private readonly sentAt = new Map<string,number>();
  constructor(private readonly cooldownMs=100, private readonly now:()=>number=Date.now) {
    if (!Number.isFinite(cooldownMs) || cooldownMs < 1) throw new Error("Invalid gaze cooldown");
  }
  allow(playerId:string): boolean {
    const time=this.now();
    const last=this.sentAt.get(playerId);
    if(last!==undefined && time-last < this.cooldownMs) return false;
    this.sentAt.delete(playerId);
    this.sentAt.set(playerId,time);
    if(this.sentAt.size>2048) {
      // Keep memory bounded after a high churn of temporary players.
      for(const [key,t] of this.sentAt) {
        if(time-t>this.cooldownMs*2) this.sentAt.delete(key);
      }
      while(this.sentAt.size>2048) {
        const first=this.sentAt.keys().next().value;
        if(first===undefined) break;
        this.sentAt.delete(first);
      }
    }
    return true;
  }
}
