#!/usr/bin/env python3
"""Build the Nairobi desk voxel diorama and export design/nairobi-desk.glb.

Run:
    blender --background --python design/build_nairobi_desk.py

Requires Blender 3.4+ (5.3 on this machine). Node names and vertex-colour
layers match src/features/diorama/prepare-campfire-scene.ts.
"""

from __future__ import annotations

import math
import random
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# Units and island
# ---------------------------------------------------------------------------

VOXEL = 0.05
ISLAND = 96
DIRT_HEIGHT = 20
GROUND_Z = DIRT_HEIGHT
FPS = 24
SMOKE_COUNT = 24
SPARK_COUNT = 12
RNG = random.Random(2026)

SCRIPT_DIR = Path(__file__).resolve().parent
OUT_PATH = SCRIPT_DIR / "nairobi-desk.glb"

# Blender Z-up → glTF Y-up on export. Camera matches his seat so the walls
# still land on island.min.x and island.min.z.
CAMERA_LOCATION = (15.151535, -18.614416, 20.673697)

# ---------------------------------------------------------------------------
# Palette (linear-ish RGB)
# ---------------------------------------------------------------------------

P = {
    "grass": (0.18, 0.32, 0.16),
    "grass_dark": (0.12, 0.24, 0.12),
    "dirt": (0.45, 0.28, 0.16),
    "dirt_dark": (0.32, 0.18, 0.10),
    "stone": (0.28, 0.26, 0.24),
    "wood": (0.40, 0.26, 0.14),
    "wood_dark": (0.28, 0.16, 0.08),
    "skin": (0.38, 0.22, 0.14),
    "skin_shadow": (0.28, 0.15, 0.10),
    "jacket": (0.12, 0.18, 0.32),
    "shirt": (0.85, 0.86, 0.88),
    "hair": (0.08, 0.06, 0.05),
    "pants": (0.12, 0.12, 0.14),
    "shoes": (0.10, 0.09, 0.08),
    "chair": (0.16, 0.16, 0.18),
    "acacia_trunk": (0.35, 0.28, 0.18),
    "acacia_leaf": (0.22, 0.38, 0.16),
    "acacia_leaf_dark": (0.14, 0.26, 0.12),
    "kicc": (0.82, 0.75, 0.62),
    "kicc_dark": (0.62, 0.55, 0.44),
    "kicc_crown": (0.55, 0.32, 0.22),
    "building": (0.22, 0.24, 0.28),
    "building_dark": (0.16, 0.17, 0.20),
    "window": (0.95, 0.78, 0.40),
    "jiko": (0.18, 0.16, 0.14),
    "jiko_rim": (0.28, 0.24, 0.20),
    "ember": (1.00, 0.45, 0.12),
    "ember_hot": (1.00, 0.72, 0.22),
    "kettle": (0.86, 0.88, 0.90),
    "kettle_dark": (0.58, 0.60, 0.64),
    "lantern_body": (0.25, 0.22, 0.18),
    "lantern_glass": (1.00, 0.85, 0.45),
    "backpack": (0.15, 0.35, 0.38),
    "backpack_dark": (0.10, 0.24, 0.26),
    "mailbox": (0.75, 0.18, 0.16),
    "mailbox_dark": (0.50, 0.12, 0.10),
    "flag": (0.90, 0.78, 0.20),
    "phone": (0.10, 0.12, 0.16),
    "screen": (0.35, 0.55, 0.95),
    "stand": (0.22, 0.18, 0.14),
    "laptop": (0.18, 0.20, 0.22),
    "laptop_screen": (0.40, 0.85, 0.80),
    "paper": (0.90, 0.88, 0.80),
    "notebook": (0.20, 0.35, 0.55),
    "mug": (0.86, 0.82, 0.74),
    "chai": (0.42, 0.24, 0.12),
    "smoke": (0.55, 0.55, 0.58),
    "spark": (1.00, 0.72, 0.28),
}

FACE_DIRS = (
    (1, 0, 0),
    (-1, 0, 0),
    (0, 1, 0),
    (0, -1, 0),
    (0, 0, 1),
    (0, 0, -1),
)

# Quad corners in 0/1 local space, winding so the normal faces outward.
FACE_QUADS = {
    (1, 0, 0): ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)),
    (-1, 0, 0): ((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)),
    (0, 1, 0): ((0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)),
    (0, -1, 0): ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)),
    (0, 0, 1): ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)),
    (0, 0, -1): ((0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)),
}


