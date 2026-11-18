#!/usr/bin/env python3
"""
Script automatizado para descargar y recortar los 20 audios MP3 oficiales
de las cartas de Truco Memes Argentos usando yt-dlp y ffmpeg.

Requisitos previos:
    pip install yt-dlp
    (y tener ffmpeg instalado en el sistema)

Uso:
    python descargar_audios_truco.py
"""

import os
import shutil
import subprocess
import sys

AUDIO_TRACKS = [
    # Espadas
    {
        "card": "1 de Espada - Lionel Messi",
        "file": "espadas_01_messi_anda_pa_alla.mp3",
        "url": "https://www.youtube.com/watch?v=DqwxvNdmrKQ",
        "start": "00:00:00",
        "duration": "4"
    },
    {
        "card": "7 de Espada - Alberto Samid",
        "file": "espadas_07_samid_arrepentir.mp3",
        "url": "https://www.youtube.com/watch?v=ZCgXu11x6U4",
        "start": "00:00:00",
        "duration": "3"
    },
    {
        "card": "3 de Espada - La Chabona",
        "file": "espadas_03_chabona_inocente.mp3",
        "url": "https://www.youtube.com/watch?v=cNEiIxWizOM",
        "start": "00:00:03",
        "duration": "5"
    },
    {
        "card": "12 de Espada - Moria Casán",
        "file": "espadas_12_moria_si_queres_llorar.mp3",
        "url": "https://www.youtube.com/watch?v=Mzkc4yAFslI",
        "start": "00:00:00",
        "duration": "3"
    },
    {
        "card": "11 de Espada - El Bananero",
        "file": "espadas_11_bananero_sape.mp3",
        "url": "https://www.youtube.com/watch?v=epSDSFb-8Y4",
        "start": "00:00:01",
        "duration": "3"
    },

    # Bastos
    {
        "card": "1 de Basto - El Inspector",
        "file": "bastos_01_inspector_atiendo_boludos.mp3",
        "url": "https://www.youtube.com/watch?v=i5Vdl_unhHQ",
        "start": "00:00:08",
        "duration": "5"
    },
    {
        "card": "7 de Basto - Mauro Viale",
        "file": "bastos_07_mauro_viale_barbaridad.mp3",
        "url": "https://www.youtube.com/watch?v=3iC-d-jE_gA",
        "start": "00:00:15",
        "duration": "5"
    },
    {
        "card": "3 de Basto - El Tano Pasman",
        "file": "bastos_03_tano_pasman_estamos_en_la_b.mp3",
        "url": "https://www.youtube.com/watch?v=UOuISWjawMI",
        "start": "00:00:01",
        "duration": "5"
    },
    {
        "card": "12 de Basto - El Viejo Inimputable",
        "file": "bastos_12_viejo_inimputable_en_10_dias_salis.mp3",
        "url": "https://www.youtube.com/watch?v=zcasomU6Ios",
        "start": "00:00:42",
        "duration": "6"
    },
    {
        "card": "2 de Basto - Christian de Lugano",
        "file": "bastos_02_christian_lugano_logi.mp3",
        "url": "https://www.youtube.com/watch?v=OaDHHxTC_SY",
        "start": "00:00:05",
        "duration": "5"
    },

    # Oros
    {
        "card": "1 de Oro - Ricardo Fort",
        "file": "oros_01_ricardo_fort_basta_chicos.mp3",
        "url": "https://www.youtube.com/watch?v=sYUbEBA1fEw",
        "start": "00:00:01",
        "duration": "4"
    },
    {
        "card": "7 de Oro - Tomás Holder",
        "file": "oros_07_tomas_holder_200g_proteina.mp3",
        "url": "https://www.youtube.com/watch?v=BRLcdSNs3mI",
        "start": "00:00:12",
        "duration": "4"
    },
    {
        "card": "3 de Oro - Alex Caniggia",
        "file": "oros_03_alex_caniggia_high_society.mp3",
        "url": "https://www.youtube.com/watch?v=eevWzooC-tc",
        "start": "00:01:20",
        "duration": "4"
    },
    {
        "card": "12 de Oro - El Arbolito",
        "file": "oros_12_arbolito_cambio_dolar.mp3",
        "url": "https://www.youtube.com/watch?v=i5Vdl_unhHQ",
        "start": "00:00:02",
        "duration": "3"
    },
    {
        "card": "10 de Oro - Zulma Lobato",
        "file": "oros_10_zulma_lobato_maipo_no_paro.mp3",
        "url": "https://www.youtube.com/watch?v=XkOGIAVVDg8",
        "start": "00:00:10",
        "duration": "4"
    },

    # Copas
    {
        "card": "1 de Copa - Coco Basile",
        "file": "copas_01_coco_basile_elisir_blue_label.mp3",
        "url": "https://www.youtube.com/watch?v=LiZIKRgYXxU",
        "start": "00:00:12",
        "duration": "7"
    },
    {
        "card": "7 de Copa - El Pity Álvarez",
        "file": "copas_07_pity_alvarez_esta_saliendo_el_sol.mp3",
        "url": "https://www.youtube.com/watch?v=yVvUvl7sbo8",
        "start": "00:00:35",
        "duration": "7"
    },
    {
        "card": "3 de Copa - Guillermo Francella",
        "file": "copas_03_francella_hermosa_manana.mp3",
        "url": "https://www.youtube.com/watch?v=CobftwQeLo4",
        "start": "00:00:00",
        "duration": "4"
    },
    {
        "card": "12 de Copa - Diego Maradona",
        "file": "copas_12_maradona_la_pelota_no_se_mancha.mp3",
        "url": "https://www.youtube.com/watch?v=Q8RvuFyDMog",
        "start": "00:01:35",
        "duration": "8"
    },
    {
        "card": "10 de Copa - L-Gante",
        "file": "copas_10_lgante_keloke_cumbia_420.mp3",
        "url": "https://www.youtube.com/watch?v=7gts7I6SeS0",
        "start": "00:00:01",
        "duration": "4"
    }
]

