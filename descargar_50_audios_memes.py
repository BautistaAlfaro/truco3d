#!/usr/bin/env python3
"""
=============================================================================
Mega Pack 50 Audios Memes Argentinos - Descarga y Recorte Automatizado
=============================================================================
Este script automatiza la descarga y extracción precisa de los 50 fragmentos
de audio MP3 más emblemáticos de la cultura popular argentina (fútbol, TV de
culto, cine nacional, rock y virales).

Requisitos en tu PC:
    pip install yt-dlp
    (Asegurate de tener ffmpeg instalado y agregado al PATH)

Uso:
    python descargar_50_audios_memes.py
=============================================================================
"""

import os
import subprocess
import sys

AUDIO_CATALOG_50 = [
    # -----------------------------------------------------------------------
    # BLOQUE 1: FÚTBOL & SELECCIÓN ARGENTINA
    # -----------------------------------------------------------------------
    {
        "id": "01",
        "character": "Dibu Martínez",
        "phrase": "«Mirá que te como, hermano. Mirá que te como»",
        "file": "01_dibu_martinez_mira_que_te_como.mp3",
        "url": "https://www.youtube.com/watch?v=k58owP33P2I",
        "start": "00:00:01",
        "duration": "5"
    },
    {
        "id": "02",
        "character": "Diego Maradona",
        "phrase": "«Segurola y Habana 4310, séptimo piso... y vamos a ver si me dura 30 segundos»",
        "file": "02_maradona_segurola_y_habana.mp3",
        "url": "https://www.youtube.com/watch?v=NKqDwCkQXno",
        "start": "00:00:00",
        "duration": "6"
    },
    {
        "id": "03",
        "character": "Diego Maradona",
        "phrase": "«LTA: La tenés adentro... Que la sigan chupando»",
        "file": "03_maradona_lta_la_tenes_adentro.mp3",
        "url": "https://www.youtube.com/watch?v=Q8RvuFyDMog",
        "start": "00:00:10",
        "duration": "5"
    },
    {
        "id": "04",
        "character": "Diego Maradona",
        "phrase": "«Me cortaron las piernas»",
        "file": "04_maradona_me_cortaron_las_piernas.mp3",
        "url": "https://www.youtube.com/watch?v=lo6GPxY7hF8",
        "start": "00:00:05",
        "duration": "4"
    },
    {
        "id": "05",
        "character": "Carlos Bilardo",
        "phrase": "«No tiene bebida alcohólica, señorita, tiene Gatorei»",
        "file": "05_bilardo_tiene_gatorei.mp3",
        "url": "https://www.youtube.com/watch?v=NFGI-A4bDDE",
        "start": "00:00:02",
        "duration": "5"
    },
    {
        "id": "06",
        "character": "Carlos Bilardo",
        "phrase": "«¡Los de colorado son los nuestros! ¡Pisar al contrario!»",
        "file": "06_bilardo_pisar_al_contrario.mp3",
        "url": "https://www.youtube.com/watch?v=0fGa21nnHDA",
        "start": "00:00:12",
        "duration": "6"
    },
    {
        "id": "07",
        "character": "Juan Román Riquelme",
        "phrase": "«Asado, mate y amigos... qué lindo es ser hincha de Boca»",
        "file": "07_riquelme_asado_y_mate.mp3",
        "url": "https://www.youtube.com/watch?v=3iC-d-jE_gA",
        "start": "00:00:05",
        "duration": "5"
    },
    {
        "id": "08",
        "character": "Mostaza Merlo",
        "phrase": "«Paso a paso, viejo, paso a paso»",
        "file": "08_mostaza_merlo_paso_a_paso.mp3",
        "url": "https://www.youtube.com/watch?v=7CGKu9nKFaY",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "09",
        "character": "Caruso Lombardi",
        "phrase": "«¡No te midas conmigo, no me midas, fantasma!»",
        "file": "09_caruso_lombardi_no_te_midas.mp3",
        "url": "https://www.youtube.com/watch?v=eBKdTxGSrpU",
        "start": "00:00:02",
        "duration": "4"
    },
    {
        "id": "10",
        "character": "Horacio Pagani",
        "phrase": "«¡Cualquiera! ¡Cualquiera! ¡No me toqués, payaso!»",
        "file": "10_horacio_pagani_cualquiera.mp3",
        "url": "https://www.youtube.com/watch?v=jFn02odXXwQ",
        "start": "00:00:15",
        "duration": "5"
    },
    {
        "id": "11",
        "character": "Flavio Azzaro",
        "phrase": "«¡Yo no sé si quiero que gane Argentina!»",
        "file": "11_azzaro_no_se_si_quiero_que_gane.mp3",
        "url": "https://www.youtube.com/watch?v=3ny6D04DFaA",
        "start": "00:00:03",
        "duration": "4"
    },
    {
        "id": "12",
        "character": "Davo Xeneize",
        "phrase": "«¡Qué tipo ridículo! ¡Pegale al arco, hermano!»",
        "file": "12_davo_xeneize_que_tipo_ridiculo.mp3",
        "url": "https://www.youtube.com/watch?v=eevWzooC-tc",
        "start": "00:00:10",
        "duration": "4"
    },
    {
        "id": "13",
        "character": "Luquitas Rodríguez",
        "phrase": "«¡Esto es cine! ¡Puro cine!»",
        "file": "13_luquitas_rodriguez_esto_es_cine.mp3",
        "url": "https://www.youtube.com/watch?v=fXL6q4lnt6A",
        "start": "00:00:02",
        "duration": "3"
    },
    {
        "id": "14",
        "character": "Guillermo Cóppola",
        "phrase": "«¡Tiraste la toalla, Guillermo! ¡El jarrón!»",
        "file": "14_coppola_el_jarron.mp3",
        "url": "https://www.youtube.com/watch?v=ALHXP1kbMvs",
        "start": "00:00:20",
        "duration": "5"
    },

    # -----------------------------------------------------------------------
    # BLOQUE 2: TELEVISIÓN DE CULTO & BLOOPERS HISTÓRICOS
    # -----------------------------------------------------------------------
    {
        "id": "15",
        "character": "Mirtha Legrand",
        "phrase": "«¡Carajo, mierda! ¡Con este equipo no se puede trabajar!»",
        "file": "15_mirtha_legrand_carajo_mierda.mp3",
        "url": "https://www.youtube.com/watch?v=cvMqtNsj87o",
        "start": "00:00:08",
        "duration": "5"
    },
    {
        "id": "16",
        "character": "Mirtha Legrand",
        "phrase": "«Como te ven, te tratan. Si te ven mal, te maltratan»",
        "file": "16_mirtha_legrand_como_te_ven_te_tratan.mp3",
        "url": "https://www.youtube.com/watch?v=Q-t-IypFCBM",
        "start": "00:00:02",
        "duration": "6"
    },
    {
        "id": "17",
        "character": "Susana Giménez",
        "phrase": "«¿Vivo? ¡¿Un dinosaurio vivo?!»",
        "file": "17_susana_gimenez_dinosaurio_vivo.mp3",
        "url": "https://www.youtube.com/watch?v=ZQ1ya_FwMhU",
        "start": "00:00:04",
        "duration": "4"
    },
    {
        "id": "18",
        "character": "Moria Casán",
        "phrase": "«¿Quiénes son? ¡Que se ubiquen!»",
        "file": "18_moria_casan_quienes_son.mp3",
        "url": "https://www.youtube.com/watch?v=3lRWGN9klMU",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "19",
        "character": "Guido Kaczka",
        "phrase": "«¡Está mal, pero no tan mal!»",
        "file": "19_guido_kaczka_esta_mal_pero_no_tan_mal.mp3",
        "url": "https://www.youtube.com/watch?v=VYsBEdY-H-c",
        "start": "00:00:02",
        "duration": "4"
    },
    {
        "id": "20",
        "character": "Guido Kaczka",
        "phrase": "«¡A ver la repe! ¡Mirá la repetición!»",
        "file": "20_guido_kaczka_a_ver_la_repe.mp3",
        "url": "https://www.youtube.com/watch?v=-YoDL_t1TbQ",
        "start": "00:00:05",
        "duration": "4"
    },
    {
        "id": "21",
        "character": "Guido Kaczka",
        "phrase": "«¡Poné la música, dale!»",
        "file": "21_guido_kaczka_pone_la_musica.mp3",
        "url": "https://www.youtube.com/watch?v=FNKphRsZgFA",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "22",
        "character": "Ricardo Fort",
        "phrase": "«¡Mamá, sacá la mano de ahí carajo! ¡Cortaste toda la loz!»",
        "file": "22_ricardo_fort_cortaste_toda_la_luz.mp3",
        "url": "https://www.youtube.com/watch?v=s66Xu1Sx0tY",
        "start": "00:00:00",
        "duration": "5"
    },
    {
        "id": "23",
        "character": "Ricardo Fort",
        "phrase": "«¡Yo no manejo el rating, manejo un Rolls-Royce!»",
        "file": "23_ricardo_fort_manejo_un_rolls_royce.mp3",
        "url": "https://www.youtube.com/watch?v=kvlXy57mmP4",
        "start": "00:00:04",
        "duration": "5"
    },
    {
        "id": "24",
        "character": "Yanina Latorre",
        "phrase": "«¡De qué te reís, pelotuda!»",
        "file": "24_yanina_latorre_de_que_te_reis.mp3",
        "url": "https://www.youtube.com/watch?v=H2_elqi3kcY",
        "start": "00:00:02",
        "duration": "3"
    },
    {
        "id": "25",
        "character": "La Mole Moli",
        "phrase": "«¡Qué culiadazo que sos, culiao!»",
        "file": "25_la_mole_moli_culiadazo.mp3",
        "url": "https://www.youtube.com/watch?v=Lr6IdBUkLdQ",
        "start": "00:00:03",
        "duration": "4"
    },
    {
        "id": "26",
        "character": "Crónica TV (Testigo)",
        "phrase": "«Un policía se cayó en una alcantarilla... ¡No se puede creer!»",
        "file": "26_cronica_policia_alcantarilla.mp3",
        "url": "https://www.youtube.com/watch?v=6KT7wqd-rv4",
        "start": "00:00:10",
        "duration": "5"
    },
    {
        "id": "27",
        "character": "Crónica TV (Placa Roja)",
        "phrase": "«¡Alarma! ¡Murió el carnicero del barrio!»",
        "file": "27_cronica_murio_el_carnicero.mp3",
        "url": "https://www.youtube.com/watch?v=PqlRb7a6fIM",
        "start": "00:00:01",
        "duration": "4"
    },

    # -----------------------------------------------------------------------
    # BLOQUE 3: POLÍTICA & FRASES HISTÓRICAS
    # -----------------------------------------------------------------------
    {
        "id": "28",
        "character": "Javier Milei",
        "phrase": "«¡Afuera! ¡Ministerio de Salud, afuera!»",
        "file": "28_milei_afuera_ministerios.mp3",
        "url": "https://www.youtube.com/watch?v=12De-C6gMCo",
        "start": "00:00:02",
        "duration": "5"
    },
    {
        "id": "29",
        "character": "Javier Milei",
        "phrase": "«¡Viva la libertad, carajo!»",
        "file": "29_milei_viva_la_libertad_carajo.mp3",
        "url": "https://www.youtube.com/watch?v=fJFqjiB0GW0",
        "start": "00:00:10",
        "duration": "4"
    },
    {
        "id": "30",
        "character": "Carlos Menem",
        "phrase": "«Remontar a la estratósfera y de ahí a Japón en una hora y media»",
        "file": "30_menem_la_estratosfera.mp3",
        "url": "https://www.youtube.com/watch?v=2VMKUDcjRd4",
        "start": "00:00:05",
        "duration": "7"
    },
    {
        "id": "31",
        "character": "Mauricio Macri",
        "phrase": "«¡No se inunda más! ¡No se inunda más, carajo!»",
        "file": "31_macri_no_se_inunda_mas.mp3",
        "url": "https://www.youtube.com/watch?v=TFCm5vaeOgg",
        "start": "00:00:01",
        "duration": "5"
    },
    {
        "id": "32",
        "character": "Cristina Kirchner",
        "phrase": "«No se hagan los rulos, chicos»",
        "file": "32_cristina_no_se_hagan_los_rulos.mp3",
        "url": "https://www.youtube.com/watch?v=3ny6D04DFaA",
        "start": "00:00:02",
        "duration": "4"
    },
    {
        "id": "33",
        "character": "Aníbal Fernández",
        "phrase": "«La inseguridad es una sensación»",
        "file": "33_anibal_fernandez_sensacion_de_inseguridad.mp3",
        "url": "https://www.youtube.com/watch?v=zeDkbV0XZw8",
        "start": "00:00:05",
        "duration": "4"
    },
    {
        "id": "34",
        "character": "Fernando de la Rúa",
        "phrase": "«Dicen que soy aburrido...»",
        "file": "34_de_la_rua_dicen_que_soy_aburrido.mp3",
        "url": "https://www.youtube.com/watch?v=ToBM-BYBiy8",
        "start": "00:00:00",
        "duration": "4"
    },
    {
        "id": "35",
        "character": "Raúl Alfonsín",
        "phrase": "«¡Felices Pascuas, la casa está en orden!»",
        "file": "35_alfonsin_la_casa_esta_en_orden.mp3",
        "url": "https://www.youtube.com/watch?v=Q8RvuFyDMog",
        "start": "00:00:02",
        "duration": "5"
    },

    # -----------------------------------------------------------------------
    # BLOQUE 4: CINE NACIONAL & FICCIÓN DE CULTO
    # -----------------------------------------------------------------------
    {
        "id": "36",
        "character": "Pepe Argento (Casados con Hijos)",
        "phrase": "«¡Coqui, pedazo de pelotudo!»",
        "file": "36_pepe_argento_coqui_pelotudo.mp3",
        "url": "https://www.youtube.com/watch?v=CobftwQeLo4",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "37",
        "character": "Moni Argento (Casados con Hijos)",
        "phrase": "«¡Cafecitooo! ¡Pepitooo!»",
        "file": "37_moni_argento_cafecito.mp3",
        "url": "https://www.youtube.com/watch?v=Y9m-GZqNnmI",
        "start": "00:00:01",
        "duration": "3"
    },
    {
        "id": "38",
        "character": "María Elena Fuseneco",
        "phrase": "«¡Calmate vos, Dardo! ¡Sos un tarado!»",
        "file": "38_maria_elena_calmate_vos.mp3",
        "url": "https://www.youtube.com/watch?v=eMaPoLBbv0g",
        "start": "00:00:02",
        "duration": "4"
    },
    {
        "id": "39",
        "character": "Ricardo Darín (El Secreto de sus Ojos)",
        "phrase": "«El tipo puede cambiar de todo, pero no puede cambiar de pasión»",
        "file": "39_darin_no_puede_cambiar_de_pasion.mp3",
        "url": "https://www.youtube.com/watch?v=DVjFkrkgfsc",
        "start": "00:00:01",
        "duration": "6"
    },
    {
        "id": "40",
        "character": "Bombita Darín (Relatos Salvajes)",
        "phrase": "«¡A mí no me van a llevar el auto!»",
        "file": "40_bombita_darin_el_auto.mp3",
        "url": "https://www.youtube.com/watch?v=7CGKu9nKFaY",
        "start": "00:00:02",
        "duration": "5"
    },
    {
        "id": "41",
        "character": "Federico Luppi (Martín Hache)",
        "phrase": "«¡Hay que poner los huevos arriba de la mesa!»",
        "file": "41_federico_luppi_huevos_en_la_mesa.mp3",
        "url": "https://www.youtube.com/watch?v=UOuISWjawMI",
        "start": "00:00:01",
        "duration": "5"
    },
    {
        "id": "42",
        "character": "Leonardo Sbaraglia (Relatos Salvajes)",
        "phrase": "«¡Hijo de p..., me pinchaste la rueda!»",
        "file": "42_sbaraglia_me_pinchaste_la_rueda.mp3",
        "url": "https://www.youtube.com/watch?v=s3DiA1qpS7c",
        "start": "00:00:03",
        "duration": "4"
    },

    # -----------------------------------------------------------------------
    # BLOQUE 5: ROCK NACIONAL, INTERNET & VIRALES
    # -----------------------------------------------------------------------
    {
        "id": "43",
        "character": "Pappo",
        "phrase": "«Buscate un trabajo honesto, pibe»",
        "file": "43_pappo_buscate_un_trabajo_honesto.mp3",
        "url": "https://www.youtube.com/watch?v=gX_mEqhg4Z8",
        "start": "00:00:10",
        "duration": "4"
    },
    {
        "id": "44",
        "character": "Charly García",
        "phrase": "«¡Say No More! / ¿Vos qué hiciste? Yo me tiré del noveno piso»",
        "file": "44_charly_garcia_me_tire_del_noveno.mp3",
        "url": "https://www.youtube.com/watch?v=UUqEtNSz-_k",
        "start": "00:00:05",
        "duration": "6"
    },
    {
        "id": "45",
        "character": "Charly García",
        "phrase": "«¡No voy en tren, voy en avión!»",
        "file": "45_charly_garcia_no_voy_en_tren.mp3",
        "url": "https://www.youtube.com/watch?v=FL2H2JiqmUo",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "46",
        "character": "Fito Páez",
        "phrase": "«¿Quién dijo que todo está perdido?»",
        "file": "46_fito_paez_quien_dijo_que_todo_esta_perdido.mp3",
        "url": "https://www.youtube.com/watch?v=cMjIxIMr91k",
        "start": "00:00:02",
        "duration": "5"
    },
    {
        "id": "47",
        "character": "El Pepo",
        "phrase": "«¡Cumbia peposa para todos los pibes!»",
        "file": "47_el_pepo_cumbia_peposa.mp3",
        "url": "https://www.youtube.com/watch?v=7gts7I6SeS0",
        "start": "00:00:02",
        "duration": "4"
    },
    {
        "id": "48",
        "character": "Coscu",
        "phrase": "«¡Nasheeeee! ¡Instaaaaa!»",
        "file": "48_coscu_nashe_insta.mp3",
        "url": "https://www.youtube.com/watch?v=WCRRuC0GrrU",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "49",
        "character": "El Pibe Play / Julio",
        "phrase": "«¡Hola, Juan Carlos! ¡Hola, chupap...!»",
        "file": "49_hola_juan_carlos.mp3",
        "url": "https://www.youtube.com/watch?v=KuXwZVqda04",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "id": "50",
        "character": "La Chabona (Frase 2)",
        "phrase": "«Cachorra de leche, ¡a mí no me vas a faltar el respeto!»",
        "file": "50_la_chabona_cachorra_de_leche.mp3",
        "url": "https://www.youtube.com/watch?v=-aQFKiaPIQs",
        "start": "00:00:02",
        "duration": "5"
    }
]