def island_origin_xy():
    return ISLAND / 2.0, ISLAND / 2.0


def voxel_to_world(ix: float, iy: float, iz: float) -> tuple[float, float, float]:
    ox, oy = island_origin_xy()
    return ((ix - ox) * VOXEL, (iy - oy) * VOXEL, iz * VOXEL)


def world_to_voxel(x: float, y: float, z: float) -> tuple[int, int, int]:
    ox, oy = island_origin_xy()
    return (int(round(x / VOXEL + ox)), int(round(y / VOXEL + oy)), int(round(z / VOXEL)))


# ---------------------------------------------------------------------------
# Voxel store
# ---------------------------------------------------------------------------

class Voxels:
    def __init__(self) -> None:
        self.cells: dict[str, dict[tuple[int, int, int], tuple[float, float, float]]] = defaultdict(dict)

    def fill(
        self,
        name: str,
        x: int,
        y: int,
        z: int,
        sx: int,
        sy: int,
        sz: int,
        color: tuple[float, float, float],
    ) -> None:
        cells = self.cells[name]
        for ix in range(x, x + sx):
            for iy in range(y, y + sy):
                for iz in range(z, z + sz):
                    cells[(ix, iy, iz)] = color

    def set(self, name: str, x: int, y: int, z: int, color: tuple[float, float, float]) -> None:
        self.cells[name][(x, y, z)] = color

    def fill_disk(
        self,
        name: str,
        cx: int,
        cy: int,
        z: int,
        radius: float,
        height: int,
        color: tuple[float, float, float],
        hollow: float | None = None,
    ) -> None:
        r2 = radius * radius
        h2 = (hollow * hollow) if hollow is not None else -1.0
        ir = int(math.ceil(radius))
        for ix in range(cx - ir, cx + ir + 1):
            for iy in range(cy - ir, cy + ir + 1):
                dx = ix + 0.5 - cx
                dy = iy + 0.5 - cy
                d2 = dx * dx + dy * dy
                if d2 <= r2 and d2 >= h2:
                    for iz in range(z, z + height):
                        self.cells[name][(ix, iy, iz)] = color


# ---------------------------------------------------------------------------
# Lighting bake
# ---------------------------------------------------------------------------

MOON_DIR = Vector((0.35, 0.55, 0.76)).normalized()
MOON_COLOR = Vector((0.22, 0.28, 0.48))
AMBIENT = Vector((0.07, 0.08, 0.12))
FIRE_COLOR = Vector((1.0, 0.38, 0.08))
LANTERN_COLOR = Vector((1.0, 0.72, 0.28))


def _clamp_vec(v: Vector) -> tuple[float, float, float, float]:
    return (max(0.0, min(1.0, v.x)), max(0.0, min(1.0, v.y)), max(0.0, min(1.0, v.z)), 1.0)


def bake_at(
    world: Vector,
    normal: Vector,
    fire_pos: Vector,
    lantern_pos: Vector,
) -> tuple[tuple[float, float, float, float], tuple[float, float, float, float], tuple[float, float, float, float]]:
    n_dot_moon = max(0.0, normal.dot(MOON_DIR))
    base = AMBIENT + MOON_COLOR * (0.35 + 0.65 * n_dot_moon)

    to_fire = fire_pos - world
    fire_dist = max(0.15, to_fire.length)
    fire_dir = to_fire.normalized()
    fire_n = max(0.15, normal.dot(fire_dir))
    fire_att = 1.0 / (1.0 + (fire_dist * fire_dist) / 2.8)
    fire = FIRE_COLOR * fire_n * fire_att * 1.15

    to_lantern = lantern_pos - world
    lan_dist = max(0.12, to_lantern.length)
    lan_dir = to_lantern.normalized()
    lan_n = max(0.12, normal.dot(lan_dir))
    lan_att = 1.0 / (1.0 + (lan_dist * lan_dist) / 1.6)
    lantern = LANTERN_COLOR * lan_n * lan_att * 0.95

    return _clamp_vec(base), _clamp_vec(fire), _clamp_vec(lantern)


# ---------------------------------------------------------------------------
# Mesh build
# ---------------------------------------------------------------------------

