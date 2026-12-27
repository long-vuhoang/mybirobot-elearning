"""Nhập policy từ Mybipedal-deploy: chép hai file ONNX và tạo packages/sim-core/assets/walk_policy.json.

Chạy lại mỗi khi có policy mới, không cần sửa code SDK:
    pip install pyyaml
    python3 tools/import_policy.py <thư mục Mybipedal-deploy>
"""
import json
import shutil
import sys
import zlib
from pathlib import Path

import yaml

ASSETS = Path(__file__).resolve().parent.parent / "packages/sim-core/assets"
module = Path(sys.argv[1]) / "src/module"
control = yaml.safe_load((module / "control_module/cfg/rl_mybipedal_sim.yaml").read_text(encoding="utf-8"))
joystick = yaml.safe_load((module / "joy_stick_module/cfg/joy_mybipedal.yaml").read_text(encoding="utf-8"))
walk = control["controllers"]["rl_walk"]
step, scales, gait = walk["walk_step_conf"], walk["obs_scales"], walk["gait_command"]
actor, encoder = walk["policy_onnx_conf"], walk["encoder_onnx_conf"]
limit = joystick["twist_pubs"][0]["velocity_limit_ub"]


def copy(source, target):
    """Chép file và trả về tên kèm mã kiểm tra, để phát hiện file ONNX và cấu hình lệch nhau."""
    data = (module / "control_module/policy" / Path(source).name).read_bytes()
    (ASSETS / target).write_bytes(data)
    return {"file": target, "crc32": f"{zlib.crc32(data):08x}"}


config = {
    "formatVersion": 1,
    "name": Path(actor["policy_file"]).stem,
    "actor": copy(actor["policy_file"], "walk_actor.onnx"),
    "encoder": copy(encoder["encoder_file"], "walk_encoder.onnx"),
    "policyHz": round(1 / (step["loop_dt"] * step["decimation"])),
    "joints": walk["joint_list"],
    "defaultPose": walk["init_state"],
    "kp": walk["stiffness"],
    "kd": walk["damping"],
    "torqueLimit": walk["tau_limit"],
    "action": {"scale": step["action_scale"], "clip": actor["actions_clip"]},
    "observation": {
        # Thứ tự này trùng với ComputeObservation() trong rl_controller.cc.
        "terms": [
            {"name": "angular_velocity", "scale": scales["ang_vel"]},
            {"name": "projected_gravity", "scale": 1.0},
            {"name": "joint_position", "scale": scales["dof_pos"]},
            {"name": "joint_velocity", "scale": scales["dof_vel"]},
            {"name": "last_action", "scale": 1.0},
            {"name": "gait_phase", "scale": 1.0},
            {"name": "gait_command", "scale": 1.0},
        ],
        "size": actor["observations_size"],
        "clip": actor["observations_clip"],
        "historyLength": actor["num_hist"],
    },
    "velocityEstimateSize": encoder["est_size"],
    "gait": {"frequency": gait["freq"], "offset": gait["offset"], "duration": gait["duration"], "swingHeight": gait["swing_height"]},
    "lowPassCutoff": walk["lpf_conf"]["wc"],
    "commandLimit": {"vx": limit[0], "vy": limit[1], "wz": limit[2]},
}
out = ASSETS / "walk_policy.json"
out.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Đã nhập policy '{config['name']}' vào {ASSETS}")
