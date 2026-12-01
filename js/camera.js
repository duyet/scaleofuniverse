var CAMERA = {
  min: -35.2,
  max: 27.2,
  x: Math.log10(1.7),
  target: Math.log10(1.7),
  tween: null
};

var VIEW = { yaw: 0.68, pitch: -0.30, user: false };

function orbitBy(dx, dy) {
  VIEW.user = true;
  VIEW.yaw = Math.max(-0.95, Math.min(0.95, VIEW.yaw + dx * 0.005));
  VIEW.pitch = Math.max(-0.55, Math.min(0.55, VIEW.pitch + dy * 0.004));
}

var x0 = Math.log10(1.7);

function kToX(k) {
  return x0 + Math.log(k);
}

function xToK(x) {
  return Math.exp(x - x0);
}

function syncZoom() {
  if (typeof STAGE === "undefined" || !STAGE.canvas || typeof d3 === "undefined") return;
  STAGE.canvas.__zoom = d3.zoomIdentity.scale(xToK(CAMERA.target));
}

function driftView(now) {
  if (VIEW.user || reducedMotion) return false;
  VIEW.yaw = 0.68 + Math.sin(now / 3800) * 0.22;
  VIEW.pitch = -0.30 + Math.sin(now / 5400) * 0.06;
  return true;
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
  } else {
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
  syncZoom();
}

function cameraTick(dt, now) {
  syncReducedMotion();
  if (CAMERA.tween) {
    var u = Math.min(1, (now - CAMERA.tween.t0) / CAMERA.tween.dur);
    var e = d3.easeCubicInOut(u);
    CAMERA.x = d3.interpolateNumber(CAMERA.tween.from, CAMERA.tween.to)(e);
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