def build_mesh(
    name: str,
    cells: dict[tuple[int, int, int], tuple[float, float, float]],
    fire_pos: Vector,
    lantern_pos: Vector,
    material,
) -> bpy.types.Object:
    occupied = set(cells)
    vertices: list[tuple[float, float, float]] = []
    faces: list[tuple[int, int, int, int]] = []
    albedos: list[tuple[float, float, float]] = []
    normals: list[Vector] = []
    worlds: list[Vector] = []

    for (ix, iy, iz), albedo in cells.items():
        for d in FACE_DIRS:
            nx, ny, nz = ix + d[0], iy + d[1], iz + d[2]
            if (nx, ny, nz) in occupied:
                continue
            base = len(vertices)
            ox, oy, oz = voxel_to_world(ix, iy, iz)
            for u, v, w in FACE_QUADS[d]:
                vertices.append((ox + u * VOXEL, oy + v * VOXEL, oz + w * VOXEL))
            faces.append((base, base + 1, base + 2, base + 3))
            albedos.append(albedo)
            n = Vector(d)
            normals.append(n)
            worlds.append(Vector((ox + 0.5 * VOXEL, oy + 0.5 * VOXEL, oz + 0.5 * VOXEL)) + n * (VOXEL * 0.5))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.validate()
    mesh.update()

    col0 = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
    col1 = mesh.color_attributes.new(name="Color_1", type="FLOAT_COLOR", domain="CORNER")
    col2 = mesh.color_attributes.new(name="Color_2", type="FLOAT_COLOR", domain="CORNER")
    col3 = mesh.color_attributes.new(name="Color_3", type="FLOAT_COLOR", domain="CORNER")

    i = 0
    for face_index, albedo in enumerate(albedos):
        a = (albedo[0], albedo[1], albedo[2], 1.0)
        b, f, l = bake_at(worlds[face_index], normals[face_index], fire_pos, lantern_pos)
        for _ in range(4):
            col0.data[i].color = a
            col1.data[i].color = b
            col2.data[i].color = f
            col3.data[i].color = l
            i += 1

    mesh.color_attributes.active_color = col0
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def make_material(name: str) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    principled = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    principled.inputs["Metallic"].default_value = 0.0
    principled.inputs["Roughness"].default_value = 0.9
    if name in {"ember_glow", "lantern_glow", "spark_glow"}:
        principled.inputs["Base Color"].default_value = (0, 0, 0, 1)
    return mat


def make_empty(name: str, location: tuple[float, float, float]) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_size = 0.1
    obj.location = location
    bpy.context.collection.objects.link(obj)
    return obj


def make_cube(name: str, size: float, color: tuple[float, float, float], material) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    s = size / 2.0
    verts = [
        (-s, -s, -s),
        (s, -s, -s),
        (s, s, -s),
        (-s, s, -s),
        (-s, -s, s),
        (s, -s, s),
        (s, s, s),
        (-s, s, s),
    ]
    faces = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 3, 7, 4)]
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    mesh.update()
    col = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="CORNER")
    rgba = (color[0], color[1], color[2], 1.0)
    for item in col.data:
        item.color = rgba
    mesh.color_attributes.active_color = col
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def linear_action(obj: bpy.types.Object) -> None:
    action = obj.animation_data.action
    if action is None:
        return
    fcurves = getattr(action, "fcurves", None)
    if fcurves is None and hasattr(action, "layers"):
        # Blender 5 slotted actions: walk layers/strips for fcurves.
        for layer in action.layers:
            for strip in layer.strips:
                for fc in getattr(strip, "fcurves", []):
                    for kp in fc.keyframe_points:
                        kp.interpolation = "LINEAR"
        return
    for fc in fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


# ---------------------------------------------------------------------------
# Scene authoring
# ---------------------------------------------------------------------------

def hash_noise(x: int, y: int) -> float:
    n = (x * 374761393 + y * 668265263) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return (n & 0xFFFF) / 65535.0


def build_terrain(v: Voxels) -> None:
    for x in range(ISLAND):
        for y in range(ISLAND):
            n = hash_noise(x, y)
            grass = P["grass_dark"] if n < 0.42 else P["grass"]
            for z in range(DIRT_HEIGHT):
                if z == DIRT_HEIGHT - 1:
                    v.set("terrain", x, y, z, grass)
                elif z < 4:
                    v.set("terrain", x, y, z, P["dirt_dark"])
                else:
                    dirt = P["dirt_dark"] if n > 0.78 else P["dirt"]
                    v.set("terrain", x, y, z, dirt)


