/**
 * Lời giải mẫu theo mã bài. Chỉ dùng cho kiểm thử và tài liệu.
 * Không import file này vào web, nếu không học sinh sẽ xem được đáp án.
 */
export const SOLUTIONS: Record<string, string> = {
  '1.2': `
await robot.start();
await robot.moveBy(cm(30));
`,

  '1.3': `
await robot.start();
await robot.moveBy(cm(100));
await robot.turnBy(deg(90));
await robot.moveBy(cm(100));
`,

  '1.4': `
await robot.start();
for (let i = 0; i < 4; i++) {
  await robot.moveBy(cm(50));
  await robot.turnBy(deg(90));
}
`,

  '1.5': `
await robot.start();
while (!((await robot.getGoal()).distance * 100 < 30)) {
  await robot.moveBy(cm(20));
}
`,

  '1.6': `
await robot.start();
await robot.moveBy(cm(150));
`,

  'T1': `
await robot.start();
await robot.wave("right");
await robot.wave("both");
`,

  'T2': `
await robot.start();
await robot.moveGripper("left", cm(34), cm(12), cm(15));
await robot.closeGripper("left");
await robot.openGripper("left");
await robot.home();
`,

  'T3': `
await robot.start();
await robot.moveGripperTo("left", "cube");
await robot.closeGripper("left");
await robot.moveGripperBy("left", 0, 0, cm(12));
`,

  '2.1': `
await robot.start();
await robot.setJoint("left_hip_pitch", deg(-45));
await robot.setJoint("left_knee", deg(-80));
`,

  '2.4': `
await robot.start();
await robot.setVelocity(cm(50), deg(0));
await robot.wait(5);
await robot.stop();
`,

  '2.5': `
await robot.start();
while (!((await robot.getGoal()).distance * 100 < 25)) {
  if (toDegrees((await robot.getGoal()).bearing) > 15) {
    await robot.setVelocity(cm(0), deg(28));
  } else if (toDegrees((await robot.getGoal()).bearing) < -15) {
    await robot.setVelocity(cm(0), deg(-28));
  } else {
    await robot.setVelocity(cm(50), deg(0));
  }
  await robot.wait(0.2);
}
await robot.stop();
`,

  '2.7': `
await robot.start();
await robot.setVelocity(cm(50), deg(0));
await robot.wait(8);
await robot.stop();
`,

  'T4': `
await robot.start();
await robot.moveGripperTo("both", "tray");
await robot.closeGripper("both");
await robot.moveGripperBy("both", 0, 0, cm(10));
await robot.wait(1);
`,

  'T5': `
await robot.start();
await robot.setJoint("left_shoulder_roll", deg(-100));
await robot.setJoint("right_shoulder_roll", deg(100));
await robot.setJoint("left_elbow", deg(-20));
await robot.home();
`,

  '3.1': `
await robot.start();
for (let i = 0; i < 4; i++) {
  await robot.moveBy(cm(50));
  await robot.turnBy(deg(90));
}
`,

  '3.4': `
await robot.start();
let turning = true;
for (let i = 0; i < 600; i++) {
  const { distance, bearing } = await robot.getGoal();
  if (distance < 0.2) break;
  if (Math.abs(bearing) > 0.5) turning = true;
  if (Math.abs(bearing) < 0.12) turning = false;
  const wz = Math.abs(bearing) > 0.1 ? 0.5 * Math.sign(bearing) : 0;
  await robot.setVelocity(turning ? 0 : 0.5, wz);
  await robot.wait(0.1);
}
await robot.stop();
`,
};
