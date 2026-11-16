export interface CharacterDefinition {
  id: string;
  name: string;
  franchise: string;
  modelUrl: string;
  hasRealGLB: boolean;
  color: string;
}

export const CHARACTER_REGISTRY: CharacterDefinition[] = [
  { id: "el_zorro", name: "Don Renzo 'El Zorro'", franchise: "Liar's Truco", modelUrl: "/models/el_zorro_v3.glb", hasRealGLB: true, color: "#d97706" },
  { id: "seated_player", name: "Jugador Criollo", franchise: "Truco 3D", modelUrl: "/models/seated_player.glb", hasRealGLB: true, color: "#2563eb" },
  { id: "goku", name: "Goku", franchise: "Dragon Ball Z", modelUrl: "/models/goku.glb", hasRealGLB: true, color: "#ea580c" },
  { id: "mario", name: "Super Mario", franchise: "Super Mario", modelUrl: "/models/mario.glb", hasRealGLB: false, color: "#dc2626" },
  { id: "beerus", name: "Bills / Beerus", franchise: "Dragon Ball Super", modelUrl: "/models/beerus.glb", hasRealGLB: false, color: "#9333ea" },
  { id: "freezer", name: "Freezer", franchise: "Dragon Ball Z", modelUrl: "/models/frieza.glb", hasRealGLB: false, color: "#7e22ce" },
  { id: "vegeta", name: "Vegeta", franchise: "Dragon Ball Z", modelUrl: "/models/vegeta.glb", hasRealGLB: false, color: "#1d4ed8" },
  { id: "sonic", name: "Sonic The Hedgehog", franchise: "Sega", modelUrl: "/models/sonic.glb", hasRealGLB: true, color: "#0284c7" },
  { id: "spiderman", name: "Spider-Man", franchise: "Marvel", modelUrl: "/models/spiderman.glb", hasRealGLB: true, color: "#e11d48" },
  { id: "pikachu", name: "Pikachu", franchise: "Pokemon", modelUrl: "/models/pikachu.glb", hasRealGLB: true, color: "#eab308" },
  { id: "kratos", name: "Kratos", franchise: "God of War", modelUrl: "/models/kratos.glb", hasRealGLB: true, color: "#b91c1c" },
  { id: "master_chief", name: "Master Chief", franchise: "Halo", modelUrl: "/models/master_chief.glb", hasRealGLB: true, color: "#15803d" },
  { id: "robot", name: "Robot Expressive", franchise: "Sci-Fi", modelUrl: "/models/robot.glb", hasRealGLB: true, color: "#06b6d4" },
  { id: "luigi", name: "Luigi", franchise: "Super Mario", modelUrl: "/models/luigi.glb", hasRealGLB: false, color: "#16a34a" },
  { id: "bowser", name: "Bowser", franchise: "Super Mario", modelUrl: "/models/bowser.glb", hasRealGLB: false, color: "#ca8a04" },
  { id: "donkey_kong", name: "Donkey Kong", franchise: "Nintendo", modelUrl: "/models/donkey_kong.glb", hasRealGLB: false, color: "#78350f" },
  { id: "luffy", name: "Monkey D. Luffy", franchise: "One Piece", modelUrl: "/models/luffy.glb", hasRealGLB: false, color: "#ef4444" },
  { id: "naruto", name: "Naruto Uzumaki", franchise: "Naruto", modelUrl: "/models/naruto.glb", hasRealGLB: false, color: "#f97316" },
  { id: "sasuke", name: "Sasuke Uchiha", franchise: "Naruto", modelUrl: "/models/sasuke.glb", hasRealGLB: false, color: "#4338ca" },
  { id: "charizard", name: "Charizard", franchise: "Pokemon", modelUrl: "/models/charizard.glb", hasRealGLB: false, color: "#ea580c" },
  { id: "shrek", name: "Shrek", franchise: "DreamWorks", modelUrl: "/models/shrek.glb", hasRealGLB: false, color: "#65a30d" },
  { id: "batman", name: "Batman", franchise: "DC Comics", modelUrl: "/models/batman.glb", hasRealGLB: false, color: "#334155" }
];