def get_ytdlp_cmd():
    if shutil.which("yt-dlp"):
        return ["yt-dlp"]
    return [sys.executable, "-m", "yt_dlp"]

def main():
    out_dir = "audios_mp3"
    os.makedirs(out_dir, exist_ok=True)
    print(f"Descargando y recortando los 20 audios en la carpeta '{out_dir}/'...")

    base_ytdlp = get_ytdlp_cmd()

    for i, track in enumerate(AUDIO_TRACKS, start=1):
        out_path = os.path.join(out_dir, track["file"])
        temp_audio = os.path.join(out_dir, f"temp_{i}.mp3")
        
        print(f"[{i}/20] Procesando: {track['card']} -> {track['file']}")
        
        # 1. Descargar audio con yt-dlp
        dl_cmd = base_ytdlp + [
            "--no-playlist",
            "-x",
            "--audio-format", "mp3",
            "--audio-quality", "0",
            "-o", temp_audio,
            track["url"]
        ]
        
        # 2. Recortar segmento exacto con ffmpeg
        trim_cmd = [
            "ffmpeg",
            "-y",
            "-ss", track["start"],
            "-i", temp_audio,
            "-t", track["duration"],
            "-c:a", "libmp3lame",
            "-b:a", "192k",
            out_path
        ]
        
        try:
            res_dl = subprocess.run(dl_cmd, check=True, capture_output=True, text=True)
            res_trim = subprocess.run(trim_cmd, check=True, capture_output=True, text=True)
            print(f"    OK -> {out_path}")
        except subprocess.CalledProcessError as e:
            err_msg = e.stderr.strip() if e.stderr else str(e)
            # Shorten long yt-dlp error traces
            lines = [l for l in err_msg.splitlines() if "ERROR:" in l or "Error" in l]
            detail = " | ".join(lines) if lines else err_msg[-200:]
            print(f"    Error al procesar {track['file']}: {detail}")
        except Exception as e:
            print(f"    Error al procesar {track['file']}: {e}")
        finally:
            if os.path.exists(temp_audio):
                try:
                    os.remove(temp_audio)
                except OSError:
                    pass

    print("\nProceso finalizado. Audios listos para integrar en tu proyecto R3F.")

if __name__ == "__main__":
    main()
