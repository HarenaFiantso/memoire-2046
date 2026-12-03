"""Builds the museum in Blender from blender/plan.json.

plan.json is written by `node scripts/export-plan.mjs` from src/data/plan.js, so the
layout (rooms with shaped corners, doors, forecourt) is EXACTLY the one the site uses
for collisions, the radar and artwork placement. Decorate on top of it without moving
walls or doors.

Run from the project root:
  npm run blender
  (= node scripts/export-plan.mjs, then Blender -b -P blender/build_museum.py)

Output:
  blender/museum.blend        working file to open and embellish
  public/models/museum.glb    model loaded by the site (Draco compression)

Collections: one per room (salle_<n>_<id>) and one for the forecourt.
Materials, which the site dresses by name:
  sol_<salle>, mur_<salle>, accent_<salle>
  dalle_parvis, pierre_parvis, facade_parvis, herbe_parvis, metal_parvis, bois_parvis, feuillage_parvis

Markers (empties, do not delete):
  oeuvre_<id>     center of each hung artwork (the frame is drawn by the site)
  guide_<id>      portrait guarding the room
  spawn_<id>      visitor spawn point (spawn_parvis: start of the visit)
  pnj_<id>        characters (drawn by the site)
  lanterne_<n>    forecourt lanterns (the flame is drawn by the site)

Axes: Blender is Z up, the site is Y up.
  site (x, y, z)  ->  Blender (x, -z, y)
"""
import json
import os
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAN = os.path.join(ROOT, "blender", "plan.json")
BLEND_OUT = os.path.join(ROOT, "blender", "museum.blend")
GLB_OUT = os.path.join(ROOT, "public", "models", "museum.glb")


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h):
    h = h.lstrip("#")
    return [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]


def material(name, spec):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    lin = [srgb_to_linear(c) for c in hex_rgb(spec["color"])] + [1.0]
    bsdf.inputs["Base Color"].default_value = lin
    bsdf.inputs["Roughness"].default_value = spec.get("roughness", 0.85)
    if spec.get("emission"):
        bsdf.inputs["Emission Color"].default_value = lin
        bsdf.inputs["Emission Strength"].default_value = spec["emission"]
    return mat


def to_blender(x, y, z):
    return (x, -z, y)


def move(ob, coll):
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    coll.objects.link(ob)


def add_solid(s, mat, coll):
    """Box or cylinder of the plan. Sizes: w, h, d along the site's x, y, z axes."""
    loc = to_blender(s["x"], s["y"], s["z"])
    if s["kind"] == "cyl":
        bpy.ops.mesh.primitive_cone_add(
            vertices=int(s.get("seg", 20)),
            radius1=s["r"],
            radius2=s.get("r2", s["r"]),
            depth=s["h"],
            location=loc,
        )
        ob = bpy.context.active_object
    else:
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        ob = bpy.context.active_object
        ob.scale = (s["w"], s["d"], s["h"])
        # a rotation around the site's vertical axis is the same around Blender's Z
        ob.rotation_euler = (0, 0, s.get("rot", 0.0))
    ob.name = s["group"]
    ob.data.materials.append(mat)
    move(ob, coll)
    return ob


def join(objects, name):
    """Merge objects into one to cut draw calls in the browser."""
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
    if not os.path.exists(PLAN):
        sys.exit("blender/plan.json manque : lancer d'abord `node scripts/export-plan.mjs` (ou `npm run blender`).")
    with open(PLAN, encoding="utf-8") as f:
        plan = json.load(f)

    # Empty scene, in meters
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"

    collections = {}

    def collection(name):
        if name not in collections:
            collections[name] = bpy.data.collections.new(name)
            scene.collection.children.link(collections[name])
        return collections[name]

    materials = {name: material(name, spec) for name, spec in plan["materials"].items()}

    # Solids, merged per group (walls of a room, forecourt stone...)
    groups = {}
    for s in plan["solids"]:
        ob = add_solid(s, materials[s["mat"]], collection(s["coll"]))
        groups.setdefault(s["group"], []).append(ob)
    for name, objects in groups.items():
        join(objects, name)

    # Markers
    for m in plan["markers"]:
        ob = bpy.data.objects.new(m["name"], None)
        ob.empty_display_type = "ARROWS"
        ob.empty_display_size = 0.5
        ob.location = to_blender(m["x"], m["y"], m["z"])
        ob.rotation_euler = (0, 0, m.get("rot", 0.0))
        collection(m["coll"]).objects.link(ob)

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
