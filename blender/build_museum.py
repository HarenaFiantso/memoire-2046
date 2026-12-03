"""Builds the museum base in Blender from src/data/museum.json.

The layout (rooms, walls, doors) is EXACTLY the one the site uses for collisions,
the minimap and artwork placement. Decorate on top of it without moving walls or doors.

Run from the project root:
  /Applications/Blender.app/Contents/MacOS/Blender -b -P blender/build_museum.py

Output:
  blender/museum.blend        working file to open and embellish
  public/models/museum.glb    model loaded by the site (Draco compression)

Markers (empties, do not delete):
  oeuvre_<id>   center of each hung artwork (the frame is drawn by the site)
  guide_<id>    Mnémo's position in the room
  spawn_<id>    visitor spawn point in the room

Axes: Blender is Z up, the site is Y up.
  site (x, y, z)  ->  Blender (x, -z, y)
"""
import json
import math
import os
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "src", "data", "museum.json")
BLEND_OUT = os.path.join(ROOT, "blender", "museum.blend")
GLB_OUT = os.path.join(ROOT, "public", "models", "museum.glb")

# Same constants as src/data/index.js
ROOM, WALL_H, WALL_T, DOOR_W, DOOR_H = 12.0, 4.0, 0.15, 2.4, 2.7
SIDES = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
ORDER = ["N", "E", "S", "W"]


def sign(v):
    return (v > 0) - (v < 0)


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h):
    h = h.lstrip("#")
    return [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]


def mix(a, b, t):
    return [a[i] + (b[i] - a[i]) * t for i in range(3)]


