var STAGE = {
  canvas: null,
  ctx: null,
  drawn: [],
  w: 1,
  h: 1,
  wash: [18, 17, 14],
  cx: 0,
  cy: 0,
  anchorX: null,
  anchorY: null,
  settling: false
};

var BANDS = [
  { max: -24, name: "Quantum", rgb: [28, 22, 32] },
  { max: -15, name: "Particles", rgb: [20, 26, 34] },
  { max: -10, name: "Atoms", rgb: [18, 30, 28] },
  { max: -6, name: "Molecules", rgb: [30, 26, 20] },
  { max: -3, name: "Cells", rgb: [34, 24, 22] },
  { max: 3, name: "Everyday", rgb: [30, 26, 20] },
  { max: 7, name: "Worlds", rgb: [20, 28, 32] },
  { max: 12, name: "Solar system", rgb: [34, 26, 18] },
  { max: 21, name: "Stars and galaxies", rgb: [18, 22, 36] },
  { max: Infinity, name: "Cosmic web", rgb: [16, 24, 30] }
];

function bandAt(x) {
  for (var i = 0; i < BANDS.length; i++) {
    if (x < BANDS[i].max) return BANDS[i];
  }
  return BANDS[BANDS.length - 1];
}

function initStage() {
  STAGE.canvas = document.getElementById("stage");
  STAGE.ctx = STAGE.canvas.getContext("2d");
  resizeStage();
}

function resizeStage() {
  var c = STAGE.canvas;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  STAGE.w = c.clientWidth || window.innerWidth;
  STAGE.h = c.clientHeight || window.innerHeight;
  c.width = Math.max(1, Math.round(STAGE.w * dpr));
  c.height = Math.max(1, Math.round(STAGE.h * dpr));
  STAGE.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function circleHits(x, y, r, w, h) {
  var nx = Math.max(0, Math.min(w, x));
  var ny = Math.max(0, Math.min(h, y));
  var dx = x - nx;
  var dy = y - ny;
  return dx * dx + dy * dy <= r * r;
}

function ringHits(x, y, r, w, h) {
  var corners = [[0, 0], [w, 0], [0, h], [w, h]];
  var inside = 0;
  for (var i = 0; i < 4; i++) {
    var dx = corners[i][0] - x;
    var dy = corners[i][1] - y;
    if (dx * dx + dy * dy <= r * r) inside++;
  }
  if (inside > 0 && inside < 4) return true;
  var nx = Math.max(0, Math.min(w, x));
  var ny = Math.max(0, Math.min(h, y));
  var dist = Math.hypot(x - nx, y - ny);
  if (inside === 0) return Math.abs(dist - r) < Math.hypot(w, h) * 0.15 + 24;
  return false;
}

var sprites = {};
var plates = {};
var depthToPersp = d3.scaleLinear().domain([-1.6, 0, 1.6]).range([1.45, 1, 0.55]).clamp(true);

function placeObject(ux, uy, logDiff, zScale) {
  var x = ux * zScale;
  var y = uy * zScale;
  var z = logDiff * Math.max(zScale, 1.15);
  var cyaw = Math.cos(VIEW.yaw);
  var syaw = Math.sin(VIEW.yaw);
  var x1 = x * cyaw + z * syaw;
  var z1 = -x * syaw + z * cyaw;
  var cp = Math.cos(VIEW.pitch);
  var sp = Math.sin(VIEW.pitch);
  var y1 = y * cp - z1 * sp;
  var z2 = y * sp + z1 * cp;
  var persp = depthToPersp(z2 - z);
  return { x: x1 * persp, y: y1 * persp, z: z2, z0: z, persp: persp };
}

var PLATE_SKIP = {
  planck: 1,
  neutrino: 1,
  "lhc-proton": 1,
  quark: 1,
  gamma: 1,
  "light-minute": 1,
  au: 1,
  "light-year": 1,
  "moon-orbit": 1,
  "earth-orbit": 1,
  "neptune-orbit": 1,
  heliopause: 1,
  oort: 1,
  "andromeda-distance": 1,
  "sloan-wall": 1,
  "huge-lqg": 1,
  "hercules-wall": 1
};

function plateFor(id) {
  if (PLATE_SKIP[id]) return { ready: false, failed: true };
  var plate = plates[id];
  if (plate) return plate;
  var img = new Image();
  plate = { img: img, ready: false, failed: false };
  img.onload = function () {
    plate.ready = true;
    if (typeof requestRender === "function") requestRender();
  };
  img.onerror = function () {
    plate.failed = true;
  };
  img.src = "img/plates/" + id + ".png?v=6";
  plates[id] = plate;
  return plate;
}

function spriteFor(obj) {
  var cached = sprites[obj.id];
  if (cached) return cached;
  var size = 256;
  var c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  var g = c.getContext("2d");
  g.translate(size / 2, size / 2);
  (PAINTERS[obj.glyph] || PAINTERS.point)(g, size / 2, obj);
  sprites[obj.id] = c;
  return c;
}

function fadeAlpha(r) {
  return r < 2 ? 0 : Math.max(0, Math.min(1, (r - 2) / 16));
}

function drawStage() {
  var ctx = STAGE.ctx;
  var w = STAGE.w;
  var h = STAGE.h;
  var band = bandAt(CAMERA.x);
  var wash = STAGE.wash;
  for (var i = 0; i < 3; i++) wash[i] += (band.rgb[i] - wash[i]) * 0.08;

  var g = ctx.createRadialGradient(w * 0.42, h * 0.45, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  g.addColorStop(0, "rgb(" + wash[0].toFixed(0) + "," + wash[1].toFixed(0) + "," + wash[2].toFixed(0) + ")");
  g.addColorStop(1, "#0c0b09");
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (CAMERA.x > 5) {
    var starA = Math.max(0, Math.min(1, (CAMERA.x - 5) / 8));
    var field = seedRand("starfield");
    ctx.save();
    for (var s = 0; s < 110; s++) {
      var sx = field() * w;
      var sy = field() * h;
      var bright = field();
      ctx.globalAlpha = starA * (0.35 + bright * 0.65);
      ctx.fillStyle = bright > 0.9 ? "#f7f1e4" : "#d5deee";
      var sr = bright > 0.97 ? 1.7 : 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  var vmin = Math.min(w, h);
  var comfort = vmin * 0.30;
  var wide = w >= 800;
  var cx = w * (wide ? 0.4 : 0.5);
  var cy = h * (wide ? 0.47 : 0.4);
  var spread = vmin * 0.50;
  STAGE.cx = cx;
  STAGE.cy = cy;

  var focusNow = currentFocus();
  var focusLog = Math.log10(focusNow.metres) - CAMERA.x;
  var focusPlaced = placeObject(focusNow.ux, focusNow.uy, focusLog, Math.pow(10, focusLog));
  var anchorX = cx - focusPlaced.x * spread;
  var anchorY = cy - focusPlaced.y * spread;
  if (STAGE.anchorX == null || reducedMotion) {
    STAGE.anchorX = anchorX;
    STAGE.anchorY = anchorY;
    STAGE.settling = false;
  } else {
    STAGE.anchorX += (anchorX - STAGE.anchorX) * 0.22;
    STAGE.anchorY += (anchorY - STAGE.anchorY) * 0.22;
    STAGE.settling = Math.abs(STAGE.anchorX - anchorX) + Math.abs(STAGE.anchorY - anchorY) > 0.6;
  }

  var list = [];
  for (var n = 0; n < OBJECTS.length; n++) {
    var o = OBJECTS[n];
    var logDiff = Math.log10(o.metres) - CAMERA.x;
    if (logDiff < -2.7 || logDiff > 1.3) continue;
    var z = Math.pow(10, logDiff);
    var measured = (comfort * Math.pow(10, logDiff)) / 2;
    if (o.id !== focusNow.id && measured < 13) continue;
    if (measured < 1.2) continue;
    var placed = placeObject(o.ux, o.uy, logDiff, z);
    var radius = o.id === focusNow.id ? measured : measured * placed.persp;
    var px = STAGE.anchorX + placed.x * spread;
    var py = STAGE.anchorY + placed.y * spread;
    var limb = logDiff > 0.18;
    var alpha = fadeAlpha(radius);
    if (limb) alpha = Math.max(alpha, 0.55);
    if (alpha < 0.04) continue;
    if (VIEW.yaw || VIEW.pitch) {
      var rel = (placed.z0 - placed.z) / Math.max(0.5, Math.abs(placed.z0));
      alpha *= Math.max(0.55, Math.min(1, 0.88 + rel * 0.2));
    }
    list.push({ obj: o, x: px, y: py, r: radius, a: alpha, logDiff: logDiff, limb: limb, depth: placed.z, focus: o.id === focusNow.id });
  }
  var limbItems = [];
  for (var li = 0; li < list.length; li++) {
    if (list[li].limb) limbItems.push(list[li]);
  }
  if (limbItems.length > 2) {
    limbItems.sort(function (a, b) { return a.logDiff - b.logDiff; });
    var keepLimb = {};
    keepLimb[limbItems[0].obj.id] = 1;
    keepLimb[limbItems[1].obj.id] = 1;
    list = list.filter(function (item) { return !item.limb || keepLimb[item.obj.id]; });
  }
  parkLimbs(list);
  settleBodies(list, w, h, wide);
  list = list.filter(function (item) {
    if (item.limb) return ringHits(item.x, item.y, item.r, w, h);
    return circleHits(item.x, item.y, item.r, w, h);
  });
  list.sort(function (a, b) { return b.depth - a.depth; });

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  for (var k = 0; k < list.length; k++) {
    var item = list[k];
    ctx.save();
    if (item.limb) {
      ctx.globalAlpha = Math.min(0.8, item.a);
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
      ctx.strokeStyle = item.obj.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      var glyph = item.obj.glyph;
      var airborne = glyph === "disc" || glyph === "spiral" || glyph === "cluster" || glyph === "horizon" || glyph === "ring" || glyph === "point";
      if (CAMERA.x < 5.2 && !airborne && item.r < vmin * 0.34) {
        ctx.save();
        ctx.translate(item.x, item.y + item.r * 0.62);
        ctx.scale(1, 0.22);
        ctx.beginPath();
        ctx.arc(0, 0, item.r * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = "#000";
        ctx.globalAlpha = 0.22 * item.a;
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = item.a;
      var plate = plateFor(item.obj.id);
      if (plate.ready) {
        ctx.drawImage(plate.img, item.x - item.r, item.y - item.r, item.r * 2, item.r * 2);
      } else if (item.obj.id === focusNow.id) {
        ctx.translate(item.x, item.y);
        var painter = PAINTERS[item.obj.glyph] || PAINTERS.point;
        painter(ctx, item.r, item.obj);
      } else {
        var sprite = spriteFor(item.obj);
        ctx.drawImage(sprite, item.x - item.r, item.y - item.r, item.r * 2, item.r * 2);
      }
    }
    ctx.restore();
  }

  var focus = focusNow;
  var focusItem = null;
  for (var f = 0; f < list.length; f++) {
    if (list[f].obj.id === focus.id) focusItem = list[f];
  }
  if (focusItem && !focusItem.limb && focusItem.r < vmin * 1.2) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = "#c4a574";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(focusItem.x, focusItem.y, focusItem.r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  var nearestD = Math.abs(Math.log10(focus.metres) - CAMERA.x);
  if (nearestD > 0.35) {
    ctx.save();
    ctx.strokeStyle = "rgba(196,165,116,0.55)";
    ctx.setLineDash([3, 7]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, comfort / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawLabels(ctx, list, focus, w, h, wide);
  STAGE.drawn = list;
}

function parkLimbs(list) {
  var focus = null;
  var limbs = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].focus) focus = list[i];
    if (list[i].limb) limbs.push(list[i]);
  }
  if (!focus) return;
  limbs.sort(function (a, b) { return a.logDiff - b.logDiff; });
  for (var k = 0; k < limbs.length; k++) {
    var item = limbs[k];
    if (item === focus) continue;
    var dx = item.x - focus.x;
    var dy = item.y - focus.y;
    var dist = Math.hypot(dx, dy) || 1;
    var keep = Math.max(0, item.r - focus.r - 48 - k * 26);
    if (dist > keep) {
      item.x = focus.x + (dx / dist) * keep;
      item.y = focus.y + (dy / dist) * keep;
    }
  }
}

function settleBodies(list, w, h, wide) {
  var bodies = [];
  var focus = null;
  for (var i = 0; i < list.length; i++) {
    if (list[i].limb) continue;
    bodies.push(list[i]);
    if (list[i].focus) focus = list[i];
  }
  var left = 24;
  var top = wide ? 148 : 112;
  var right = wide ? w - 336 : w - 16;
  var bottom = wide ? h - 86 : h * 0.56;
  for (var iter = 0; iter < 14; iter++) {
    for (var a = 0; a < bodies.length; a++) {
      for (var b = a + 1; b < bodies.length; b++) {
        var A = bodies[a];
        var B = bodies[b];
        var dx = B.x - A.x;
        var dy = B.y - A.y;
        var dist = Math.hypot(dx, dy);
        var big = Math.max(A.r, B.r);
        var small = Math.min(A.r, B.r);
        var need = small < big * 0.45 ? big * 0.92 + small + 18 : A.r + B.r + 26;
        if (dist >= need) continue;
        if (dist < 0.5) {
          var ang = a * 2.399 + b + iter;
          dx = Math.cos(ang);
          dy = Math.sin(ang);
          dist = 1;
        }
        var ux = dx / dist;
        var uy = dy / dist;
        var push = need - dist;
        if (A === focus) {
          B.x += ux * push;
          B.y += uy * push;
        } else if (B === focus) {
          A.x -= ux * push;
          A.y -= uy * push;
        } else {
          A.x -= ux * push * 0.5;
          A.y -= uy * push * 0.5;
          B.x += ux * push * 0.5;
          B.y += uy * push * 0.5;
        }
      }
    }
    for (var k = 0; k < bodies.length; k++) {
      var item = bodies[k];
      if (item === focus) continue;
      var nearStage = item.x > left - item.r - 80 && item.x < right + item.r + 80 && item.y > top - item.r - 80 && item.y < bottom + item.r + 80;
      if (!nearStage) continue;
      var pad = Math.min(28, item.r * 0.3);
      if (item.x < left + pad) item.x = left + pad;
      if (item.x > right - pad) item.x = right - pad;
      var minY = top + pad;
      if (item.r < 100) minY = Math.max(minY, wide ? 176 : 132);
      if (item.y < minY) item.y = minY;
      if (item.y > bottom - pad) item.y = bottom - pad;
    }
  }
}

function drawLabels(ctx, list, focus, w, h, wide) {
  var cells = {};
  var focusItem = null;
  var limbs = [];
  for (var fi = 0; fi < list.length; fi++) {
    if (list[fi].limb) limbs.push(list[fi]);
    else if (list[fi].obj.id === focus.id) focusItem = list[fi];
  }
  limbs.sort(function (a, b) { return a.logDiff - b.logDiff; });
  var labeled = list.filter(function (item) {
    return !item.limb && item.r > 16 && item.r < Math.min(w, h) * 0.9 && item.a > 0.45;
  });
  if (limbs[0]) labeled.push(limbs[0]);
  if (limbs[1]) labeled.push(limbs[1]);
  labeled.sort(function (a, b) {
    if (a.obj.id === focus.id) return -1;
    if (b.obj.id === focus.id) return 1;
    return Math.abs(a.logDiff) - Math.abs(b.logDiff);
  });
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.font = "500 14px Palatino, Georgia, serif";
  var limitX = wide ? w - 340 : w - 12;
  for (var i = 0; i < labeled.length; i++) {
    var item = labeled[i];
    var text = item.obj.name;
    var tw = ctx.measureText(text).width;
    var spots;
    if (item.limb && focusItem) {
      var dx = item.x - focusItem.x;
      var dy = item.y - focusItem.y;
      var dist = Math.hypot(dx, dy) || 1;
      var nx = item.x - (dx / dist) * item.r;
      var ny = item.y - (dy / dist) * item.r;
      var ox = nx - focusItem.x;
      var oy = ny - focusItem.y;
      var od = Math.hypot(ox, oy) || 1;
      spots = [
        { x: nx + (ox / od) * 28, y: ny + (oy / od) * 28 },
        { x: nx - (oy / od) * 42, y: ny + (ox / od) * 42 }
      ];
    } else {
      spots = [
        { x: item.x, y: item.y - item.r - 10 },
        { x: item.x, y: item.y + item.r + 22 },
        { x: item.x + item.r + tw / 2 + 12, y: item.y + 4 },
        { x: item.x - item.r - tw / 2 - 12, y: item.y + 4 }
      ];
      if (item.y - item.r < 188) {
        spots = [spots[1], spots[2], spots[3], spots[0]];
      }
    }
    var spot = null;
    for (var s = 0; s < spots.length; s++) {
      if (labelBlocked(spots[s].x, spots[s].y, tw, list, item, limitX)) continue;
      if (!claimLabel(cells, spots[s].x - tw / 2, spots[s].y - 16, tw, 18)) continue;
      spot = spots[s];
      break;
    }
    if (!spot) continue;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(12,11,9,0.88)";
    ctx.strokeText(text, spot.x, spot.y);
    ctx.fillStyle = item.obj.id === focus.id ? "#c4a574" : "rgba(235,228,214,0.92)";
    ctx.fillText(text, spot.x, spot.y);
  }
}

function labelBlocked(x, y, tw, list, self, limitX) {
  var left = x - tw / 2;
  var top = y - 16;
  var right = left + tw;
  var bottom = top + 18;
  if (left < 12 || right > limitX || top < 56) return true;
  for (var i = 0; i < list.length; i++) {
    var d = list[i];
    if (d === self || d.limb || d.r < 4) continue;
    var cx = Math.max(left, Math.min(d.x, right));
    var cy = Math.max(top, Math.min(d.y, bottom));
    var pad = d.r + 6;
    if ((cx - d.x) * (cx - d.x) + (cy - d.y) * (cy - d.y) < pad * pad) return true;
  }
  return false;
}

function claimLabel(cells, x, y, w, h) {
  var x0 = Math.floor(x / 20);
  var y0 = Math.floor(y / 20);
  var x1 = Math.floor((x + w) / 20);
  var y1 = Math.floor((y + h) / 20);
  for (var ix = x0; ix <= x1; ix++) {
    for (var iy = y0; iy <= y1; iy++) {
      if (cells[ix + "," + iy]) return false;
    }
  }
  for (var jx = x0; jx <= x1; jx++) {
    for (var jy = y0; jy <= y1; jy++) cells[jx + "," + jy] = 1;
  }
  return true;
}

function hitTest(px, py) {
  var vmin = Math.min(STAGE.w, STAGE.h);
  var best = null;
  var bestR = Infinity;
  var drawn = STAGE.drawn;
  for (var i = 0; i < drawn.length; i++) {
    var d = drawn[i];
    if (d.a < 0.2) continue;
    var dist = Math.hypot(px - d.x, py - d.y);
    if (!d.limb && d.r < vmin * 1.15) {
      if (dist <= d.r + 10 && d.r < bestR) {
        best = d.obj;
        bestR = d.r;
      }
    } else if (d.limb && Math.abs(dist - d.r) < 16 && d.r < bestR) {
      best = d.obj;
      bestR = d.r;
    }
  }
  return best;
}
