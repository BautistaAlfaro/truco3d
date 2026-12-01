export interface CharacterDefinition {
  id: string;
  name: string;
  franchise: string;
  modelUrl: string;
  hasRealGLB: boolean;
  color: string;
}

export const CHARACTER_REGISTRY: CharacterDefinition[] = [
  {
    id: "el_zorro",
    name: "Don Renzo 'El Zorro'",
    franchise: "Liar's Truco",
    modelUrl: "/models/el_zorro_v4.glb",
    hasRealGLB: true,
    color: "#d97706"
  },
  {
    id: "el_chancho",
    name: "Don Carmelo 'El Chancho'",
    franchise: "Liar's Truco",
    modelUrl: "/models/el_chancho_v4.glb",
    hasRealGLB: true,
    color: "#9f4a3c"
  }
];
