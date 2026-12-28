"""Nhập robot thẳng từ file gốc: MJCF của Mybipedal-deploy và URDF của mybimanual_isaac_lab.

    pip install mujoco trimesh fast-simplification scipy embreex pymeshlab
    python3 tools/import_robots.py <Mybipedal-deploy> <mybimanual_isaac_lab>

Khớp, khối lượng, quán tính và giới hạn giữ nguyên từ file gốc, script tự kiểm tra lại ở cuối.
Script chỉ làm bốn việc:
  1. Bỏ mặt khuất bên trong và giảm số tam giác của lưới STL để vẽ, rồi nhúng vào XML.
  2. Lấy bao lồi của lưới gốc làm hình va chạm, giống cách MuJoCo vẫn làm.
  3. Bỏ các hình trùng lặp, chỉ để trang trí.
  4. Ở robot tay, thêm thứ URDF không có: động cơ, điểm đầu kẹp, chiều cao đặt robot.
"""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import mujoco
import numpy as np
import pymeshlab
import trimesh

ASSETS = Path(__file__).resolve().parent.parent / "packages/sim-core/assets"
# Thử từ ít tới nhiều tam giác, dừng ở mức đầu tiên mà lưới mất không quá MAX_LOST bề mặt. Mức cuối là hết cỡ.
TRIANGLE_STEPS = (3000, 4500, 6000, 9000)
MAX_LOST = 0.0025
MAX_HULL_TRIANGLES = 300
SILVER, CHARCOAL = "0.80 0.82 0.85 1", "0.16 0.17 0.20 1"
MOTORS_AND_BATTERY = ("RS0", "battery")

ARM_BASE_HEIGHT = 1.10  # BASE_HEIGHT trong assets/mybimanual.py
DRIVEN = ("hip_pitch_joint", "hip_roll_joint", "hip_yaw_joint", "knee_joint", "wrist_pitch_joint", "wrist_roll", "wrist_yaw", "gripper")
# ARM_LINK_BODIES và FINGER_BODIES trong assets/mybimanual.py.
COLLIDING = ("hip_pitch_link_1", "hip_roll_link_1", "hip_yaw_link_1", "knee_link_1", "wrist_pitch_1", "wrist_roll_link_1", "gripper_base_1", "l_gripper_1", "r_gripper_1")
TOUCHING_BY_DESIGN = ("hip_pitch_link_1", "hip_roll_link_1", "hip_yaw_link_1")
# Tay trái chạm tay phải và môi trường, không tự chạm các đoạn của chính nó.
COLLISION_BITS = {"left": ("1", "6"), "right": ("2", "5"), "environment": ("4", "7")}


def numbers(values, digits):
    return " ".join(f"{v:.{digits}f}".rstrip("0").rstrip(".") for v in np.ravel(values))


def reduce(mesh, triangles):
    return mesh.simplify_quadric_decimation(face_count=triangles) if len(mesh.faces) > triangles else mesh


def reduce_visual(mesh, original):
    """Giảm tam giác mà giữ mép và chỗ nối. Cách của reduce() xé rách những mặt mỏng, dài của lưới CAD."""
    for triangles in TRIANGLE_STEPS:
        if len(mesh.faces) <= triangles:
            return mesh
        work = pymeshlab.MeshSet(verbose=False)
        work.add_mesh(pymeshlab.Mesh(mesh.vertices * 1000, mesh.faces))
        work.meshing_decimation_quadric_edge_collapse(
            targetfacenum=triangles, qualitythr=0.3, preserveboundary=True, boundaryweight=2.0,
            preservenormal=True, preservetopology=True, planarquadric=True, optimalplacement=True)
        result = work.current_mesh()
        smaller = trimesh.Trimesh(result.vertex_matrix() / 1000, result.face_matrix(), process=False)
        if lost_surface(original, smaller) <= MAX_LOST:
            break
    return smaller


