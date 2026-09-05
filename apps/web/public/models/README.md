# 3D Character Models for Liar's Truco
Directory: `apps/web/public/models/`

Place your `.glb` (glTF 2.0 binary) 3D character models here. The game dynamically detects and loads them automatically! If a model file is missing, the game seamlessly falls back to the high-definition procedural humanoid rig with full facial señas.

## Supported Model Naming
The game automatically looks for files matching:
- `/models/frieza.glb` (Freezer)
- `/models/goku.glb` (Goku)
- `/models/mario.glb` (Super Mario)
- `/models/beerus.glb` (Bills / Beerus)

## Top 20 Recommended Popular Characters for Liar's Truco
1. **Freezer (Dragon Ball Z)** - `/models/frieza.glb`
2. **Goku (Dragon Ball Z)** - `/models/goku.glb`
3. **Super Mario (Nintendo)** - `/models/mario.glb`
4. **Bills / Beerus (Dragon Ball Super)** - `/models/beerus.glb`
5. **Vegeta (Dragon Ball Z)** - `/models/vegeta.glb`
6. **Luigi (Nintendo)** - `/models/luigi.glb`
7. **Bowser (Nintendo)** - `/models/bowser.glb`
8. **Sonic (Sega)** - `/models/sonic.glb`
9. **Donkey Kong (Nintendo)** - `/models/donkey_kong.glb`
10. **Luffy (One Piece)** - `/models/luffy.glb`
11. **Naruto (Naruto Shippuden)** - `/models/naruto.glb`
12. **Sasuke (Naruto Shippuden)** - `/models/sasuke.glb`
13. **Pikachu (Pokemon)** - `/models/pikachu.glb`
14. **Charizard (Pokemon)** - `/models/charizard.glb`
15. **Kratos (God of War)** - `/models/kratos.glb`
16. **Master Chief (Halo)** - `/models/master_chief.glb`
17. **Shrek (DreamWorks)** - `/models/shrek.glb`
18. **Darth Vader (Star Wars)** - `/models/vader.glb`
19. **Spider-Man (Marvel)** - `/models/spiderman.glb`
20. **Batman (DC Comics)** - `/models/batman.glb`

## 3D Model Technical Specifications
- Format: `.glb`
- Polycount: 10,000 - 45,000 tris (optimized for 60 FPS WebGL)
- Skeleton/Rigging: Mixamo humanoid rig compatible. Head bone should be named `Head` or `cabeza` for gaze tracking.
- Origin: Ground level centered (Y=0 at feet or seat base).
