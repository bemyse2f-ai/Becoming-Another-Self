const videoEl = document.getElementById("inputVideo");
const handCanvas = document.getElementById("handCanvas");
const fxCanvas = document.getElementById("fxCanvas");
const skillNameEl = document.getElementById("skillName");
const gestureDebugEl = document.getElementById("gestureDebug");

const handCtx = handCanvas.getContext("2d");
const fxCtx = fxCanvas.getContext("2d");

const state = {
  lastGesture: "none",
  lastSkillAt: 0,
  effects: [],
};

function resizeCanvas() {
  const { clientWidth, clientHeight } = handCanvas;
  handCanvas.width = clientWidth;
  handCanvas.height = clientHeight;
  fxCanvas.width = clientWidth;
  fxCanvas.height = clientHeight;
}
window.addEventListener("resize", resizeCanvas);
setTimeout(resizeCanvas, 100);

function fingerExtended(landmarks, tip, pip) {
  return landmarks[tip].y < landmarks[pip].y;
}

function detectGesture(landmarks) {
  const indexUp = fingerExtended(landmarks, 8, 6);
  const middleUp = fingerExtended(landmarks, 12, 10);
  const ringUp = fingerExtended(landmarks, 16, 14);
  const pinkyUp = fingerExtended(landmarks, 20, 18);

  const upCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;

  if (upCount === 0) return "fist";
  if (upCount >= 4) return "palm";
  if (indexUp && middleUp && !ringUp && !pinkyUp) return "sword";
  return "unknown";
}

function launchSkill(gesture, x, y) {
  const now = performance.now();
  if (state.lastGesture === gesture && now - state.lastSkillAt < 700) return;
  state.lastGesture = gesture;
  state.lastSkillAt = now;

  if (gesture === "fist") {
    skillNameEl.textContent = "降龙掌劲";
    state.effects.push({ type: "wave", x, y, t: now });
  } else if (gesture === "palm") {
    skillNameEl.textContent = "太极护体";
    state.effects.push({ type: "shield", x, y, t: now });
  } else if (gesture === "sword") {
    skillNameEl.textContent = "御剑诀";
    state.effects.push({ type: "sword", x, y, t: now });
  }
}

function drawEffects() {
  const now = performance.now();
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

  state.effects = state.effects.filter((e) => now - e.t < 1200);
  for (const e of state.effects) {
    const age = (now - e.t) / 1200;
    const alpha = 1 - age;

    if (e.type === "wave") {
      const r = 40 + age * 220;
      fxCtx.strokeStyle = `rgba(255, 190, 80, ${alpha})`;
      fxCtx.lineWidth = 5 - age * 3;
      fxCtx.beginPath();
      fxCtx.arc(e.x, e.y, r, 0, Math.PI * 2);
      fxCtx.stroke();
    }

    if (e.type === "shield") {
      const r = 70 + Math.sin(age * 20) * 10;
      fxCtx.strokeStyle = `rgba(120, 220, 255, ${alpha})`;
      fxCtx.lineWidth = 4;
      fxCtx.beginPath();
      fxCtx.arc(e.x, e.y, r, 0, Math.PI * 2);
      fxCtx.stroke();
    }

    if (e.type === "sword") {
      fxCtx.strokeStyle = `rgba(180, 220, 255, ${alpha})`;
      fxCtx.lineWidth = 3;
      fxCtx.beginPath();
      fxCtx.moveTo(e.x - 110 * age, e.y + 60 * age);
      fxCtx.lineTo(e.x + 130 * age, e.y - 80 * age);
      fxCtx.stroke();
    }
  }
  requestAnimationFrame(drawEffects);
}

const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6,
});

hands.onResults((results) => {
  handCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);

  if (!results.multiHandLandmarks?.length) {
    gestureDebugEl.textContent = "未检测到手";
    return;
  }

  for (const landmarks of results.multiHandLandmarks) {
    drawConnectors(handCtx, landmarks, HAND_CONNECTIONS, {
      color: "#f6c56f",
      lineWidth: 2,
    });
    drawLandmarks(handCtx, landmarks, { color: "#ffd166", lineWidth: 1, radius: 3 });

    const gesture = detectGesture(landmarks);
    gestureDebugEl.textContent = `检测结果：${gesture}`;

    const center = landmarks[9];
    const x = center.x * fxCanvas.width;
    const y = center.y * fxCanvas.height;

    launchSkill(gesture, x, y);
  }
});

const camera = new Camera(videoEl, {
  onFrame: async () => {
    await hands.send({ image: videoEl });
  },
  width: 1280,
  height: 720,
});

camera.start();
drawEffects();
