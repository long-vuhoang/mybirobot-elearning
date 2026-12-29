"""Đóng gói lưới ba loại động cơ của MyBipedal cho phần lắp robot. Lưới gốc lấy từ kho mybipedal_rl_lab.

Chạy bằng Python có vtk, ví dụ môi trường của Isaac Lab:
    python game/build/tools/motors.py <kho mybipedal_rl_lab>
Ra tệp game/build/src/motors.bin, cùng định dạng với robots/*.bin của web/scene3d.

Mỗi động cơ được dời tâm về gốc và xoay cho trục hướng theo +y. Chỗ gắn từng cái trên robot nằm ở MOUNTS trong parts.ts;
script in ra số đo gốc để đối chiếu.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
import vtk
from vtk.util.numpy_support import vtk_to_numpy

MESHES = Path(sys.argv[1]) / 'exts/bipedal_locomotion/bipedal_locomotion/assets/usd/SF_MYBIPEDAL/meshes'
OUT = Path(__file__).resolve().parent.parent / 'src/motors.bin'
# Tên loại, tệp mẫu, và phép xoay đưa trục động cơ về +y.
SAME, Z_TO_Y = np.eye(3), np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])
SHAPES = [('rs02', 'RS02_1_1', SAME), ('rs05', 'RS05_1_1', Z_TO_Y), ('rs00', 'RS00_1_1', SAME)]
TRIANGLES = 2600


def read(name):
    reader = vtk.vtkSTLReader()
    reader.SetFileName(str(MESHES / f'{name}.stl'))
    reader.Update()
    return reader


def arrays(mesh):
    return vtk_to_numpy(mesh.GetPoints().GetData()).astype(float), vtk_to_numpy(mesh.GetPolys().GetData()).reshape(-1, 4)[:, 1:]


chunks, size, meshes = [], 0, []


def add(data):
    global size
    raw = data.tobytes()
    raw += b'\0' * (-len(raw) % 4)
    at, size = size, size + len(raw)
    chunks.append(raw)
    return at


for part, file, turn in SHAPES:
    reader = read(file)
    clean = vtk.vtkCleanPolyData()
    clean.SetInputConnection(reader.GetOutputPort())
    fewer = vtk.vtkQuadricDecimation()
    fewer.SetInputConnection(clean.GetOutputPort())
    fewer.VolumePreservationOn()
    fewer.SetTargetReduction(1 - TRIANGLES / reader.GetOutput().GetNumberOfCells())
    fewer.Update()
    points, triangles = arrays(fewer.GetOutput())
    middle = (points.min(0) + points.max(0)) / 2
    points = (points - middle) @ turn.T / 1000
    low, step = points.min(0), (points.max(0) - points.min(0)) / 65535
    meshes.append({
        'part': part, 'dark': True, 'body': '', 'offset': [], 'low': low.tolist(), 'step': step.tolist(),
        'vertices': [add(np.round((points - low) / step).astype('<u2')), points.size],
        'indices': [add(triangles.astype('<u2')), triangles.size],
    })
    print(part, len(triangles), 'tam giác, cỡ', np.round(np.ptp(points, 0) * 1000, 1), 'mm')

for name in ['RS02_1_1', 'RS02_4_1', 'RS05_1_1', 'RS00_1_1', 'RS00_2_1', 'RS02_2_1', 'RS02_3_1', 'RS05_2_1', 'RS00_3_1', 'RS00_4_1']:
    points, _ = arrays(read(name).GetOutput())
    print(name, 'tâm', np.round((points.min(0) + points.max(0)) / 2, 1), 'mm trong hệ của thân')

header = json.dumps({'source': 0, 'hz': 1, 'frames': 0, 'poses': 0, 'meshes': meshes}).encode()
header += b' ' * (-len(header) % 4)
OUT.write_bytes(struct.pack('<I', len(header)) + header + b''.join(chunks))
print(OUT.name, OUT.stat().st_size, 'byte')
