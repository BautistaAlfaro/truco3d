export type MemeSituation =
  | "CARD_HIGH"
  | "CARD_LOW"
  | "TRUCO"
  | "ENVIDO"
  | "ROUND_END"
  | "ROULETTE";

export const MEME_COOLDOWN_MS = 18_000;

export const MEME_SITUATION_PROBABILITY: Record<MemeSituation, number> = {
  CARD_HIGH: 0.22,
  CARD_LOW: 0.16,
  TRUCO: 0.4,
  ENVIDO: 0.4,
  ROUND_END: 0.45,
  ROULETTE: 0.75
};

export const MEME_AUDIO_BANK: Record<MemeSituation, readonly string[]> = {
  CARD_HIGH: [
    "/audio/memes/bastos_01_inspector_atiendo_boludos.mp3",
    "/audio/memes/espadas_07_samid_arrepentir.mp3",
    "/audio/memes/oros_01_ricardo_fort_basta_chicos.mp3",
    "/audio/memes/copas_12_maradona_la_pelota_no_se_mancha.mp3",
    "/audio/memes/13_luquitas_rodriguez_esto_es_cine.mp3",
    "/audio/memes/bastos_07_mauro_viale_barbaridad.mp3"
  ],
  CARD_LOW: [
    "/audio/memes/19_guido_kaczka_esta_mal_pero_no_tan_mal.mp3",
    "/audio/memes/36_pepe_argento_coqui_pelotudo.mp3",
    "/audio/memes/bastos_03_tano_pasman_estamos_en_la_b.mp3",
    "/audio/memes/oros_10_zulma_lobato_maipo_no_paro.mp3",
    "/audio/memes/espadas_03_chabona_inocente.mp3",
    "/audio/memes/49_hola_juan_carlos.mp3"
  ],
  TRUCO: [
    "/sounds/andate_fernando/10_mato_y_truco.mp3",
    "/sounds/andate_fernando/11_quiero_vale_cuatro.mp3",
    "/sounds/andate_fernando/07_truco_aislado.mp3",
    "/audio/memes/41_federico_luppi_huevos_en_la_mesa.mp3",
    "/audio/memes/38_maria_elena_calmate_vos.mp3",
    "/audio/memes/28_milei_afuera_ministerios.mp3",
    "/audio/memes/48_coscu_nashe_insta.mp3"
  ],
  ENVIDO: [
    "/sounds/andate_fernando/06_falta_envido_aislado.mp3",
    "/sounds/andate_fernando/05_falta_envido_y_truco_full.mp3",
    "/sounds/andate_fernando/09_primero_juego_yo_flor.mp3",
    "/audio/memes/copas_01_coco_basile_elisir_blue_label.mp3",
    "/audio/memes/37_moni_argento_cafecito.mp3",
    "/audio/memes/oros_03_alex_caniggia_high_society.mp3",
    "/audio/memes/oros_12_arbolito_cambio_dolar.mp3"
  ],
  ROUND_END: [
    "/sounds/andate_fernando/12_ya_esta_ganamos.mp3",
    "/audio/memes/copas_03_francella_hermosa_manana.mp3",
    "/audio/memes/espadas_12_moria_si_queres_llorar.mp3",
    "/audio/memes/21_guido_kaczka_pone_la_musica.mp3",
    "/audio/memes/29_milei_viva_la_libertad_carajo.mp3",
    "/audio/memes/espadas_11_bananero_sape.mp3"
  ],
  ROULETTE: [
    "/sounds/andate_fernando/04_no_me_puedo_ir.mp3",
    "/sounds/andate_fernando/08_andate_fernando_remate.mp3",
    "/sounds/andate_fernando/02_fer_andate_amigo.mp3",
    "/sounds/andate_fernando/03_fer_andate_hermano.mp3",
    "/sounds/andate_fernando/01_tengo_una_banda_fer.mp3",
    "/audio/memes/bastos_12_viejo_inimputable_en_10_dias_salis.mp3",
    "/audio/memes/26_cronica_policia_alcantarilla.mp3",
    "/audio/memes/27_cronica_murio_el_carnicero.mp3"
  ]
};

export function classifyCardMemeSituation(cardId: string): "CARD_HIGH" | "CARD_LOW" | null {
  if (
    cardId === "1_espada" ||
    cardId === "1_basto" ||
    cardId === "7_espada" ||
    cardId === "7_oro"
  ) {
    return "CARD_HIGH";
  }
  if (cardId.startsWith("4_")) {
    return "CARD_LOW";
  }
  return null;
}

export function pickCasualMemeAudio(
  situation: MemeSituation,
  nowMs: number,
  lastPlayedMs: number,
  rng: () => number = Math.random
): string | null {
  if (lastPlayedMs > 0 && nowMs - lastPlayedMs < MEME_COOLDOWN_MS) {
    return null;
  }
  const prob = MEME_SITUATION_PROBABILITY[situation];
  if (rng() > prob) {
    return null;
  }
  const pool = MEME_AUDIO_BANK[situation];
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return pool[idx];
}