def build_bushes(v: Voxels) -> None:
    patches = [
        (18, 22, 4, "bush_0"),
        (30, 14, 3, "bush_1"),
        (74, 16, 4, "bush_2"),
        (84, 30, 3, "bush_3"),
        (14, 68, 4, "bush_4"),
        (86, 70, 3, "bush_5"),
        (40, 20, 3, "bush_6"),
        (58, 18, 3, "bush_7"),
    ]
    for cx, cy, r, name in patches:
        for x in range(cx - r, cx + r + 1):
            for y in range(cy - r, cy + r + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    h = 1 + int(hash_noise(x, y) * 3)
                    leaf = P["acacia_leaf_dark"] if hash_noise(x + 3, y) < 0.5 else P["acacia_leaf"]
                    v.fill(name, x, y, GROUND_Z, 1, 1, h, leaf)


def scatter_ground(v: Voxels) -> None:
    for x in range(ISLAND):
        for y in range(ISLAND):
            n = hash_noise(x + 11, y + 19)
            if n > 0.965 and 6 < x < ISLAND - 6 and 6 < y < ISLAND - 6:
                v.set("terrain", x, y, GROUND_Z - 1, P["stone"])


def build_acacia(v: Voxels, name: str, cx: int, cy: int) -> None:
    v.fill(name, cx, cy, GROUND_Z, 3, 3, 16, P["acacia_trunk"])
    v.fill(name, cx - 1, cy + 1, GROUND_Z + 12, 5, 1, 1, P["acacia_trunk"])
    for z, radius in (
        (GROUND_Z + 14, 9.5),
        (GROUND_Z + 15, 11.0),
        (GROUND_Z + 16, 10.2),
        (GROUND_Z + 17, 7.5),
        (GROUND_Z + 18, 4.5),
    ):
        ir = int(math.ceil(radius))
        for x in range(cx - ir, cx + ir + 3):
            for y in range(cy - ir, cy + ir + 3):
                dx = x + 0.5 - (cx + 1.5)
                dy = y + 0.5 - (cy + 1.5)
                if dx * dx + dy * dy <= radius * radius:
                    leaf = P["acacia_leaf_dark"] if hash_noise(x, y) < 0.45 else P["acacia_leaf"]
                    v.set(name, x, y, z, leaf)


def build_skyline(v: Voxels) -> None:
    # Back edge (high Y) and left edge (low X), against the hologram walls.
    buildings = [
        (8, 88, 6, 6, 10),
        (16, 89, 5, 5, 14),
        (24, 88, 7, 6, 11),
        (34, 90, 5, 4, 16),
        (42, 89, 6, 5, 12),
        (52, 88, 8, 6, 9),
        (64, 90, 5, 4, 13),
        (4, 70, 5, 6, 15),
        (3, 60, 6, 7, 11),
        (4, 50, 5, 5, 18),
        (3, 40, 6, 6, 10),
    ]
    for x, y, sx, sy, h in buildings:
        for iz in range(GROUND_Z, GROUND_Z + h):
            shade = P["building_dark"] if (iz - GROUND_Z) % 5 == 4 else P["building"]
            v.fill("skyline", x, y, iz, sx, sy, 1, shade)
            if 1 < (iz - GROUND_Z) < h - 1 and (iz - GROUND_Z) % 2 == 0:
                for wx in range(x + 1, x + sx - 1, 2):
                    for wy in (y, y + sy - 1):
                        v.set("skyline", wx, wy, iz, P["window"])
                for wy in range(y + 1, y + sy - 1, 2):
                    v.set("skyline", x, wy, iz, P["window"])
                    v.set("skyline", x + sx - 1, wy, iz, P["window"])

    # KICC: cream cylinder, reddish crown, spike. Back-left corner.
    kcx, kcy = 12, 78
    for z, radius, color in (
        (GROUND_Z, 3.2, P["kicc_dark"]),
        (GROUND_Z + 2, 3.0, P["kicc"]),
        (GROUND_Z + 8, 3.0, P["kicc"]),
        (GROUND_Z + 16, 3.0, P["kicc"]),
        (GROUND_Z + 24, 2.8, P["kicc"]),
    ):
        height = 6 if z > GROUND_Z else 2
        v.fill_disk("skyline", kcx, kcy, z, radius, height, color)
        if z > GROUND_Z + 2:
            for iz in range(z + 1, z + height, 2):
                v.fill_disk("skyline", kcx, kcy, iz, radius, 1, P["window"], hollow=radius - 0.7)
    v.fill_disk("skyline", kcx, kcy, GROUND_Z + 28, 5.2, 3, P["kicc_crown"])
    v.fill_disk("skyline", kcx, kcy, GROUND_Z + 31, 3.4, 2, P["kicc_crown"])
    v.fill("skyline", kcx, kcy, GROUND_Z + 33, 1, 1, 6, P["kicc_dark"])


def build_jiko(v: Voxels, cx: int, cy: int) -> tuple[tuple[float, float, float], tuple[int, int, int]]:
    v.fill_disk("jiko", cx, cy, GROUND_Z, 5.2, 1, P["stone"])
    v.fill_disk("jiko", cx, cy, GROUND_Z + 1, 4.0, 4, P["jiko"], hollow=2.0)
    v.fill_disk("jiko", cx, cy, GROUND_Z + 5, 4.4, 1, P["jiko_rim"], hollow=2.2)
    for dx, dy in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, 1), (-2, 1), (2, -1)):
        v.set("fire_embers", cx + dx, cy + dy, GROUND_Z + 1, P["ember"])
        v.set("fire_embers", cx + dx, cy + dy, GROUND_Z + 2, P["ember_hot"] if abs(dx) + abs(dy) < 3 else P["ember"])
        v.set("fire_embers", cx + dx, cy + dy, GROUND_Z + 3, P["ember"])
    v.set("fire_embers", cx, cy, GROUND_Z + 1, P["ember_hot"])
    v.set("fire_embers", cx, cy, GROUND_Z + 2, P["ember_hot"])
    v.set("fire_embers", cx, cy, GROUND_Z + 3, P["ember_hot"])

    # Kettle sits on the camera-facing rim, above the flame, so the body, spout and handle stay readable.
    kx, ky = cx, cy - 3
    v.fill_disk("kettle", kx, ky, GROUND_Z + 6, 3.2, 5, P["kettle"])
    v.fill_disk("kettle", kx, ky, GROUND_Z + 11, 2.1, 1, P["kettle"])
    v.fill("kettle", kx + 3, ky, GROUND_Z + 8, 4, 2, 2, P["kettle"])  # spout
    v.fill("kettle", kx - 4, ky, GROUND_Z + 8, 1, 2, 4, P["kettle_dark"])  # handle
    v.fill("kettle", kx - 3, ky, GROUND_Z + 11, 3, 2, 1, P["kettle_dark"])
    v.fill("kettle", kx, ky, GROUND_Z + 12, 1, 1, 2, P["kettle_dark"])  # lid knob

    fire_world = voxel_to_world(cx + 0.5, cy + 0.5, GROUND_Z + 3.0)
    return fire_world, (cx, cy, GROUND_Z + 3)