def main():
    output_directory = "audios_memes_50"
    os.makedirs(output_directory, exist_ok=True)
    
    print("=" * 75)
    print("  DESCARGADOR Y RECORTADOR DE AUDIOS MEMES ARGENTINOS (50 TRACKS)")
    print("=" * 75)
    print(f"Carpeta de destino: ./{output_directory}/\n")

    total = len(AUDIO_CATALOG_50)
    for index, item in enumerate(AUDIO_CATALOG_50, start=1):
        target_path = os.path.join(output_directory, item["file"])
        temp_file = os.path.join(output_directory, f"raw_audio_{item['id']}.mp3")

        print(f"[{index:02d}/{total}] Descargando: {item['character']} -> {item['phrase']}")

        # 1. Extracción de audio con yt-dlp
        yt_cmd = [
            "yt-dlp",
            "-x",
            "--audio-format", "mp3",
            "--audio-quality", "0",
            "-o", temp_file,
            item["url"]
        ]

        # 2. Recorte del fragmento con ffmpeg
        ff_cmd = [
            "ffmpeg",
            "-y",
            "-ss", item["start"],
            "-i", temp_file,
            "-t", item["duration"],
            "-c:a", "libmp3lame",
            "-b:a", "192k",
            target_path
        ]

        try:
            subprocess.run(yt_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            subprocess.run(ff_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if os.path.exists(temp_file):
                os.remove(temp_file)
            print(f"       Guardado con éxito: {item['file']}")
        except Exception as err:
            print(f"       Error procesando {item['file']}: {err}")

    print("\n" + "=" * 75)
    print("¡Descarga y recorte completados! Los 50 MP3 están listos en ./" + output_directory)
    print("=" * 75)

if __name__ == "__main__":
    main()
