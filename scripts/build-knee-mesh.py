"""Convert the four CC BY 4.0 BodyParts3D 4.0 OBJ meshes to the lab GLB."""
import argparse
import json
import math
from pathlib import Path
import struct
from zipfile import ZipFile

BONES = {"femur": "FJ3365", "tibia": "FJ3387", "fibula": "FJ3366", "patella": "FJ3381"}
# Same source coordinate system as the cropped right knee. The full foot
# is kept as a fixed reference for the illustrated weight-bearing task.
CHAIN_BONES = {
    **BONES, "pelvis_right": "FJ3152", "pelvis_left": "FJ3288", "sacrum": "FJ3393",
    "talus": "FJ3385", "calcaneus": "FJ3360", "navicular": "FJ3308", "cuboid": "FJ3364",
    "cuneiform_medial": "FJ3377", "cuneiform_intermediate": "FJ3370", "cuneiform_lateral": "FJ3373",
    **{f"metatarsal_{i}": f"FJ{3351 + (i-1)*2}" for i in range(1, 6)},
    **{f"phalanx_{i}": f"FJ{identifier}" for i, identifier in enumerate(
        (3310, 3192, 3319, 3300, 3189, 3320, 3301, 3190, 3321, 3302, 3191, 3324, 3305, 3195), 1)},
}
PIVOT = (-74, -75, 393)
CUTS = {"femur": (505.3, False), "tibia": (249.3, True), "fibula": (249.3, True)}
PELVIS_BONES = {name: CHAIN_BONES[name] for name in ("femur", "pelvis_right", "pelvis_left", "sacrum")}
PELVIS_BONES["lumbar"] = "FJ3168"
UPPER_BONES = {
    "manubrium": "FJ3290", "sternum": "FJ3178", "xiphoid": "FJ3153",
    "scapula": "FJ3384", "clavicle": "FJ3362", "humerus": "FJ3368",
    "radius": "FJ3349", "ulna": "FJ3391",
    **{f"rib_{i}": f"FJ{3332 + 2*i}" for i in range(1, 8)},
    **{f"thoracic_{i}": f"FJ{n}" for i, n in enumerate((3158, 3160, 3163, 3166, 3169, 3171, 3173, 3174, 3175, 3154, 3155, 3156), 1)},
    **{f"hand_{i}": f"FJ{n}" for i, n in enumerate((
        3383, 3374, 3390, 3382, 3388, 3389, 3361, 3367, 3350, 3352, 3354, 3356, 3358,
        3327, 3322, 3325, 3326, 3323, 3303, 3306, 3292, 3304, 3198, 3193, 3196, 3197, 3194), 1)},
}

SPINE_BONES = {"sacrum": "FJ3393", "T12": "FJ3156", **{
    f"L{i}": f"FJ{n}" for i, n in enumerate((3157, 3159, 3162, 3165, 3168), 1)
}}
ANKLE_BONES = {name: source for name, source in CHAIN_BONES.items()
               if name not in ("femur", "patella", "pelvis_right", "pelvis_left", "sacrum")}


def read_obj(source):
    points, faces = [], []
    for line in source.splitlines():
        fields = line.split()
        if not fields:
            continue
        if fields[0] == "v":
            points.append(tuple(map(float, fields[1:4])))
        if fields[0] == "f":
            ring = [int(value.split("/")[0]) - 1 for value in fields[1:]]
            faces.extend((ring[0], ring[i], ring[i + 1]) for i in range(1, len(ring) - 1))
    return points, faces


def crop(points, faces, height, keep_above):
    output, cap = [], set()

    def inside(point):
        return (point[2] > height) == keep_above

    for face in faces:
        clipped = []
        for start, end in zip(face, face[1:] + face[:1]):
            a, b = points[start], points[end]
            if inside(a):
                clipped.append(a)
            if inside(a) != inside(b):
                t = (height - a[2]) / (b[2] - a[2])
                cut = tuple(round(a[i] + t * (b[i] - a[i]), 5) for i in range(2)) + (height,)
                cap.add(cut)
                clipped.append(cut)
        output.extend((clipped[0], clipped[i], clipped[i + 1]) for i in range(1, len(clipped) - 1))

    # The cuts sit on the shafts, where each cross-section is a single ring.
    center = (sum(p[0] for p in cap) / len(cap), sum(p[1] for p in cap) / len(cap), height)
    rim = sorted(cap, key=lambda p: math.atan2(p[1] - center[1], p[0] - center[0]), reverse=keep_above)
    return output, [(center, a, b) for a, b in zip(rim, rim[1:] + rim[:1])]


def positions(triangles, pivot):
    unique, indices = {}, []
    for triangle in triangles:
        for x, y, z in triangle:
            point = ((x - pivot[0]) / 100, (z - pivot[2]) / 100, (pivot[1] - y) / 100)
            indices.append(unique.setdefault(point, len(unique)))
    return list(unique), indices


def write_glb(archive, output, bones=BONES, cuts=CUTS, pivot=PIVOT):
    binary = bytearray()
    changes = "Cropped and reoriented by RBTC." if cuts else "Reoriented and scaled by RBTC."
    doc = dict(asset={"version": "2.0", "copyright": f"BodyParts3D, © The Database Center for Life Science, CC BY 4.0. {changes}"},
               scene=0, scenes=[{"nodes": []}], nodes=[], meshes=[], bufferViews=[], accessors=[])

    def accessor(raw, target, component, count, kind, **bounds):
        start = len(binary)
        binary.extend(raw)
        binary.extend(b"\0" * (-len(binary) % 4))
        view = len(doc["bufferViews"])
        doc["bufferViews"].append(dict(buffer=0, byteOffset=start, byteLength=len(raw), target=target))
        idx = len(doc["accessors"])
        doc["accessors"].append(dict(bufferView=view, componentType=component, count=count, type=kind, **bounds))
        return idx

    for name, source_id in bones.items():
        member = next(path for path in archive.namelist() if path.endswith(f"/{source_id}.obj"))
        coords, faces = read_obj(archive.read(member).decode("utf-8"))
        sections = crop(coords, faces, *cuts[name]) if name in cuts else [
            [tuple(coords[index] for index in face) for face in faces]
        ]
        for label, triangles in zip([name, f"{name}_cut"], sections):
            vertices, indices = positions(triangles, pivot)
            axes = list(zip(*vertices))
            xyz = struct.pack(f"<{len(vertices) * 3}f", *(v for p in vertices for v in p))
            index_data = struct.pack(f"<{len(indices)}H", *indices)
            position = accessor(xyz, 34962, 5126, len(vertices), "VEC3", min=list(map(min, axes)), max=list(map(max, axes)))
            index = accessor(index_data, 34963, 5123, len(indices), "SCALAR")
            doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
            doc["nodes"].append(dict(name=label, mesh=len(doc["meshes"])))
            doc["meshes"].append(dict(name=label, primitives=[dict(attributes={"POSITION": position}, indices=index)]))

    doc["buffers"] = [{"byteLength": len(binary)}]
    json_data = json.dumps(doc, separators=(",", ":")).encode()
    json_data += b" " * (-len(json_data) % 4)
    header = struct.pack("<4sII", b"glTF", 2, 28 + len(json_data) + len(binary))
    output.write_bytes(header + struct.pack("<I4s", len(json_data), b"JSON") + json_data +
                       struct.pack("<I4s", len(binary), b"BIN\0") + binary)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    model = parser.add_mutually_exclusive_group()
    model.add_argument("--chain", action="store_true", help="Export the full lower-limb model")
    model.add_argument("--pelvis", action="store_true", help="Export the pelvis, proximal femur and L5")
    model.add_argument("--upper", action="store_true", help="Export the thorax and the right upper limb")
    model.add_argument("--ankle", action="store_true", help="Export the distal shin and foot")
    model.add_argument("--spine", action="store_true", help="Export the T12-to-sacrum model in the lower-limb frame")
    args = parser.parse_args()
    with ZipFile(args.archive) as source_archive:
        if args.chain:
            write_glb(source_archive, args.output, CHAIN_BONES, {})
        elif args.pelvis:
            write_glb(source_archive, args.output, PELVIS_BONES, {"femur": (650.0, True)})
        elif args.upper:
            write_glb(source_archive, args.output, UPPER_BONES, {}, (0, -80, 1200))
        elif args.ankle:
            write_glb(source_archive, args.output, ANKLE_BONES, {"tibia": (144.0, False), "fibula": (144.0, False)})
        elif args.spine:
            write_glb(source_archive, args.output, SPINE_BONES, {})
        else:
            write_glb(source_archive, args.output)