def build_desk_cluster(v: Voxels, ox: int, oy: int) -> None:
    # Chair (unclickable), person (desk_me), wooden desk. Sitting on the chair, facing −Y.
    v.fill("chair", ox + 2, oy + 4, GROUND_Z, 2, 2, 5, P["chair"])
    v.fill("chair", ox + 8, oy + 4, GROUND_Z, 2, 2, 5, P["chair"])
    v.fill("chair", ox + 2, oy + 8, GROUND_Z, 2, 2, 5, P["chair"])
    v.fill("chair", ox + 8, oy + 8, GROUND_Z, 2, 2, 5, P["chair"])
    v.fill("chair", ox + 2, oy + 4, GROUND_Z + 5, 8, 7, 1, P["chair"])
    v.fill("chair", ox + 2, oy + 10, GROUND_Z + 6, 8, 1, 9, P["chair"])

    # Feet under the desk side of the chair, thighs on the seat, torso facing the desk.
    v.fill("desk_me", ox + 3, oy + 3, GROUND_Z, 3, 3, 2, P["shoes"])
    v.fill("desk_me", ox + 7, oy + 3, GROUND_Z, 3, 3, 2, P["shoes"])
    v.fill("desk_me", ox + 3, oy + 4, GROUND_Z + 2, 3, 2, 4, P["pants"])
    v.fill("desk_me", ox + 7, oy + 4, GROUND_Z + 2, 3, 2, 4, P["pants"])
    v.fill("desk_me", ox + 3, oy + 5, GROUND_Z + 6, 7, 4, 2, P["pants"])
    v.fill("desk_me", ox + 3, oy + 5, GROUND_Z + 8, 7, 4, 7, P["jacket"])
    v.fill("desk_me", ox + 5, oy + 5, GROUND_Z + 9, 3, 1, 5, P["shirt"])
    v.fill("desk_me", ox + 0, oy + 4, GROUND_Z + 9, 3, 3, 5, P["jacket"])
    v.fill("desk_me", ox + 10, oy + 4, GROUND_Z + 9, 3, 3, 5, P["jacket"])
    v.fill("desk_me", ox + 0, oy + 2, GROUND_Z + 9, 3, 2, 1, P["skin"])
    v.fill("desk_me", ox + 10, oy + 2, GROUND_Z + 9, 3, 2, 1, P["skin"])
    v.fill("desk_me", ox + 5, oy + 5, GROUND_Z + 15, 4, 4, 4, P["skin"])
    v.fill("desk_me", ox + 5, oy + 5, GROUND_Z + 15, 4, 1, 3, P["skin_shadow"])  # face toward −Y
    v.fill("desk_me", ox + 5, oy + 5, GROUND_Z + 19, 4, 4, 2, P["hair"])
    v.fill("desk_me", ox + 5, oy + 8, GROUND_Z + 16, 4, 1, 3, P["hair"])  # hair at the back

    v.fill("desk", ox - 3, oy - 8, GROUND_Z, 2, 2, 6, P["wood_dark"])
    v.fill("desk", ox + 17, oy - 8, GROUND_Z, 2, 2, 6, P["wood_dark"])
    v.fill("desk", ox - 3, oy - 1, GROUND_Z, 2, 2, 6, P["wood_dark"])
    v.fill("desk", ox + 17, oy - 1, GROUND_Z, 2, 2, 6, P["wood_dark"])
    v.fill("desk", ox - 3, oy - 8, GROUND_Z + 6, 22, 10, 1, P["wood"])
    v.fill("desk", ox - 2, oy - 6, GROUND_Z + 7, 3, 3, 2, P["mug"])
    v.fill("desk", ox - 2, oy - 6, GROUND_Z + 9, 3, 3, 1, P["chai"])


