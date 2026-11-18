import numpy as np

# Let's verify POV 1, 2, 3, 4 positions and orientations
povs = {
    "POV1_ENTRANCE": {
        "pos": np.array([-2.20, 0.48, -3.10]),
        "look": np.array([2.00, 0.35, -3.85]),
        "fov": 62
    },
    "POV2_MENU_OVERVIEW": {
        "pos": np.array([-2.85, 2.55, 1.75]),
        "look": np.array([0.65, -0.15, -1.85]),
        "fov": 56
    },
    "POV3_TABLE_SEATED": {
        "pos": np.array([0.00, 0.38, 0.96]),
        "look": np.array([0.00, 0.02, -0.92]),
        "fov": 52
    },
    "POV4_TABLE_TACTICAL": {
        "pos": np.array([0.00, 1.10, 0.45]),
        "look": np.array([0.00, 0.00, -0.15]),
        "fov": 48
    }
}

for name, data in povs.items():
    dist = np.linalg.norm(data["pos"] - data["look"])
    print(f"{name}: pos={data['pos']}, look={data['look']}, dist={dist:.2f}m")
