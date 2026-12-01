var CAMERA = {
  min: -35.2,
  max: 27.2,
  x: Math.log10(1.7),
  target: Math.log10(1.7),
  tween: null
};

var VIEW = { yaw: 0, pitch: 0 };

function orbitBy(dx, dy) {
  VIEW.yaw = Math.max(-0.95, Math.min(0.95, VIEW.yaw + dx * 0.005));
  VIEW.pitch = Math.max(-0.55, Math.min(0.55, VIEW.pitch + dy * 0.004));
}

var reducedMotion = false;
var pinned = null;

function clampExp(x) {
  return Math.max(CAMERA.min, Math.min(CAMERA.max, x));
}

function cancelTween() {
  CAMERA.tween = null;
}

function syncReducedMotion() {
  if (typeof matchMedia !== "function") return;
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    CAMERA.x = CAMERA.target;
    CAMERA.tween = null;
  }
}

function setTarget(x, jump) {
  CAMERA.target = clampExp(x);
  syncReducedMotion();
  if (reducedMotion) {
    CAMERA.x = CAMERA.target;
    CAMERA.tween = null;
    return;
  }
  var dx = Math.abs(CAMERA.target - CAMERA.x);
  if (jump && dx > 0.6) {
    CAMERA.tween = {
      from: CAMERA.x,
      to: CAMERA.target,
      t0: performance.now(),
      dur: 700
    };
  } else {
    CAMERA.tween = null;
  }
}

function cameraTick(dt, now) {
  syncReducedMotion();
  if (CAMERA.tween) {
    var u = Math.min(1, (now - CAMERA.tween.t0) / CAMERA.tween.dur);
    var e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    CAMERA.x = CAMERA.tween.from + (CAMERA.tween.to - CAMERA.tween.from) * e;
    if (u >= 1) {
      CAMERA.x = CAMERA.tween.to;
      CAMERA.tween = null;
    }
    return true;
  }
  var k = 1 - Math.exp(-dt / 140);
  CAMERA.x += (CAMERA.target - CAMERA.x) * k;
  return Math.abs(CAMERA.x - CAMERA.target) > 0.0008;
}

function nearestObject(x) {
  var best = OBJECTS[0];
  var bestD = Infinity;
  for (var i = 0; i < OBJECTS.length; i++) {
    var d = Math.abs(Math.log10(OBJECTS[i].metres) - x);
    if (d < bestD) {
      bestD = d;
      best = OBJECTS[i];
    }
  }
  return best;
}

function currentFocus() {
  if (pinned && BY_ID[pinned]) {
    var o = BY_ID[pinned];
    if (CAMERA.tween) return o;
    if (Math.abs(Math.log10(o.metres) - CAMERA.x) < 0.55) return o;
  }
  return nearestObject(CAMERA.x);
}

function releasePinIfFar() {
  if (!pinned || !BY_ID[pinned]) return;
  if (Math.abs(Math.log10(BY_ID[pinned].metres) - CAMERA.target) > 0.45) pinned = null;
}