def material(name, rgb, roughness=0.85, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    lin = [srgb_to_linear(c) for c in rgb] + [1.0]
    bsdf.inputs["Base Color"].default_value = lin
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = lin
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat


def to_blender(x, y, z):
    return (x, -z, y)


def add_box(name, x, y, z, w, h, d, mat, coll):
    """Box centered at the site's (x, y, z); w, h, d are sizes along the site's x, y, z axes."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=to_blender(x, y, z))
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (w, d, h)
    ob.data.materials.append(mat)
    move(ob, coll)
    return ob


def add_cylinder(name, x, y, z, radius, height, mat, coll, vertices=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=height, location=to_blender(x, y, z))
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    move(ob, coll)
    return ob


def add_empty(name, x, y, z, coll, rot_y=0.0):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_type = "ARROWS"
    ob.empty_display_size = 0.5
    ob.location = to_blender(x, y, z)
    ob.rotation_euler = (0, 0, rot_y)  # rotation around the vertical axis
    coll.objects.link(ob)
    return ob


def move(ob, coll):
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    coll.objects.link(ob)


def join(objects, name):
    """Merge objects into one to cut draw calls in the browser."""
    if not objects:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if len(objects) > 1:
        bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    merged.name = name
    merged.data.name = name
    return merged


def main():
    with open(DATA, encoding="utf-8") as f:
        rooms = json.load(f)["rooms"]
    for i, r in enumerate(rooms):
        r["index"] = i
        r["cx"] = r["grid"][0] * ROOM
        r["cz"] = r["grid"][1] * ROOM

    # Empty scene, in meters
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"

    def door_sides(room):
        sides = set()
        i = room["index"]
        for other in (rooms[i - 1] if i > 0 else None, rooms[i + 1] if i < len(rooms) - 1 else None):
            if other is None:
                continue
            dx = sign(other["grid"][0] - room["grid"][0])
            dz = sign(other["grid"][1] - room["grid"][1])
            sides.add(next(s for s in ORDER if SIDES[s] == (dx, dz)))
        return sides

    dark_wall = hex_rgb("#232c5c")
    dark_floor = hex_rgb("#0b1030")
    half = ROOM / 2

    for room in rooms:
        rid = room["id"]
        cx, cz = room["cx"], room["cz"]
        color = hex_rgb(room["color"])
        coll = bpy.data.collections.new(f"salle_{room['number']}_{rid}")
        scene.collection.children.link(coll)
        m_wall = material(f"mur_{rid}", mix(color, dark_wall, 0.8))
        m_floor = material(f"sol_{rid}", mix(color, dark_floor, 0.72), roughness=0.6)
        m_accent = material(f"accent_{rid}", color, roughness=0.5, emission=0.6)
        ds = door_sides(room)

        # Floor
        floor = add_box(f"sol_{rid}", cx, -0.05, cz, ROOM, 0.1, ROOM, m_floor, coll)
        join([floor], f"sol_{rid}")

        # Walls (with door opening and lintel) + colored baseboards
        walls, trims = [], []
        for side in ORDER:
            dx, dz = SIDES[side]
            along_x = dz != 0
            px = cx + dx * (half - WALL_T / 2)
            pz = cz + dz * (half - WALL_T / 2)
            tx = cx + dx * (half - WALL_T - 0.02)
            tz = cz + dz * (half - WALL_T - 0.02)

            def seg(along, length, y, h, _ax=along_x, _px=px, _pz=pz):
                if _ax:
                    walls.append(add_box("mur", cx + along, y, _pz, length, h, WALL_T, m_wall, coll))
                else:
                    walls.append(add_box("mur", _px, y, cz + along, WALL_T, h, length, m_wall, coll))

            def trim(along, length, _ax=along_x, _tx=tx, _tz=tz):
                if _ax:
                    trims.append(add_box("plinthe", cx + along, 0.08, _tz, length, 0.16, 0.04, m_accent, coll))
                else:
                    trims.append(add_box("plinthe", _tx, 0.08, cz + along, 0.04, 0.16, length, m_accent, coll))

            if side not in ds:
                seg(0, ROOM, WALL_H / 2, WALL_H)
                trim(0, ROOM - 2 * WALL_T)
            else:
                s = (ROOM - DOOR_W) / 2
                for k in (-1, 1):
                    seg(k * (DOOR_W / 2 + s / 2), s, WALL_H / 2, WALL_H)
                    trim(k * (DOOR_W / 2 + s / 2), s - 2 * WALL_T)
                seg(0, DOOR_W, DOOR_H + (WALL_H - DOOR_H) / 2, WALL_H - DOOR_H)
        join(walls, f"murs_{rid}")

        # Mnémo's glowing pedestal, at the room center
        trims.append(add_cylinder("socle_guide", cx, 0.04, cz, 0.75, 0.08, m_accent, coll, vertices=32))
        join(trims, f"accents_{rid}")

        # Markers: artworks, guide, spawn point
        free = [s for s in ORDER if s not in ds]
        counts = [0] * len(free)
        for i in range(len(room["artworks"])):
            counts[i % len(free)] += 1
        k = 0
        inset = half - WALL_T - 0.06
        for wi, side in enumerate(free):
            dx, dz = SIDES[side]
            for j in range(counts[wi]):
                along = (j - (counts[wi] - 1) / 2) * 5.2
                art = room["artworks"][k]
                k += 1
                x = cx + dx * inset + (along if dz != 0 else 0)
                z = cz + dz * inset + (along if dx != 0 else 0)
                add_empty(f"oeuvre_{art['id']}", x, 1.75, z, coll, math.atan2(-dx, -dz))
        add_empty(f"guide_{rid}", cx, 0, cz, coll)
        add_empty(f"spawn_{rid}", cx, 0, cz + 3.4, coll)

    os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    export_glb()


def export_glb():
    """Same export to redo after every change made in Blender."""
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        export_apply=True,  # apply modifiers
        export_yup=True,  # Y up, like three.js
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_cameras=False,
        export_lights=False,  # lighting is handled by the site
    )
    print(f"GLB exporté : {GLB_OUT} ({os.path.getsize(GLB_OUT) / 1024:.0f} Ko)")


if __name__ == "__main__":
    if "--export-only" in sys.argv:
        export_glb()  # blender -b blender/museum.blend -P blender/build_museum.py -- --export-only
    else:
        main()