def build_laptop_notebook(v: Voxels, ox: int, oy: int, oz: int) -> None:
    # On the desk top, screen facing +Y so the seated figure sees it. Sized to stay easy to click.
    v.fill("laptop_notebook", ox, oy, oz, 12, 7, 1, P["laptop"])
    v.fill("laptop_notebook", ox, oy + 6, oz + 1, 12, 1, 8, P["laptop"])
    v.fill("laptop_notebook", ox + 1, oy + 6, oz + 2, 10, 1, 6, P["laptop_screen"])
    v.fill("laptop_notebook", ox + 12, oy + 1, oz, 7, 6, 1, P["notebook"])
    v.fill("laptop_notebook", ox + 12, oy + 1, oz + 1, 7, 6, 1, P["paper"])


def build_backpack(v: Voxels, ox: int, oy: int) -> None:
    v.fill("backpack", ox, oy, GROUND_Z, 7, 4, 10, P["backpack"])
    v.fill("backpack", ox + 1, oy, GROUND_Z + 3, 5, 1, 4, P["backpack_dark"])
    v.fill("backpack", ox, oy + 4, GROUND_Z + 7, 1, 3, 1, P["backpack_dark"])
    v.fill("backpack", ox + 6, oy + 4, GROUND_Z + 7, 1, 3, 1, P["backpack_dark"])
    v.fill("backpack", ox + 1, oy, GROUND_Z + 10, 5, 4, 2, P["backpack_dark"])


def build_lantern(v: Voxels, ox: int, oy: int) -> tuple[float, float, float]:
    v.fill("lantern", ox, oy, GROUND_Z, 5, 5, 2, P["lantern_body"])
    v.fill("lantern", ox, oy, GROUND_Z + 6, 5, 5, 2, P["lantern_body"])
    v.fill("lantern", ox + 2, oy + 2, GROUND_Z + 8, 1, 1, 3, P["lantern_body"])
    v.fill("lantern_glass", ox, oy, GROUND_Z + 2, 5, 5, 4, P["lantern_glass"])
    return voxel_to_world(ox + 2.5, oy + 2.5, GROUND_Z + 4.0)


def build_phone_stand(v: Voxels, ox: int, oy: int) -> None:
    v.fill("phone_stand", ox, oy, GROUND_Z, 6, 6, 1, P["stand"])
    v.fill("phone_stand", ox + 2, oy + 2, GROUND_Z + 1, 2, 2, 4, P["stand"])
    v.fill("phone_stand", ox + 1, oy, GROUND_Z + 4, 4, 1, 8, P["phone"])
    v.fill("phone_stand", ox + 1, oy, GROUND_Z + 5, 4, 1, 6, P["screen"])


