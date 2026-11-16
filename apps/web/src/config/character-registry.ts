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
    modelUrl: "/models/el_zorro_v3.glb",
    hasRealGLB: true,
    color: "#d97706"
  }
];
