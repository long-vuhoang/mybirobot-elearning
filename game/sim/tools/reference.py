"""Ghi lại một lượt của từng kỹ năng bằng đúng mã của kho train, để kiểm thử của game/sim so từng bước.

Chạy trong kho mybipedal_rl_lab3, bằng Python có mujoco và onnxruntime:
    python <kho này>/game/sim/tools/reference.py <kho này>/game/sim/assets/reference.json
"""

import base64
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.getcwd(), "scripts"))
import eval_policy as E
import mujoco

# Trường hợp thứ mấy trong eval_policy.py, và ghi bao nhiêu giây: đủ dài để có cú nhảy, cú qua khe và đoạn lấy đà.
CASES = {"hop": ("hop", 2, 3.0), "gapJump": ("gap_jump", 3, 3.0), "skate": ("skate", 4, 3.0)}


def pack(rows):
    return base64.b64encode(np.asarray(rows, dtype="<f8").tobytes()).decode()


out = {"mujoco": mujoco.__version__, "skills": {}}
for name, (skill, case, seconds) in CASES.items():
    scenario = E.SCENARIOS[skill](E.SCENARIOS[skill].cases[case])
    player = E.Player(E.load_model(scenario.skate, scenario.boxes), E.load_policy(f"policies/{skill}.onnx"))
    robot, d = player.robot, player.robot.data
    scenario.start(player, np.random.default_rng(7))
    states, commands, actions, feet = [[*d.qpos, *d.qvel]], [], [], []
    for k in range(round(seconds / E.DT)):
        command = np.asarray(scenario.command(robot, k * E.DT), dtype=float)
        player.step(command)
        states.append([*d.qpos, *d.qvel])
        commands.append(command)
        actions.append(player.action)
        feet.append([*robot.snapshot()["foot_force"], robot.sole_points()[..., 2].min(), float(robot.body_down())])
    out["skills"][name] = {
        "case": case, "nq": len(d.qpos), "nv": len(d.qvel), "steps": len(commands),
        "states": pack(states), "commands": pack(commands), "actions": pack(actions), "feet": pack(feet),
    }  # fmt: skip
json.dump(out, open(sys.argv[1], "w"))
