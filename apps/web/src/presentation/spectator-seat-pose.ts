import { InvitedSpectatorSeat } from "@liars-truco/shared";
export function spectatorSeatPose(seat: InvitedSpectatorSeat, mode: "1V1"|"2V2") {
  const sector=mode==="1V1" ? (seat.hostSeat===0?0:2) : seat.hostSeat;
  const directions=[[0,1],[1,0],[0,-1],[-1,0]] as const;
  const [x,z]=directions[sector] ?? directions[0];
  const offset=(seat.slot-1)*0.52;
  return {position:[x*1.95+z*offset,0.55,z*1.95-x*offset] as [number,number,number],lookAt:[0,0.12,0] as [number,number,number],fov:52};
}