def build_mailbox(v: Voxels, ox: int, oy: int) -> None:
    v.fill("mailbox", ox + 2, oy + 2, GROUND_Z, 2, 2, 6, P["mailbox_dark"])
    v.fill("mailbox", ox, oy, GROUND_Z + 6, 7, 5, 6, P["mailbox"])
    v.fill("mailbox", ox, oy, GROUND_Z + 12, 7, 5, 1, P["mailbox_dark"])
    v.fill("mailbox", ox + 7, oy + 2, GROUND_Z + 10, 3, 1, 1, P["flag"])
    v.fill("mailbox", ox + 1, oy, GROUND_Z + 9, 5, 1, 1, P["mailbox_dark"])


def build_particles(
    fire_world: tuple[float, float, float],
    smoke_mat,
    spark_mat,
) -> None:
    fx, fy, fz = fire_world
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = FPS * 8

    for i in range(SMOKE_COUNT):
        obj = make_cube(f"smoke_{i}", VOXEL * (0.9 + RNG.random() * 0.8), P["smoke"], smoke_mat)
        duration = 5.0 + RNG.random() * 3.0
        frames = int(duration * FPS)
        angle = (i / SMOKE_COUNT) * math.tau + RNG.random() * 0.4
        drift = 0.35 + RNG.random() * 0.55
        start = (fx + math.cos(angle) * 0.08, fy + math.sin(angle) * 0.08, fz + 0.15)
        end = (
            fx + math.cos(angle + 0.8) * drift,
            fy + math.sin(angle + 0.8) * drift,
            fz + 2.4 + RNG.random() * 1.6,
        )
        mid = (
            (start[0] + end[0]) / 2 + math.cos(angle) * 0.15,
            (start[1] + end[1]) / 2 + math.sin(angle) * 0.15,
            (start[2] + end[2]) / 2,
        )
        obj.location = start
        obj.keyframe_insert("location", frame=1)
        obj.location = mid
        obj.keyframe_insert("location", frame=frames // 2)
        obj.location = end
        obj.keyframe_insert("location", frame=frames)
        linear_action(obj)

    for i in range(SPARK_COUNT):
        obj = make_cube(f"spark_{i}", VOXEL * 0.55, P["spark"], spark_mat)
        duration = 2.2 + RNG.random() * 1.4
        frames = int(duration * FPS)
        angle = RNG.random() * math.tau
        start = (fx + (RNG.random() - 0.5) * 0.12, fy + (RNG.random() - 0.5) * 0.12, fz + 0.05)
        end = (
            fx + math.cos(angle) * (0.25 + RNG.random() * 0.45),
            fy + math.sin(angle) * (0.25 + RNG.random() * 0.45),
            fz + 1.1 + RNG.random() * 1.4,
        )
        obj.location = start
        obj.keyframe_insert("location", frame=1)
        obj.location = end
        obj.keyframe_insert("location", frame=frames)
        linear_action(obj)


def add_camera() -> None:
    cam = bpy.data.cameras.new("diorama_camera")
    cam.type = "ORTHO"
    cam.ortho_scale = 11.5
    cam.clip_start = 0.1
    cam.clip_end = 200
    obj = bpy.data.objects.new("diorama_camera", cam)
    obj.location = CAMERA_LOCATION
    target = Vector((0.0, 0.0, 1.3))
    direction = target - Vector(CAMERA_LOCATION)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)
    bpy.context.scene.camera = obj


def add_lights(fire_world: tuple[float, float, float], lantern_world: tuple[float, float, float]) -> None:
    def add(name: str, kind: str, location, color, energy, rotation=None) -> None:
        light = bpy.data.lights.new(name, type=kind)
        light.color = color
        light.energy = energy
        obj = bpy.data.objects.new(name, light)
        obj.location = location
        if rotation is not None:
            obj.rotation_euler = rotation
        bpy.context.collection.objects.link(obj)

    add("fire_light", "POINT", (fire_world[0], fire_world[1], fire_world[2] + 1.1), (1.0, 0.30, 0.05), 2000)
    add("lantern_light", "POINT", (lantern_world[0], lantern_world[1], lantern_world[2] + 0.3), (1.0, 0.62, 0.20), 400)
    add("moonlight", "SUN", (0, 0, 8), (0.40, 0.50, 1.0), 4, rotation=(math.radians(50), 0, math.radians(40)))
    add("camera_fill", "SUN", CAMERA_LOCATION, (1.0, 0.69, 0.43), 2, rotation=(math.radians(55), 0, math.radians(40)))