def lost_surface(original, mesh, rays=110, tolerance=0.003):
    """Phần bề mặt nhìn thấy được bị thủng, từ 0 đến 1: tia trúng lưới gốc nhưng lọt qua hoặc trúng sâu hơn 3 mm ở lưới mới."""
    lost = total = 0
    center, reach = original.bounds.mean(axis=0), original.extents.max() * 0.75
    grid = np.stack(np.meshgrid(*[np.linspace(-reach, reach, rays)] * 2), axis=-1).reshape(-1, 2)
    for view in trimesh.creation.icosphere(subdivisions=1).vertices:
        right = np.cross(view, [0, 0, 1] if abs(view[2]) < 0.9 else [1, 0, 0])
        right /= np.linalg.norm(right)
        origins = center + view * reach * 4 + grid[:, :1] * right + grid[:, 1:] * np.cross(view, right)
        depths = []
        for surface in (original, mesh):
            points, ray, face = surface.ray.intersects_location(origins, np.tile(-view, (len(origins), 1)))
            facing = surface.face_normals[face] @ view > 0  # web chỉ vẽ mặt trước
            depth = np.full(len(origins), np.inf)
            np.minimum.at(depth, ray[facing], ((origins[ray] - points) @ view)[facing])
            depths.append(depth)
        seen = np.isfinite(depths[0])
        total += seen.sum()
        lost += (seen & (depths[1] > depths[0] + tolerance)).sum()
    return lost / total


def outer_surface(mesh):
    """Giữ những mặt nhìn thấy được từ bên ngoài. Bên trong động cơ có rất nhiều chi tiết không bao giờ lộ ra."""
    directions = trimesh.creation.icosphere(subdivisions=2).vertices
    normals, visible = mesh.face_normals, np.zeros(len(mesh.faces), dtype=bool)
    # Xét cả góc và cạnh: tam giác lớn có thể bị che ở giữa mà vẫn lộ ở rìa.
    for weights in ((1, 1, 1), (18, 1, 1), (1, 18, 1), (1, 1, 18), (9, 9, 2), (2, 9, 9), (9, 2, 9)):
        points = np.einsum("k,fkd->fd", np.array(weights) / sum(weights), mesh.triangles)
        for direction in directions:
            for side in (1, -1):
                candidates = np.flatnonzero(~visible & (normals @ direction * side > 0.05))
                origins = points[candidates] + normals[candidates] * side * 2e-5
                blocked = mesh.ray.intersects_any(origins, np.tile(direction, (len(candidates), 1)))
                visible[candidates[~blocked]] = True
    outer = mesh.submesh([np.flatnonzero(visible)], append=True)
    outer.merge_vertices()
    return outer


class MeshLibrary:
    """Đổi các file STL thành lưới nhúng trong XML, mỗi lưới một lần."""

    def __init__(self, root, folder):
        self.asset = root.find("asset")
        self.sources = {m.get("name"): (folder / Path(m.get("file")).name, float(m.get("scale", "1 1 1").split()[0])) for m in self.asset.findall("mesh")}
        for child in list(self.asset):
            self.asset.remove(child)
        self.added = set()

    def visual(self, name):
        if name in self.added:
            return name
        original = self._load(name)
        mesh = reduce_visual(outer_surface(original), original)
        print(f"  {name}: {len(mesh.faces)} tam giác, mất {lost_surface(original, mesh):.2%} bề mặt")
        return self._embed(name, mesh, inertia="shell")

    def collision(self, name):
        return self._embed(f"{name}_hull", reduce(self._load(name).convex_hull, MAX_HULL_TRIANGLES).convex_hull, maxhullvert="64")

    def _load(self, name):
        path, scale = self.sources[name]
        mesh = trimesh.load(path)
        mesh.merge_vertices()
        mesh.apply_scale(scale)
        return mesh

    def _embed(self, name, mesh, **attributes):
        if name not in self.added:
            self.added.add(name)
            ET.SubElement(self.asset, "mesh", name=name, vertex=numbers(mesh.vertices, 4), face=" ".join(map(str, np.ravel(mesh.faces))), **attributes)
        return name


def color_of(mesh_name):
    return CHARCOAL if mesh_name.startswith(MOTORS_AND_BATTERY) else SILVER


def use_visual(geom, meshes):
    geom.set("mesh", meshes.visual(geom.get("mesh")))
    geom.set("rgba", color_of(geom.get("mesh")))


def hide(geom):
    geom.set("rgba", "0 0 0 0")
    geom.set("group", "3")


def flatten(path):
    """Để MuJoCo tự đọc file gốc (kể cả include và URDF), rồi lấy lại dưới dạng MJCF."""
    spec = mujoco.MjSpec.from_file(str(path))
    original = spec.compile()
    root = ET.fromstring(spec.to_xml())
    root.find("compiler").attrib.pop("meshdir", None)
    return root, original


def import_biped(repo):
    model = repo / "src/module/sim_module/model"
    root, original = flatten(model / "mjcf/minibot_flat.xml")
    meshes = MeshLibrary(root, model / "meshes")
    for body in root.iter("body"):
        for geom in list(body.findall("geom")):
            collides = geom.get("class") == "collision"
            if geom.get("type") == "mesh" and geom.get("group") == "1":
                use_visual(geom, meshes)
            elif collides:
                if geom.get("type") == "mesh":
                    geom.set("mesh", meshes.collision(geom.get("mesh")))
                hide(geom)
            else:
                body.remove(geom)
    floor = root.find("worldbody/geom[@name='floor']")
    floor.attrib.pop("material", None)
    floor.set("rgba", "0.86 0.89 0.93 1")
    for section in ("sensor", "visual"):
        for element in root.findall(section):
            root.remove(element)
    write(root, "biped.xml", original)


def import_arms(repo):
    assets = repo / "src/mybimanual_isaac_lab/tasks/manager_based/manipulation/assets/Mybimanual"
    root, original = flatten(assets / "urdf/mybimanual.urdf")
    meshes = MeshLibrary(root, assets / "meshes")
    option = root.find("option")
    option = ET.SubElement(root, "option") if option is None else option
    option.attrib.update(timestep="0.002", integrator="implicitfast", cone="elliptic", impratio="10")
    world = root.find("worldbody")
    world.find("body").set("pos", f"0 0 {ARM_BASE_HEIGHT}")

    contact = root.find("contact")
    contact = ET.SubElement(root, "contact") if contact is None else contact
    actuator = ET.SubElement(root, "actuator")
    for body in root.iter("body"):
        name = body.get("name")
        side, _, part = name.partition("_")
        for geom in list(body.findall("geom")):
            if geom.get("contype") == "0":
                use_visual(geom, meshes)
            elif name == "base_link" or part in COLLIDING:
                geom.set("mesh", meshes.collision(geom.get("mesh")))
                geom.set("contype", COLLISION_BITS.get(side, COLLISION_BITS["environment"])[0])
                geom.set("conaffinity", COLLISION_BITS.get(side, COLLISION_BITS["environment"])[1])
                geom.set("mass", "0")
                if part in ("l_gripper_1", "r_gripper_1"):
                    geom.attrib.update(friction="1.5 0.02 0.001", condim="4", solref="0.006 1", priority="1")
                hide(geom)
            else:
                body.remove(geom)
        for joint in body.findall("joint"):
            slide = joint.get("type") == "slide"
            joint.attrib.update(armature="0.05" if slide else "0.01", damping="0.5" if slide else "0.05")
        if part in TOUCHING_BY_DESIGN:
            ET.SubElement(contact, "exclude", body1="base_link", body2=name)
        if part == "tcp":
            ET.SubElement(body, "site", name=name, size="0.004", rgba="0 0 0 0")
    for equality in root.iter("equality"):
        for coupling in equality:
            coupling.set("solref", "0.005 1")
    for side in ("left", "right"):
        for joint in DRIVEN:
            ET.SubElement(actuator, "motor", name=f"{side}_{joint}", joint=f"{side}_{joint}")
    world.append(ET.Comment("SCENE"))
    write(root, "arms.xml", original)


def write(root, name, original):
    ET.indent(root)
    text = ET.tostring(root, encoding="unicode") + "\n"
    imported = mujoco.MjModel.from_xml_string(text)
    for field in ("body_mass", "body_inertia", "body_ipos", "jnt_axis", "jnt_range", "jnt_pos"):
        difference = np.abs(getattr(imported, field) - getattr(original, field)).max()
        assert difference < 1e-5, f"{name}: {field} lệch file gốc {difference}"
    (ASSETS / name).write_text(text, encoding="utf-8")
    print(f"{name}: {len(text) / 1e6:.2f} MB, {imported.nmeshface} tam giác, khớp và khối lượng trùng file gốc")


if __name__ == "__main__":
    import_biped(Path(sys.argv[1]))
    import_arms(Path(sys.argv[2]))