def reset_scene() -> None:
    # Do not call read_factory_settings: it can abort a --python run.
    for block in (
        bpy.data.objects,
        bpy.data.meshes,
        bpy.data.cameras,
        bpy.data.lights,
        bpy.data.materials,
        bpy.data.actions,
        bpy.data.curves,
    ):
        for item in list(block):
            block.remove(item)


def export_glb(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    kwargs = {
        "filepath": str(path),
        "export_format": "GLB",
        "export_cameras": True,
        "export_lights": True,
        "export_animations": True,
        "export_vertex_color": "ACTIVE",
        "export_all_vertex_colors": True,
        "export_texcoords": False,
        "export_normals": False,
        "export_yup": True,
        "export_apply": True,
        "export_extras": False,
        "export_draco_mesh_compression_enable": True,
        "export_draco_mesh_compression_level": 6,
        "export_draco_color_quantization": 10,
        "export_draco_position_quantization": 14,
    }
    # Optional flags that differ across Blender versions.
    optional = {
        "export_animation_mode": "ACTIONS",
        "export_force_sampling": True,
        "export_def_bones": False,
        "export_gn_mesh": False,
        "export_active_vertex_color_when_no_material": True,
    }
    rna = bpy.ops.export_scene.gltf.get_rna_type()
    for key, value in optional.items():
        if key in rna.properties:
            kwargs[key] = value
    result = bpy.ops.export_scene.gltf(**kwargs)
    if "FINISHED" not in result:
        raise RuntimeError(f"glTF export failed: {result}")


def verify_names() -> None:
    names = {obj.name for obj in bpy.data.objects}
    required = {
        "terrain",
        "diorama_camera",
        "fire_center",
        "lantern_glass",
        "lantern",
        "desk_me",
        "laptop_notebook",
        "backpack",
        "phone_stand",
        "mailbox",
        "fire_embers",
        "jiko",
        "kettle",
        "chair",
        "desk",
        "skyline",
        "tree_0",
        "tree_1",
    }
    missing = sorted(required - names)
    if missing:
        raise RuntimeError(f"Missing nodes: {missing}")
    smokes = [n for n in names if n.startswith("smoke_")]
    sparks = [n for n in names if n.startswith("spark_")]
    if len(smokes) < 8 or len(sparks) < 4:
        raise RuntimeError(f"Too few particles: smoke={len(smokes)} sparks={len(sparks)}")
    print(f"Nodes OK. smoke={len(smokes)} sparks={len(sparks)} total={len(names)}")


def main() -> None:
    reset_scene()
    mats = {
        "voxel": make_material("voxel"),
        "ember_glow": make_material("ember_glow"),
        "lantern_glow": make_material("lantern_glow"),
        "smoke": make_material("smoke"),
        "spark_glow": make_material("spark_glow"),
    }

    v = Voxels()
    build_terrain(v)
    scatter_ground(v)
    build_bushes(v)
    build_acacia(v, "tree_0", 36, 72)
    build_acacia(v, "tree_1", 62, 76)
    build_skyline(v)

    # Layout in voxel indices. Island centre is 48,48.
    # Desk cluster stays at (52, 58). Laptop sits on that desk. Jiko moves toward the front-left.
    fire_world, fire_voxel = build_jiko(v, 38, 32)
    lantern_world = build_lantern(v, 74, 34)
    build_desk_cluster(v, 52, 58)
    build_laptop_notebook(v, 52, 51, GROUND_Z + 7)
    build_backpack(v, 70, 68)
    build_phone_stand(v, 26, 18)
    build_mailbox(v, 16, 46)

    fire_vec = Vector(fire_world)
    lantern_vec = Vector(lantern_world)

    material_for = {
        "fire_embers": mats["ember_glow"],
        "lantern_glass": mats["lantern_glow"],
    }
    for name, cells in v.cells.items():
        build_mesh(name, cells, fire_vec, lantern_vec, material_for.get(name, mats["voxel"]))

    make_empty("fire_center", fire_world)
    build_particles(fire_world, mats["smoke"], mats["spark_glow"])
    add_camera()
    add_lights(fire_world, lantern_world)
    verify_names()
    export_glb(OUT_PATH)
    print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise
