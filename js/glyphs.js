function glyphWidth(r) {
  return Math.max(1.15, Math.min(r * 0.038, 4.5));
}

function isLight(hex) {
  var h = String(hex || "").replace("#", "");
  if (h.length < 6) return false;
  var n = parseInt(h.slice(0, 6), 16);
  if (!isFinite(n)) return false;
  var rr = (n >> 16) & 255;
  var gg = (n >> 8) & 255;
  var bb = n & 255;
  return rr * 0.3 + gg * 0.59 + bb * 0.11 > 168;
}

function markOf(obj) {
  return isLight(obj.ink) ? "rgba(42, 28, 16, 0.62)" : obj.ink;
}

function rimOf(obj) {
  return isLight(obj.ink) ? "rgba(255, 248, 236, 0.92)" : obj.ink;
}

function fillCircle(ctx, r, color) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeCircle(ctx, r, color, width) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function hexRgb(hex) {
  var h = String(hex || "#888").replace("#", "");
  if (h.length < 6) return [136, 136, 136];
  var n = parseInt(h.slice(0, 6), 16);
  if (!isFinite(n)) return [136, 136, 136];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbOf(c, a) {
  if (a == null) return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")";
  return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

function shade(hex, t) {
  var c = hexRgb(hex);
  if (t >= 0) return mixRgb(c, [255, 250, 242], Math.min(1, t));
  return mixRgb(c, [18, 14, 10], Math.min(1, -t));
}

function paperWash(ctx, r, paper) {
  var g = ctx.createLinearGradient(-r * 0.7, -r * 0.85, r * 0.75, r * 0.9);
  g.addColorStop(0, rgbOf(shade(paper, 0.5)));
  g.addColorStop(0.42, paper);
  g.addColorStop(1, rgbOf(shade(paper, -0.42)));
  return g;
}

function fillTone(ctx, r, hex) {
  ctx.fillStyle = paperWash(ctx, r, hex);
  ctx.fill();
  ctx.strokeStyle = rgbOf(shade(hex, -0.55));
  ctx.lineWidth = Math.max(0.6, glyphWidth(r) * 0.32);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

function formLight(ctx, radius, glow) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalCompositeOperation = "multiply";
  var g = ctx.createLinearGradient(-radius * 0.85, -radius * 0.9, radius * 0.8, radius * 0.95);
  if (glow) {
    g.addColorStop(0, "rgb(255,252,240)");
    g.addColorStop(0.42, "rgb(255,220,170)");
    g.addColorStop(0.78, "rgb(190,96,28)");
    g.addColorStop(1, "rgb(110,36,8)");
  } else {
    g.addColorStop(0, "rgb(255,252,246)");
    g.addColorStop(0.38, "rgb(196,184,168)");
    g.addColorStop(0.72, "rgb(78,62,48)");
    g.addColorStop(1, "rgb(22,16,12)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.globalCompositeOperation = "screen";
  var spec = ctx.createRadialGradient(-radius * 0.34, -radius * 0.4, radius * 0.02, -radius * 0.28, -radius * 0.34, radius * 0.58);
  spec.addColorStop(0, "rgba(255,255,255,0.72)");
  spec.addColorStop(0.35, "rgba(255,255,255,0.16)");
  spec.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = spec;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function seedRand(id) {
  var h = 2166136261;
  var s = id || "x";
  for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = h >>> 0;
    return h / 4294967296;
  };
}

function styleLine(ctx, r, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = glyphWidth(r);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

function fillInk(ctx, r, obj) {
  fillTone(ctx, r, obj.paper);
}

function smoothClosed(ctx, r, pts) {
  var n = pts.length;
  function pt(i) {
    return pts[(i + n) % n];
  }
  ctx.beginPath();
  var a0 = pt(0);
  var b0 = pt(1);
  ctx.moveTo(((a0[0] + b0[0]) / 2) * r, ((a0[1] + b0[1]) / 2) * r);
  for (var i = 1; i <= n; i++) {
    var a = pt(i);
    var b = pt(i + 1);
    ctx.quadraticCurveTo(a[0] * r, a[1] * r, ((a[0] + b[0]) / 2) * r, ((a[1] + b[1]) / 2) * r);
  }
  ctx.closePath();
}

function paintDisc(ctx, r, obj) {
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = obj.paper;
  ctx.fill();
}

function star4(ctx, len) {
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.lineTo(len, 0);
  ctx.moveTo(0, -len);
  ctx.lineTo(0, len);
  ctx.stroke();
}

function atom(ctx, x, y, rad, fill, stroke, width) {
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

var PAINTERS = {
  point: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.id === "gn-z11") {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.42, r * 0.16, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = paperWash(ctx, r, obj.paper);
      ctx.fill();
      ctx.stroke();
      fillCircle(ctx, r * 0.07, "rgba(255,248,236,0.95)");
    }
    strokeCircle(ctx, r * 0.16, obj.ink, glyphWidth(r));
    star4(ctx, r * 0.72);
    fillCircle(ctx, Math.max(1.8, r * 0.045), obj.ink);
  },

  dashed: function (ctx, r, obj) {
    ctx.save();
    ctx.setLineDash([Math.max(3.5, r * 0.09), Math.max(2.5, r * 0.07)]);
    strokeCircle(ctx, r * 0.86, obj.ink, glyphWidth(r));
    ctx.restore();
    strokeCircle(ctx, r * 0.62, obj.ink, Math.max(1, glyphWidth(r) * 0.45));
    styleLine(ctx, r, obj.ink);
    star4(ctx, r * 0.16);
    fillCircle(ctx, Math.max(1.7, r * 0.05), obj.ink);
  },

  nucleus: function (ctx, r, obj) {
    var mark = obj.ink;
    strokeCircle(ctx, r * 0.9, mark, Math.max(1, glyphWidth(r) * 0.55));
    var spots;
    if (obj.id === "proton") {
      spots = [[-0.22, 0.12, 0.24], [0.24, 0.08, 0.2], [0.0, -0.26, 0.22]];
    } else if (obj.id === "helium-nucleus") {
      spots = [[-0.22, -0.18, 0.22], [0.2, -0.16, 0.2], [-0.16, 0.22, 0.2], [0.22, 0.2, 0.18]];
    } else {
      var n = obj.id === "uranium-nucleus" ? 16 : 8;
      spots = [];
      for (var i = 0; i < n; i++) {
        var a = i * 2.399963;
        var d = 0.08 + 0.62 * Math.sqrt((i + 0.5) / n);
        spots.push([Math.cos(a) * d, Math.sin(a) * d, obj.id === "uranium-nucleus" ? 0.13 : 0.16]);
      }
    }
    for (var s = 0; s < spots.length; s++) {
      var spot = spots[s];
      atom(
        ctx,
        spot[0] * r,
        spot[1] * r,
        spot[2] * r,
        s % 2 ? "rgba(255,248,236,0.95)" : obj.paper,
        mark,
        glyphWidth(r) * 0.65
      );
    }
  },

  orbital: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.75);
    var tilts = obj.id === "carbon" ? [-1.05, -0.25, 0.55, 1.2] : [-0.85, 0.25, 1.15];
    for (var i = 0; i < tilts.length; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.84, r * 0.32, tilts[i], 0, Math.PI * 2);
      ctx.stroke();
    }
    var electrons = obj.id === "carbon" ? [-0.2, 1.1, 2.4] : [0.4];
    for (var e = 0; e < electrons.length; e++) {
      var tilt = tilts[e % tilts.length];
      var ang = electrons[e];
      var ex = Math.cos(ang) * r * 0.84;
      var ey = Math.sin(ang) * r * 0.32;
      var rx = Math.cos(tilt);
      var ry = Math.sin(tilt);
      atom(ctx, ex * rx - ey * ry, ex * ry + ey * rx, Math.max(2.2, r * 0.065), obj.ink, obj.ink, 1);
    }
    atom(ctx, 0, 0, Math.max(3, r * 0.1), obj.paper, obj.ink, glyphWidth(r));
  },

  sticks: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "water") {
      var oy = r * 0.3;
      var d = r * 0.72;
      var hx = Math.sin(0.91) * d;
      var hy = oy - Math.cos(0.91) * d;
      ctx.beginPath();
      ctx.moveTo(-hx, hy);
      ctx.lineTo(0, oy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      atom(ctx, 0, oy, r * 0.34, obj.paper, obj.ink, glyphWidth(r));
      atom(ctx, -hx, hy, r * 0.2, "rgba(255,248,236,0.95)", obj.ink, glyphWidth(r));
      atom(ctx, hx, hy, r * 0.2, "rgba(255,248,236,0.95)", obj.ink, glyphWidth(r));
      return;
    }
    if (obj.tone === "salt") {
      var faces = [
        [[0, -0.7], [0.52, -0.44], [0, -0.18], [-0.52, -0.44]],
        [[-0.52, -0.44], [0, -0.18], [0, 0.46], [-0.52, 0.18]],
        [[0.52, -0.44], [0, -0.18], [0, 0.46], [0.52, 0.18]]
      ];
      for (var f = 0; f < faces.length; f++) {
        ctx.beginPath();
        ctx.moveTo(faces[f][0][0] * r, faces[f][0][1] * r);
        for (var i = 1; i < 4; i++) ctx.lineTo(faces[f][i][0] * r, faces[f][i][1] * r);
        ctx.closePath();
        ctx.fillStyle = f === 0 ? "rgba(255,250,242,0.55)" : paperWash(ctx, r, obj.paper);
        ctx.fill();
        ctx.stroke();
      }
      var ions = [[0, -0.7], [0.52, -0.44], [-0.52, -0.44], [0, -0.18], [-0.52, 0.18], [0.52, 0.18], [0, 0.46]];
      for (var k = 0; k < ions.length; k++) {
        atom(
          ctx,
          ions[k][0] * r,
          ions[k][1] * r,
          r * 0.075,
          k % 2 ? obj.ink : "rgba(255,248,236,0.95)",
          obj.ink,
          Math.max(1, glyphWidth(r) * 0.6)
        );
      }
      return;
    }
    var ring = [];
    for (var h = 0; h < 6; h++) {
      var a = -Math.PI / 2 + h * Math.PI / 3;
      ring.push([Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46]);
    }
    ctx.beginPath();
    ctx.moveTo(ring[0][0], ring[0][1]);
    for (var e = 1; e < 6; e++) ctx.lineTo(ring[e][0], ring[e][1]);
    ctx.closePath();
    ctx.stroke();
    var branch = [ring[1][0] + r * 0.18, ring[1][1] - r * 0.16];
    ctx.beginPath();
    ctx.moveTo(ring[1][0], ring[1][1]);
    ctx.lineTo(branch[0], branch[1]);
    ctx.stroke();
    for (var v = 0; v < 6; v++) {
      atom(ctx, ring[v][0], ring[v][1], r * 0.11, v === 0 ? "rgba(255,248,236,0.95)" : obj.paper, obj.ink, glyphWidth(r) * 0.7);
    }
    atom(ctx, branch[0], branch[1], r * 0.09, obj.paper, obj.ink, glyphWidth(r) * 0.7);
  },

  helix: function (ctx, r, obj) {
    var turns = 3.05;
    var amp = r * 0.36;
    function sample(phase, t) {
      var ang = t * Math.PI * turns * 2 + phase;
      return {
        x: Math.sin(ang) * amp,
        y: -r * 0.84 + t * r * 1.68,
        z: Math.cos(ang)
      };
    }
    styleLine(ctx, r, obj.ink);
    ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.7);
    for (var k = 0; k < 9; k++) {
      var t = (k + 0.5) / 9;
      var a = sample(0, t);
      var b = sample(Math.PI, t);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    function strand(phase, front) {
      ctx.save();
      ctx.beginPath();
      var started = false;
      for (var i = 0; i <= 90; i++) {
        var p = sample(phase, i / 90);
        var show = front ? p.z > -0.05 : p.z < 0.05;
        if (!show) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = glyphWidth(r) * (front ? 1.35 : 0.75);
      if (!front) ctx.globalAlpha *= 0.45;
      ctx.stroke();
      ctx.restore();
    }
    strand(0, false);
    strand(Math.PI, false);
    strand(0, true);
    strand(Math.PI, true);
    for (var d = 0; d < 9; d++) {
      var td = (d + 0.5) / 9;
      var fronts = [sample(0, td), sample(Math.PI, td)];
      for (var q = 0; q < 2; q++) {
        if (fronts[q].z < 0.35) continue;
        atom(ctx, fronts[q].x, fronts[q].y, Math.max(1.5, r * 0.045), obj.paper, obj.ink, Math.max(1, glyphWidth(r) * 0.5));
      }
    }
  },

  blob: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.id === "coronavirus" || obj.id === "hiv") {
      var spikes = obj.id === "coronavirus" ? 12 : 0;
      for (var s = 0; s < spikes; s++) {
        var a = (s / spikes) * Math.PI * 2 - Math.PI / 2;
        var x0 = Math.cos(a) * r * 0.5;
        var y0 = Math.sin(a) * r * 0.5;
        var x1 = Math.cos(a) * r * 0.74;
        var y1 = Math.sin(a) * r * 0.74;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        atom(ctx, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.07, obj.paper, obj.ink, glyphWidth(r) * 0.75);
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * (obj.id === "hiv" ? 0.78 : 0.56), 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      if (obj.id === "hiv") {
        ctx.beginPath();
        ctx.moveTo(-r * 0.16, -r * 0.28);
        ctx.quadraticCurveTo(r * 0.28, -r * 0.05, r * 0.08, r * 0.34);
        ctx.quadraticCurveTo(-r * 0.02, r * 0.08, -r * 0.2, r * 0.22);
        ctx.closePath();
        ctx.fillStyle = "rgba(42,28,16,0.28)";
        ctx.fill();
        ctx.stroke();
      }
      return;
    }
    if (obj.id === "pollen") {
      for (var p = 0; p < 14; p++) {
        var ap = (p / 14) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ap) * r * 0.48, Math.sin(ap) * r * 0.48);
        ctx.lineTo(Math.cos(ap) * r * 0.78, Math.sin(ap) * r * 0.78);
        ctx.stroke();
        atom(ctx, Math.cos(ap) * r * 0.84, Math.sin(ap) * r * 0.84, r * 0.06, obj.paper, obj.ink, glyphWidth(r) * 0.7);
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      return;
    }
    if (obj.id === "hemoglobin") {
      var lobes = [[-0.28, -0.22, 0.3], [0.26, -0.2, 0.28], [-0.22, 0.26, 0.28], [0.24, 0.24, 0.26]];
      for (var l = 0; l < lobes.length; l++) {
        ctx.beginPath();
        ctx.arc(lobes[l][0] * r, lobes[l][1] * r, lobes[l][2] * r, 0, Math.PI * 2);
        fillInk(ctx, r, obj);
      }
      ctx.fillStyle = obj.ink;
      for (var m = 0; m < lobes.length; m++) {
        ctx.beginPath();
        ctx.arc(lobes[m][0] * r, lobes[m][1] * r, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (obj.id === "circovirus") {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      for (var c = 0; c < 6; c++) {
        var ac = (c / 6) * Math.PI * 2;
        atom(ctx, Math.cos(ac) * r * 0.72, Math.sin(ac) * r * 0.72, r * 0.11, obj.paper, obj.ink, glyphWidth(r) * 0.7);
      }
      return;
    }
    if (obj.id === "ribosome") {
      ctx.beginPath();
      ctx.ellipse(r * 0.04, r * 0.12, r * 0.58, r * 0.4, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(-r * 0.02, -r * 0.4, r * 0.42, r * 0.24, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, -r * 0.16);
      ctx.quadraticCurveTo(r * 0.05, -r * 0.02, r * 0.36, -r * 0.18);
      ctx.stroke();
      return;
    }
    if (obj.id === "paramecium") {
      for (var i = 0; i < 28; i++) {
        var ai = (i / 28) * Math.PI * 2;
        var px = Math.cos(ai) * r * 0.62;
        var py = Math.sin(ai) * r * 0.78;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(Math.cos(ai) * r * 0.78, Math.sin(ai) * r * 0.9);
        ctx.stroke();
      }
      smoothClosed(ctx, r, [[-0.05, -0.72], [0.42, -0.48], [0.55, 0.05], [0.28, 0.62], [-0.15, 0.78], [-0.5, 0.35], [-0.55, -0.2], [-0.35, -0.62]]);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(r * 0.05, -r * 0.35);
      ctx.quadraticCurveTo(r * 0.28, -r * 0.05, r * 0.08, r * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.05, r * 0.16, r * 0.22, -0.4, 0, Math.PI * 2);
      ctx.stroke();
      fillCircle(ctx, r * 0.045, obj.ink);
      ctx.beginPath();
      ctx.arc(r * 0.12, -r * 0.08, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (obj.tone === "cloud" || obj.id === "orion") {
      var puffs = [[-0.22, 0.08, 0.48], [0.26, 0.02, 0.4], [0.02, -0.22, 0.36], [0.05, 0.22, 0.3], [-0.02, 0.0, 0.42]];
      for (var u = 0; u < puffs.length; u++) {
        var g = ctx.createRadialGradient(puffs[u][0] * r, puffs[u][1] * r, r * 0.02, puffs[u][0] * r, puffs[u][1] * r, puffs[u][2] * r);
        g.addColorStop(0, "rgba(255,248,236,0.9)");
        g.addColorStop(0.45, obj.paper);
        g.addColorStop(1, "rgba(230,212,198,0)");
        ctx.beginPath();
        ctx.arc(puffs[u][0] * r, puffs[u][1] * r, puffs[u][2] * r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
      smoothClosed(ctx, r, [[-0.55, 0.05], [-0.2, -0.42], [0.35, -0.28], [0.62, 0.08], [0.3, 0.4], [-0.25, 0.38]]);
      ctx.stroke();
      var trap = [[-0.06, -0.02], [0.07, -0.08], [0.03, 0.07], [-0.08, 0.05]];
      for (var n = 0; n < trap.length; n++) {
        atom(ctx, trap[n][0] * r, trap[n][1] * r, r * 0.035, "rgba(255,248,236,0.95)", obj.ink, 1);
      }
      return;
    }
    var rand = seedRand(obj.id);
    var pts = [];
    for (var w = 0; w < 9; w++) {
      var aw = (w / 9) * Math.PI * 2;
      var mag = 0.62 + rand() * 0.16;
      pts.push([Math.cos(aw) * mag, Math.sin(aw) * mag]);
    }
    smoothClosed(ctx, r, pts);
    fillInk(ctx, r, obj);
  },

  cell: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "disc") {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.92, r * 0.7, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.38, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,248,236,0.45)";
      ctx.fill();
      ctx.stroke();
      return;
    }
    if (obj.id === "egg") strokeCircle(ctx, r * 0.94, obj.ink, Math.max(1, glyphWidth(r) * 0.45));
    var membrane = r * (obj.id === "egg" ? 0.72 : 0.9);
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var a = (i / 40) * Math.PI * 2;
      var wob = 1 + Math.sin(a * 3) * 0.025 + Math.sin(a * 5) * 0.015;
      var x = Math.cos(a) * membrane * wob;
      var y = Math.sin(a) * membrane * wob;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    fillInk(ctx, r, obj);
    if (obj.id === "yeast") {
      ctx.beginPath();
      ctx.arc(r * 0.48, -r * 0.42, r * 0.24, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
    }
    if (obj.id === "white-blood-cell") {
      var lobes = [[-0.16, -0.08, 0.2], [0.14, -0.02, 0.16], [0.0, 0.16, 0.14]];
      ctx.fillStyle = "rgba(255,248,236,0.4)";
      for (var b = 0; b < lobes.length; b++) {
        ctx.beginPath();
        ctx.arc(lobes[b][0] * r, lobes[b][1] * r, lobes[b][2] * r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      return;
    }
    ctx.beginPath();
    ctx.arc(-r * 0.08, -r * 0.06, membrane * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,248,236,0.38)";
    ctx.fill();
    ctx.stroke();
    fillCircle(ctx, membrane * 0.1, markOf(obj));
    ctx.beginPath();
    ctx.arc(r * 0.08, r * 0.02, membrane * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.36, r * 0.22, r * 0.14, r * 0.07, 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-r * 0.38, r * 0.2, r * 0.1, r * 0.06, -0.5, 0, Math.PI * 2);
    ctx.stroke();
  },

  rod: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "hair") {
      paintDisc(ctx, r, obj);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();
      strokeCircle(ctx, r * 0.62, markOf(obj), Math.max(1, glyphWidth(r) * 0.6));
      strokeCircle(ctx, r * 0.28, markOf(obj), Math.max(1, glyphWidth(r) * 0.7));
      ctx.strokeStyle = markOf(obj);
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.45);
      for (var s = 0; s < 10; s++) {
        var a = (s / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, a, a + 0.28);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (obj.tone === "sheet") {
      var rows = [-0.46, 0.46];
      for (var row = 0; row < rows.length; row++) {
        var y = rows[row] * r;
        var dir = row === 0 ? 1 : -1;
        for (var h = 0; h < 8; h++) {
          var x = (-0.62 + h * 0.177) * r;
          atom(ctx, x, y, r * 0.08, row === 0 ? "rgba(255,248,236,0.95)" : obj.paper, obj.ink, glyphWidth(r) * 0.65);
          ctx.beginPath();
          ctx.moveTo(x, y + dir * r * 0.09);
          ctx.lineTo(x + r * 0.035, y + dir * r * 0.24);
          ctx.moveTo(x, y + dir * r * 0.09);
          ctx.lineTo(x - r * 0.04, y + dir * r * 0.22);
          ctx.stroke();
        }
      }
      return;
    }
    if (obj.tone === "grain") {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.bezierCurveTo(r * 0.42, -r * 0.45, r * 0.36, r * 0.4, 0, r * 0.86);
      ctx.bezierCurveTo(-r * 0.36, r * 0.4, -r * 0.42, -r * 0.45, 0, -r * 0.9);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.08, 0, 0, r * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.48, r * 0.08, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(42,28,16,0.25)";
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.ellipse(0, r * 0.02, r * 0.4, r * 0.78, 0, 0, Math.PI * 2);
    fillInk(ctx, r, obj);
    if (obj.id === "ecoli") {
      ctx.beginPath();
      ctx.ellipse(r * 0.02, -r * 0.05, r * 0.16, r * 0.28, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.65);
      var tails = [-0.2, 0.05, 0.28];
      for (var f = 0; f < tails.length; f++) {
        ctx.beginPath();
        ctx.moveTo(Math.sin(tails[f]) * r * 0.12, r * 0.7);
        ctx.quadraticCurveTo(r * (0.35 + tails[f]), r * 0.55, r * (0.15 + tails[f] * 0.4), r * 0.9);
        ctx.stroke();
      }
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 0.42);
    ctx.bezierCurveTo(r * 0.2, -r * 0.2, -r * 0.2, r * 0.05, r * 0.16, r * 0.28);
    ctx.bezierCurveTo(-r * 0.05, r * 0.42, -r * 0.22, r * 0.15, -r * 0.08, -r * 0.05);
    ctx.stroke();
  },

  insect: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "mite") {
      var legs = 4;
      for (var i = 0; i < legs; i++) {
        var y = -r * 0.28 + i * r * 0.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.12, y);
        ctx.quadraticCurveTo(-r * 0.45, y - r * 0.18, -r * 0.7, y + r * 0.08);
        ctx.moveTo(r * 0.12, y);
        ctx.quadraticCurveTo(r * 0.45, y - r * 0.18, r * 0.7, y + r * 0.08);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, r * 0.04, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      return;
    }
    if (obj.tone === "flea") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.72, r * 0.35, -r * 0.35, r * 0.72);
      ctx.quadraticCurveTo(-r * 0.55, r * 0.28, -r * 0.05, r * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r * 0.05, r * 0.05, r * 0.28, r * 0.4, -0.5, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.arc(r * 0.28, -r * 0.32, r * 0.16, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(r * 0.18, -r * 0.42);
      ctx.quadraticCurveTo(r * 0.05, -r * 0.7, -r * 0.12, -r * 0.48);
      ctx.stroke();
      return;
    }
    if (obj.tone === "bee") {
      ctx.beginPath();
      ctx.ellipse(-r * 0.42, -r * 0.18, r * 0.32, r * 0.14, -0.6, 0, Math.PI * 2);
      ctx.ellipse(r * 0.42, -r * 0.18, r * 0.32, r * 0.14, 0.6, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,248,236,0.35)";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.28, r * 0.3, r * 0.42, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, r * 0.08);
      ctx.lineTo(r * 0.2, r * 0.08);
      ctx.moveTo(-r * 0.24, r * 0.28);
      ctx.lineTo(r * 0.24, r * 0.28);
      ctx.moveTo(-r * 0.16, r * 0.48);
      ctx.lineTo(r * 0.16, r * 0.48);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.22, r * 0.2, r * 0.18, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.arc(0, -r * 0.5, r * 0.15, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(-r * 0.06, -r * 0.62);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.88, -r * 0.02, -r * 0.78);
      ctx.moveTo(r * 0.06, -r * 0.62);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.88, r * 0.02, -r * 0.78);
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.15);
    ctx.quadraticCurveTo(-r * 0.55, -r * 0.45, -r * 0.72, -r * 0.05);
    ctx.moveTo(r * 0.15, -r * 0.2);
    ctx.quadraticCurveTo(r * 0.5, -r * 0.5, r * 0.7, -r * 0.1);
    ctx.moveTo(-r * 0.16, r * 0.05);
    ctx.quadraticCurveTo(-r * 0.58, r * 0.15, -r * 0.42, r * 0.48);
    ctx.moveTo(r * 0.12, r * 0.08);
    ctx.quadraticCurveTo(r * 0.55, r * 0.2, r * 0.4, r * 0.5);
    ctx.moveTo(-r * 0.1, r * 0.2);
    ctx.quadraticCurveTo(-r * 0.4, r * 0.55, -r * 0.15, r * 0.72);
    ctx.moveTo(r * 0.08, r * 0.22);
    ctx.quadraticCurveTo(r * 0.38, r * 0.58, r * 0.12, r * 0.74);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -r * 0.58, r * 0.16, 0, Math.PI * 2);
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.22, r * 0.15, r * 0.2, 0, 0, Math.PI * 2);
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.32, r * 0.22, r * 0.36, 0, 0, Math.PI * 2);
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.28, -r * 0.9, -r * 0.16, -r * 0.62);
    ctx.moveTo(r * 0.06, -r * 0.72);
    ctx.quadraticCurveTo(r * 0.28, -r * 0.9, r * 0.16, -r * 0.62);
    ctx.stroke();
  },

  person: function (ctx, r, obj) {
    var skin = "#e0b08e";
    var hair = "#3a2a22";
    var shirt = "#f4f0e8";
    var cloth = "#3e4c5e";
    var shoe = "#241e1c";
    function solid(hex) {
      fillTone(ctx, r, hex);
    }
    function leg(sign) {
      ctx.beginPath();
      ctx.moveTo(sign * r * 0.03, r * 0.08);
      ctx.lineTo(sign * r * 0.12, r * 0.08);
      ctx.quadraticCurveTo(sign * r * 0.14, r * 0.42, sign * r * 0.13, r * 0.66);
      ctx.lineTo(sign * r * 0.04, r * 0.66);
      ctx.quadraticCurveTo(sign * r * 0.035, r * 0.4, sign * r * 0.03, r * 0.08);
      ctx.closePath();
      solid(cloth);
    }
    function shoeOf(sign) {
      ctx.beginPath();
      ctx.moveTo(sign * r * 0.03, r * 0.64);
      ctx.lineTo(sign * r * 0.14, r * 0.64);
      ctx.quadraticCurveTo(sign * r * 0.2, r * 0.7, sign * r * 0.2, r * 0.76);
      ctx.lineTo(sign * r * 0.03, r * 0.78);
      ctx.closePath();
      solid(shoe);
    }
    function arm(sign) {
      ctx.beginPath();
      ctx.moveTo(sign * r * 0.14, -r * 0.4);
      ctx.quadraticCurveTo(sign * r * 0.26, -r * 0.16, sign * r * 0.2, r * 0.02);
      ctx.lineTo(sign * r * 0.13, r * 0.0);
      ctx.quadraticCurveTo(sign * r * 0.16, -r * 0.16, sign * r * 0.08, -r * 0.38);
      ctx.closePath();
      solid(shirt);
      ctx.beginPath();
      ctx.ellipse(sign * r * 0.175, r * 0.045, r * 0.035, r * 0.028, 0.4 * sign, 0, Math.PI * 2);
      solid(skin);
    }
    leg(-1);
    leg(1);
    shoeOf(-1);
    shoeOf(1);
    arm(-1);
    arm(1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.17, -r * 0.44);
    ctx.quadraticCurveTo(0, -r * 0.52, r * 0.17, -r * 0.44);
    ctx.bezierCurveTo(r * 0.15, -r * 0.18, r * 0.11, r * 0.0, r * 0.1, r * 0.1);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.bezierCurveTo(-r * 0.11, r * 0.0, -r * 0.15, -r * 0.18, -r * 0.17, -r * 0.44);
    ctx.closePath();
    solid(shirt);
    ctx.beginPath();
    ctx.roundRect(-r * 0.032, -r * 0.55, r * 0.064, r * 0.12, r * 0.02);
    solid(skin);
    ctx.beginPath();
    ctx.ellipse(-r * 0.112, -r * 0.66, r * 0.018, r * 0.03, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.112, -r * 0.66, r * 0.018, r * 0.03, 0, 0, Math.PI * 2);
    solid(skin);
    ctx.beginPath();
    ctx.arc(0, -r * 0.67, r * 0.115, 0, Math.PI * 2);
    solid(skin);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -r * 0.67, r * 0.115, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-r * 0.13, -r * 0.66);
    ctx.quadraticCurveTo(-r * 0.08, -r * 0.74, 0, -r * 0.72);
    ctx.quadraticCurveTo(r * 0.08, -r * 0.74, r * 0.13, -r * 0.66);
    ctx.lineTo(r * 0.14, -r * 0.86);
    ctx.lineTo(-r * 0.14, -r * 0.86);
    ctx.fill();
    ctx.restore();
    if (r > 22) {
      ctx.fillStyle = "#2a211c";
      var eye = Math.max(0.9, r * 0.011);
      ctx.beginPath();
      ctx.ellipse(-r * 0.04, -r * 0.655, eye * 1.1, eye * 1.25, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.04, -r * 0.655, eye * 1.1, eye * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hair;
      ctx.lineWidth = Math.max(0.7, r * 0.01);
      ctx.beginPath();
      ctx.moveTo(-r * 0.062, -r * 0.69);
      ctx.quadraticCurveTo(-r * 0.04, -r * 0.705, -r * 0.016, -r * 0.688);
      ctx.moveTo(r * 0.062, -r * 0.69);
      ctx.quadraticCurveTo(r * 0.04, -r * 0.705, r * 0.016, -r * 0.688);
      ctx.stroke();
    }
  },

  beast: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "elephant") {
      var cols = [-0.38, -0.14, 0.12, 0.32];
      for (var i = 0; i < cols.length; i++) {
        ctx.beginPath();
        ctx.roundRect(cols[i] * r - r * 0.055, r * 0.16, r * 0.11, r * 0.46, r * 0.04);
        fillInk(ctx, r, obj);
      }
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.02, r * 0.4, r * 0.26, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(r * 0.16, -r * 0.06, r * 0.16, r * 0.28, 0.15, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(-r * 0.08, r * 0.02, r * 0.4, r * 0.26, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(r * 0.34, -r * 0.1, r * 0.16, r * 0.14, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(r * 0.42, -r * 0.04);
      ctx.quadraticCurveTo(r * 0.74, r * 0.02, r * 0.58, r * 0.28);
      ctx.quadraticCurveTo(r * 0.46, r * 0.4, r * 0.4, r * 0.22);
      ctx.quadraticCurveTo(r * 0.5, r * 0.08, r * 0.32, r * 0.02);
      ctx.closePath();
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(r * 0.4, r * 0.02);
      ctx.quadraticCurveTo(r * 0.62, r * 0.16, r * 0.5, r * 0.28);
      ctx.strokeStyle = "rgba(255,248,236,0.8)";
      ctx.stroke();
      ctx.strokeStyle = obj.ink;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.02);
      ctx.quadraticCurveTo(-r * 0.7, -r * 0.2, -r * 0.58, -r * 0.36);
      ctx.stroke();
      if (r > 22) {
        ctx.beginPath();
        ctx.arc(r * 0.4, -r * 0.16, Math.max(1, r * 0.02), 0, Math.PI * 2);
        ctx.fillStyle = obj.ink;
        ctx.fill();
      }
      return;
    }
    if (obj.id === "mouse") {
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.7);
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, r * 0.08);
      ctx.quadraticCurveTo(-r * 0.55, -r * 0.05, -r * 0.28, -r * 0.32);
      ctx.stroke();
      ctx.lineWidth = glyphWidth(r);
      ctx.beginPath();
      ctx.arc(r * 0.12, -r * 0.16, r * 0.15, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.arc(r * 0.36, -r * 0.14, r * 0.13, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.12, r * 0.32, r * 0.15, 0, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(r * 0.34, r * 0.06, r * 0.16, r * 0.1, 0.15, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.ellipse(r * 0.52, r * 0.08, r * 0.07, r * 0.045, 0.2, 0, Math.PI * 2);
      fillInk(ctx, r, obj);
      var feet = [-0.16, 0.02, 0.2, 0.36];
      for (var f = 0; f < feet.length; f++) {
        ctx.beginPath();
        ctx.ellipse(feet[f] * r, r * 0.26, r * 0.035, r * 0.07, 0, 0, Math.PI * 2);
        fillInk(ctx, r, obj);
      }
      if (r > 22) {
        ctx.strokeStyle = obj.ink;
        ctx.beginPath();
        ctx.moveTo(r * 0.56, r * 0.06);
        ctx.lineTo(r * 0.72, r * 0.0);
        ctx.moveTo(r * 0.56, r * 0.09);
        ctx.lineTo(r * 0.72, r * 0.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 0.42, r * 0.04, Math.max(1, r * 0.016), 0, Math.PI * 2);
        ctx.fillStyle = obj.ink;
        ctx.fill();
      }
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, r * 0.02);
    ctx.quadraticCurveTo(-r * 0.58, -r * 0.02, -r * 0.42, -r * 0.28);
    ctx.quadraticCurveTo(-r * 0.34, -r * 0.06, -r * 0.2, r * 0.04);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.ellipse(-r * 0.02, r * 0.04, r * 0.32, r * 0.14, 0, 0, Math.PI * 2);
    fillInk(ctx, r, obj);
    var paws = [-0.22, -0.04, 0.14, 0.3];
    for (var p = 0; p < paws.length; p++) {
      ctx.beginPath();
      ctx.roundRect(paws[p] * r, r * 0.12, r * 0.06, r * 0.26, r * 0.025);
      fillInk(ctx, r, obj);
    }
    ctx.beginPath();
    ctx.arc(r * 0.32, -r * 0.06, r * 0.13, 0, Math.PI * 2);
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(r * 0.24, -r * 0.14);
    ctx.lineTo(r * 0.22, -r * 0.32);
    ctx.lineTo(r * 0.34, -r * 0.16);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(r * 0.3, -r * 0.16);
    ctx.lineTo(r * 0.38, -r * 0.34);
    ctx.lineTo(r * 0.44, -r * 0.12);
    ctx.closePath();
    fillInk(ctx, r, obj);
    if (r > 22) {
      ctx.beginPath();
      ctx.arc(r * 0.4, -r * 0.08, Math.max(1, r * 0.016), 0, Math.PI * 2);
      ctx.fillStyle = obj.ink;
      ctx.fill();
    }
  },

  whale: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    function body() {
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.02);
      ctx.bezierCurveTo(-r * 0.08, -r * 0.2, r * 0.32, -r * 0.18, r * 0.68, -r * 0.05);
      ctx.quadraticCurveTo(r * 0.92, -r * 0.01, r * 0.88, r * 0.06);
      ctx.bezierCurveTo(r * 0.45, r * 0.14, r * 0.05, r * 0.12, -r * 0.42, r * 0.04);
      ctx.closePath();
    }
    body();
    fillInk(ctx, r, obj);
    ctx.save();
    body();
    ctx.clip();
    ctx.fillStyle = "rgba(255,248,236,0.28)";
    ctx.fillRect(-r, r * 0.02, r * 2, r);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, 0);
    ctx.quadraticCurveTo(-r * 0.7, -r * 0.06, -r * 0.9, -r * 0.2);
    ctx.quadraticCurveTo(-r * 0.68, -r * 0.06, -r * 0.52, -r * 0.01);
    ctx.quadraticCurveTo(-r * 0.7, r * 0.04, -r * 0.86, r * 0.16);
    ctx.quadraticCurveTo(-r * 0.64, r * 0.04, -r * 0.46, r * 0.02);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(-r * 0.05, -r * 0.14);
    ctx.quadraticCurveTo(r * 0.02, -r * 0.26, r * 0.08, -r * 0.12);
    ctx.quadraticCurveTo(r * 0.02, -r * 0.1, -r * 0.05, -r * 0.14);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(r * 0.3, r * 0.04);
    ctx.quadraticCurveTo(r * 0.14, r * 0.2, r * 0.24, r * 0.32);
    ctx.quadraticCurveTo(r * 0.34, r * 0.16, r * 0.4, r * 0.05);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.save();
    body();
    ctx.clip();
    ctx.globalCompositeOperation = "multiply";
    var dorsal = ctx.createLinearGradient(0, -r * 0.22, 0, r * 0.16);
    dorsal.addColorStop(0, "rgb(46, 78, 102)");
    dorsal.addColorStop(0.55, "rgb(255,255,255)");
    dorsal.addColorStop(1, "rgb(236, 242, 246)");
    ctx.fillStyle = dorsal;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(r * 0.64, -r * 0.02, Math.max(1.3, r * 0.025), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(20, 28, 34, 0.85)";
    ctx.fill();
  },

  tree: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "tall") {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(r * 0.26, r * 0.18);
      ctx.lineTo(r * 0.08, r * 0.18);
      ctx.lineTo(r * 0.1, r * 0.86);
      ctx.lineTo(-r * 0.1, r * 0.86);
      ctx.lineTo(-r * 0.08, r * 0.18);
      ctx.lineTo(-r * 0.26, r * 0.18);
      ctx.closePath();
      fillInk(ctx, r, obj);
      ctx.beginPath();
      for (var i = 0; i < 4; i++) {
        var y = -r * 0.55 + i * r * 0.2;
        var w = r * (0.08 + i * 0.04);
        ctx.moveTo(-w, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.045, r * 0.02);
    ctx.lineTo(-r * 0.1, r * 0.86);
    ctx.quadraticCurveTo(0, r * 0.92, r * 0.1, r * 0.86);
    ctx.lineTo(r * 0.045, r * 0.02);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.74);
    ctx.bezierCurveTo(r * 0.24, -r * 0.8, r * 0.46, -r * 0.52, r * 0.38, -r * 0.28);
    ctx.bezierCurveTo(r * 0.56, -r * 0.12, r * 0.36, r * 0.08, r * 0.12, r * 0.06);
    ctx.bezierCurveTo(r * 0.04, r * 0.18, -r * 0.08, r * 0.18, -r * 0.16, r * 0.04);
    ctx.bezierCurveTo(-r * 0.4, r * 0.08, -r * 0.56, -r * 0.14, -r * 0.38, -r * 0.3);
    ctx.bezierCurveTo(-r * 0.46, -r * 0.55, -r * 0.22, -r * 0.8, 0, -r * 0.74);
    ctx.closePath();
    fillInk(ctx, r, obj);
  },

  tower: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "needle") {
      var step = [0, -0.92, 0.035, -0.72, 0.07, -0.68, 0.07, -0.42, 0.13, -0.38, 0.13, -0.08, 0.2, -0.04, 0.2, 0.32, 0.3, 0.38, 0.3, 0.84];
      ctx.beginPath();
      ctx.moveTo(0, step[1] * r);
      for (var i = 2; i < step.length; i += 2) ctx.lineTo(step[i] * r, step[i + 1] * r);
      for (var j = step.length - 2; j >= 2; j -= 2) ctx.lineTo(-step[j] * r, step[j + 1] * r);
      ctx.closePath();
      fillInk(ctx, r, obj);
      ctx.beginPath();
      var floors = [-0.2, 0.08, 0.4, 0.62];
      for (var f = 0; f < floors.length; f++) {
        var half = r * (0.08 + f * 0.05);
        ctx.moveTo(-half, floors[f] * r);
        ctx.lineTo(half, floors[f] * r);
      }
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.84);
    ctx.bezierCurveTo(-r * 0.44, r * 0.25, -r * 0.22, -r * 0.02, -r * 0.1, -r * 0.4);
    ctx.lineTo(r * 0.1, -r * 0.4);
    ctx.bezierCurveTo(r * 0.22, -r * 0.02, r * 0.44, r * 0.25, r * 0.5, r * 0.84);
    ctx.lineTo(r * 0.22, r * 0.84);
    ctx.bezierCurveTo(r * 0.16, r * 0.48, r * 0.08, r * 0.34, 0, r * 0.28);
    ctx.bezierCurveTo(-r * 0.08, r * 0.34, -r * 0.16, r * 0.48, -r * 0.22, r * 0.84);
    ctx.closePath();
    ctx.fillStyle = paperWash(ctx, r, obj.paper);
    ctx.fill("evenodd");
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.42);
    ctx.lineTo(r * 0.2, r * 0.42);
    ctx.moveTo(-r * 0.14, r * 0.08);
    ctx.lineTo(r * 0.14, r * 0.08);
    ctx.moveTo(-r * 0.12, -r * 0.12);
    ctx.lineTo(r * 0.12, -r * 0.12);
    ctx.moveTo(0, -r * 0.4);
    ctx.lineTo(0, -r * 0.9);
    ctx.moveTo(-r * 0.28, r * 0.7);
    ctx.lineTo(r * 0.16, r * 0.15);
    ctx.moveTo(r * 0.28, r * 0.7);
    ctx.lineTo(-r * 0.16, r * 0.15);
    ctx.stroke();
  },

  mountain: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, r * 0.48);
    ctx.lineTo(-r * 0.5, r * 0.12);
    ctx.lineTo(-r * 0.22, r * 0.28);
    ctx.lineTo(r * 0.02, -r * 0.22);
    ctx.lineTo(r * 0.2, -r * 0.84);
    ctx.lineTo(r * 0.36, -r * 0.18);
    ctx.lineTo(r * 0.62, r * 0.16);
    ctx.lineTo(r * 0.84, r * 0.48);
    ctx.closePath();
    fillInk(ctx, r, obj);
    ctx.beginPath();
    ctx.moveTo(r * 0.05, -r * 0.28);
    ctx.lineTo(r * 0.2, -r * 0.84);
    ctx.lineTo(r * 0.31, -r * 0.22);
    ctx.lineTo(r * 0.18, -r * 0.16);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, r * 0.28);
    ctx.lineTo(r * 0.02, -r * 0.22);
    ctx.lineTo(r * 0.2, -r * 0.84);
    ctx.stroke();
  },

  disc: function (ctx, r, obj) {
    var mark = markOf(obj);
    paintDisc(ctx, r, obj);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
    ctx.clip();
    if (obj.tone === "earth") {
      ctx.fillStyle = "#1a6498";
      ctx.fillRect(-r, -r, r * 2, r * 2);
      var sea = ctx.createRadialGradient(-r * 0.2, -r * 0.15, r * 0.05, r * 0.1, r * 0.05, r);
      sea.addColorStop(0, "rgba(120, 198, 220, 0.35)");
      sea.addColorStop(1, "rgba(8, 36, 72, 0.4)");
      ctx.fillStyle = sea;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = "#6f8f45";
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.58);
      ctx.bezierCurveTo(-r * 0.5, -r * 0.54, -r * 0.54, -r * 0.24, -r * 0.36, -r * 0.06);
      ctx.quadraticCurveTo(-r * 0.26, r * 0.04, -r * 0.18, -r * 0.02);
      ctx.bezierCurveTo(-r * 0.08, -r * 0.08, -r * 0.06, -r * 0.32, -r * 0.12, -r * 0.46);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.56, -r * 0.2, -r * 0.58);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, r * 0.12);
      ctx.bezierCurveTo(-r * 0.42, r * 0.2, -r * 0.4, r * 0.46, -r * 0.24, r * 0.58);
      ctx.quadraticCurveTo(-r * 0.14, r * 0.74, -r * 0.08, r * 0.5);
      ctx.bezierCurveTo(-r * 0.04, r * 0.28, -r * 0.08, r * 0.16, -r * 0.22, r * 0.12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.04, -r * 0.02);
      ctx.bezierCurveTo(-r * 0.02, r * 0.16, r * 0.02, r * 0.36, r * 0.12, r * 0.52);
      ctx.quadraticCurveTo(r * 0.22, r * 0.6, r * 0.24, r * 0.36);
      ctx.bezierCurveTo(r * 0.36, r * 0.1, r * 0.32, -r * 0.06, r * 0.16, -r * 0.1);
      ctx.quadraticCurveTo(r * 0.08, -r * 0.14, r * 0.04, -r * 0.02);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.02, -r * 0.46);
      ctx.bezierCurveTo(r * 0.16, -r * 0.64, r * 0.5, -r * 0.56, r * 0.58, -r * 0.32);
      ctx.quadraticCurveTo(r * 0.4, -r * 0.2, r * 0.18, -r * 0.28);
      ctx.quadraticCurveTo(r * 0.04, -r * 0.24, -r * 0.04, -r * 0.36);
      ctx.quadraticCurveTo(-r * 0.08, -r * 0.42, -r * 0.02, -r * 0.46);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 0.46, r * 0.34, r * 0.11, r * 0.065, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.06, -r * 0.68, r * 0.055, r * 0.038, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c6a56a";
      ctx.beginPath();
      ctx.ellipse(r * 0.16, r * 0.02, r * 0.1, r * 0.06, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.84, r * 0.26, r * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.86, r * 0.2, r * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      var clouds = [[-0.32, -0.22, 0.2, 0.06], [0.22, -0.42, 0.16, 0.045], [0.28, 0.12, 0.18, 0.05], [-0.08, 0.22, 0.14, 0.04], [0.08, -0.12, 0.1, 0.035]];
      for (var cl = 0; cl < clouds.length; cl++) {
        ctx.beginPath();
        ctx.ellipse(clouds[cl][0] * r, clouds[cl][1] * r, clouds[cl][2] * r, clouds[cl][3] * r, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (obj.tone === "mars") {
      ctx.fillStyle = "rgba(255,248,236,0.82)";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.7, r * 0.42, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, r * 0.72, r * 0.28, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(90, 28, 16, 0.4)";
      ctx.beginPath();
      ctx.ellipse(r * 0.08, r * 0.06, r * 0.2, r * 0.1, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.tone === "moon") {
      var craters = [[-0.32, -0.12, 0.18], [0.24, 0.2, 0.14], [0.08, -0.42, 0.09], [-0.12, 0.38, 0.11], [0.4, -0.18, 0.07]];
      for (var c = 0; c < craters.length; c++) {
        var cx = craters[c][0] * r;
        var cy = craters[c][1] * r;
        var cr = craters[c][2] * r;
        ctx.beginPath();
        ctx.arc(cx + cr * 0.16, cy + cr * 0.18, cr, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(36, 32, 28, 0.55)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, cr * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(120, 112, 102, 0.4)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - cr * 0.22, cy - cr * 0.24, cr * 0.48, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,250,242,0.5)";
        ctx.fill();
      }
    } else if (obj.tone === "jupiter") {
      var bands = [
        [-0.7, 0.16, "rgba(150,88,36,0.4)"],
        [-0.46, 0.12, "rgba(255,248,236,0.38)"],
        [-0.28, 0.18, "rgba(120,58,22,0.32)"],
        [-0.02, 0.1, "rgba(255,236,200,0.28)"],
        [0.16, 0.2, "rgba(140,78,32,0.38)"],
        [0.44, 0.14, "rgba(255,248,236,0.22)"]
      ];
      for (var b = 0; b < bands.length; b++) {
        ctx.fillStyle = bands[b][2];
        ctx.fillRect(-r, bands[b][0] * r, r * 2, bands[b][1] * r);
      }
      ctx.beginPath();
      ctx.ellipse(r * 0.28, r * 0.22, r * 0.16, r * 0.1, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(168, 52, 36, 0.8)";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, -r * 0.18, r * 0.07, r * 0.04, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,248,236,0.7)";
      ctx.fill();
    } else if (obj.tone === "neptune") {
      ctx.fillStyle = "rgba(20, 40, 80, 0.28)";
      ctx.fillRect(-r, -r * 0.08, r * 2, r * 0.16);
      ctx.beginPath();
      ctx.ellipse(-r * 0.1, r * 0.12, r * 0.14, r * 0.08, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(12, 24, 48, 0.45)";
      ctx.fill();
      ctx.fillStyle = "rgba(255,248,236,0.55)";
      ctx.beginPath();
      ctx.ellipse(r * 0.22, -r * 0.28, r * 0.16, r * 0.04, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.tone === "ice") {
      ctx.beginPath();
      ctx.moveTo(r * 0.05, r * 0.22);
      ctx.bezierCurveTo(-r * 0.42, -r * 0.15, -r * 0.12, -r * 0.55, r * 0.02, -r * 0.22);
      ctx.bezierCurveTo(r * 0.16, -r * 0.55, r * 0.5, -r * 0.12, r * 0.05, r * 0.22);
      ctx.fillStyle = "rgba(255,248,240,0.9)";
      ctx.fill();
    } else if (obj.tone === "hole") {
      fillCircle(ctx, r * 0.42, "#0c0b09");
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,214,160,0.35)";
      ctx.lineWidth = Math.max(3, Math.min(r * 0.09, 12));
      ctx.stroke();
      ctx.beginPath();
      var start = obj.id === "m87" ? 0.15 : 0.7;
      ctx.arc(0, 0, r * 0.6, start, start + 1.7);
      ctx.strokeStyle = "rgba(255,228,190,0.92)";
      ctx.lineWidth = Math.max(2, Math.min(r * 0.05, 7));
      ctx.stroke();
    } else if (obj.tone === "sun" || obj.tone === "giant") {
      if (obj.tone === "sun") {
        ctx.fillStyle = "#f2b033";
        ctx.fillRect(-r, -r, r * 2, r * 2);
        var hot = ctx.createRadialGradient(-r * 0.15, -r * 0.18, r * 0.05, 0, 0, r * 0.95);
        hot.addColorStop(0, "rgba(255, 250, 220, 0.85)");
        hot.addColorStop(0.45, "rgba(255, 196, 70, 0.15)");
        hot.addColorStop(1, "rgba(140, 40, 8, 0.55)");
        ctx.fillStyle = hot;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        var granules = seedRand("sun-grain");
        for (var k = 0; k < 42; k++) {
          var ga = granules() * Math.PI * 2;
          var gd = Math.sqrt(granules()) * r * 0.8;
          ctx.beginPath();
          ctx.arc(Math.cos(ga) * gd, Math.sin(ga) * gd, r * (0.025 + granules() * 0.04), 0, Math.PI * 2);
          ctx.fillStyle = granules() > 0.55 ? "rgba(255, 236, 190, 0.28)" : "rgba(150, 50, 12, 0.16)";
          ctx.fill();
        }
      }
      var cells = obj.tone === "giant"
        ? [[-0.2, 0.1, 0.28], [0.22, -0.12, 0.22], [0.05, 0.28, 0.16], [-0.15, -0.28, 0.14]]
        : [];
      for (var g = 0; g < cells.length; g++) {
        ctx.beginPath();
        ctx.arc(cells[g][0] * r, cells[g][1] * r, cells[g][2] * r, 0, Math.PI * 2);
        ctx.fillStyle = obj.tone === "giant" ? "rgba(90, 24, 16, 0.28)" : "rgba(255,248,220,0.28)";
        ctx.fill();
      }
    } else if (obj.tone === "apple") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.78);
      ctx.quadraticCurveTo(0, -r * 0.58, r * 0.1, -r * 0.78);
      ctx.strokeStyle = "rgba(60, 30, 18, 0.65)";
      ctx.lineWidth = glyphWidth(r);
      ctx.stroke();
    } else if (obj.tone === "rock") {
      ctx.strokeStyle = mark;
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.55);
      if (obj.id === "ceres") {
        atom(ctx, r * 0.12, r * 0.08, r * 0.07, "rgba(255,248,236,0.9)", mark, 1);
        atom(ctx, r * 0.24, r * 0.02, r * 0.035, "rgba(255,248,236,0.9)", mark, 1);
      } else if (obj.id === "halleys") {
        ctx.beginPath();
        ctx.moveTo(r * 0.2, -r * 0.1);
        ctx.quadraticCurveTo(r * 0.55, -r * 0.35, r * 0.4, -r * 0.55);
        ctx.strokeStyle = "rgba(255,248,236,0.45)";
        ctx.stroke();
      } else {
        var rand = seedRand(obj.id);
        for (var pit = 0; pit < (obj.id === "bennu" ? 7 : 4); pit++) {
          ctx.beginPath();
          ctx.arc((rand() - 0.5) * r * 1.1, (rand() - 0.5) * r * 1.1, r * (0.05 + rand() * 0.07), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (obj.tone === "star") {
      ctx.strokeStyle = mark;
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.8);
      star4(ctx, r * (obj.id === "neutron-star" ? 0.9 : 0.72));
      if (obj.id === "neutron-star") {
        ctx.save();
        ctx.globalAlpha *= 0.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.15, -r * 0.08);
        ctx.lineTo(0, 0);
        ctx.lineTo(-r * 0.15, r * 0.08);
        ctx.moveTo(r * 0.15, -r * 0.08);
        ctx.lineTo(0, 0);
        ctx.lineTo(r * 0.15, r * 0.08);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      var golden = Math.PI * (3 - Math.sqrt(5));
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      for (var d = 1; d <= 22; d++) {
        var rad = r * 0.86 * Math.sqrt(d / 22);
        var ang = d * golden;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    if (obj.tone === "apple") {
      styleLine(ctx, r, "rgba(70, 42, 24, 0.85)");
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.04, -r * 0.9, r * 0.12, -r * 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.2, -r * 0.74, r * 0.12, r * 0.06, 0.7, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(70, 120, 64, 0.9)";
      ctx.fill();
    }
    if (obj.tone !== "hole" && obj.tone !== "star") formLight(ctx, r * 0.96, obj.tone === "sun" || obj.tone === "giant");
    if (obj.tone === "earth") {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(186, 224, 255, 0.55)";
      ctx.lineWidth = Math.max(1.5, r * 0.03);
      ctx.stroke();
    }
    if (obj.tone === "neptune") {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.78, r * 0.16, -0.35, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(210, 226, 240, 0.45)";
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.7);
      ctx.stroke();
    }
  },

  ring: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    var orbit = obj.id === "moon-orbit" || obj.id === "earth-orbit" || obj.id === "neptune-orbit";
    if (!orbit) {
      ctx.save();
      ctx.globalAlpha *= 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = obj.paper;
      ctx.fill();
      ctx.restore();
      if (obj.id === "oort") {
        ctx.save();
        ctx.setLineDash([Math.max(2, r * 0.04), Math.max(3, r * 0.06)]);
        strokeCircle(ctx, r * 0.86, obj.ink, glyphWidth(r));
        ctx.restore();
        var rand = seedRand(obj.id);
        ctx.fillStyle = obj.ink;
        for (var s = 0; s < 18; s++) {
          var a = rand() * Math.PI * 2;
          var d = r * (0.62 + rand() * 0.24);
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(0.8, r * 0.015), 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        strokeCircle(ctx, r * 0.86, obj.ink, glyphWidth(r));
        strokeCircle(ctx, r * 0.7, obj.ink, Math.max(1, glyphWidth(r) * 0.4));
      }
      atom(ctx, 0, 0, r * 0.06, "#f0c14e", obj.ink, 1);
      if (obj.id === "heliopause") {
        atom(ctx, r * 0.86, r * 0.04, Math.max(1.6, r * 0.03), obj.paper, obj.ink, 1);
      }
      return;
    }
    strokeCircle(ctx, r * 0.8, obj.ink, glyphWidth(r));
    var primary = obj.id === "moon-orbit" ? "#6e9488" : "#f0c14e";
    var body = obj.id === "moon-orbit" ? "#d5d0c6" : obj.id === "neptune-orbit" ? "#6886c2" : "#6e9488";
    atom(ctx, 0, 0, r * (obj.id === "moon-orbit" ? 0.12 : 0.09), primary, obj.ink, glyphWidth(r) * 0.6);
    var ang = -0.7;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, ang - 0.45, ang);
    ctx.strokeStyle = "rgba(255,248,236,0.45)";
    ctx.stroke();
    atom(ctx, Math.cos(ang) * r * 0.8, Math.sin(ang) * r * 0.8, r * 0.055, body, obj.ink, glyphWidth(r) * 0.6);
  },

  spiral: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.id === "andromeda") {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * 0.32, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = paperWash(ctx, r, obj.paper);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * 0.32, -0.45, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.72, r * 0.07, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(42, 28, 16, 0.35)";
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.16, r * 0.1, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,248,236,0.92)";
      ctx.fill();
      return;
    }
    function arm(shift) {
      for (var i = 0; i < 42; i++) {
        var t0 = i / 42;
        var t1 = (i + 1) / 42;
        function pt(t) {
          var a = t * Math.PI * 3.8 + shift;
          var rad = r * (0.12 + t * 0.74);
          return [Math.cos(a) * rad, Math.sin(a) * rad * 0.58];
        }
        var p0 = pt(t0);
        var p1 = pt(t1);
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineWidth = r * (0.11 * (1 - t0) + 0.018);
        ctx.stroke();
      }
    }
    arm(0.4);
    arm(0.4 + Math.PI);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.24);
    g.addColorStop(0, "rgba(255,248,236,0.95)");
    g.addColorStop(1, obj.paper);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.16, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    var rand = seedRand(obj.id);
    for (var s = 0; s < 16; s++) {
      var t = rand();
      var a2 = t * Math.PI * 3.8 + (s % 2 ? Math.PI : 0) + 0.4;
      var rad2 = r * (0.2 + t * 0.65);
      ctx.beginPath();
      ctx.arc(Math.cos(a2) * rad2, Math.sin(a2) * rad2 * 0.58, Math.max(0.7, r * 0.012), 0, Math.PI * 2);
      ctx.fillStyle = rand() > 0.4 ? "rgba(255,248,236,0.9)" : obj.ink;
      ctx.fill();
    }
  },

  cluster: function (ctx, r, obj) {
    var rand = seedRand(obj.id);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.72);
    g.addColorStop(0, "rgba(255,248,236,0.42)");
    g.addColorStop(1, "rgba(255,248,236,0)");
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    for (var i = 0; i < 46; i++) {
      var a = rand() * Math.PI * 2;
      var d = Math.pow(rand(), 0.55) * r * 0.88;
      var sr = Math.max(0.7, r * (0.012 + (1 - d / r) * 0.045));
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, sr, 0, Math.PI * 2);
      ctx.fillStyle = rand() > 0.55 ? "rgba(255,248,236,0.92)" : obj.ink;
      ctx.fill();
    }
  },

  arc: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.id === "great-wall") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, r * 0.22);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.15, r * 0.35, r * 0.02);
      ctx.quadraticCurveTo(r * 0.6, r * 0.08, r * 0.86, -r * 0.18);
      ctx.lineTo(r * 0.86, r * 0.0);
      ctx.quadraticCurveTo(r * 0.55, r * 0.28, r * 0.2, r * 0.22);
      ctx.quadraticCurveTo(-r * 0.25, r * 0.12, -r * 0.86, r * 0.4);
      ctx.closePath();
      fillInk(ctx, r, obj);
      ctx.beginPath();
      for (var m = 0; m < 9; m++) {
        var t = m / 8;
        var x = -r * 0.78 + t * r * 1.5;
        var y = Math.sin(t * Math.PI) * -r * 0.18 + r * 0.02;
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - r * 0.1);
      }
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.arc(0, r * 0.35, r * 0.85, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    for (var i = 0; i < 8; i++) {
      var a = Math.PI * (1.22 + (i / 7) * 0.56);
      var gx = Math.cos(a) * r * 0.85;
      var gy = r * 0.35 + Math.sin(a) * r * 0.85;
      ctx.beginPath();
      ctx.ellipse(gx, gy - r * 0.04, r * 0.035, r * 0.018, a, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? obj.paper : obj.ink;
      ctx.fill();
    }
  },

  horizon: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    strokeCircle(ctx, r * 0.9, obj.ink, glyphWidth(r));
    strokeCircle(ctx, r * 0.74, obj.ink, Math.max(1, glyphWidth(r) * 0.4));
    ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.55);
    for (var i = 0; i < 24; i++) {
      var a = (i / 24) * Math.PI * 2;
      var inner = i % 3 === 0 ? 0.8 : 0.86;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * inner, Math.sin(a) * r * inner);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha *= 0.45;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.1);
    ctx.bezierCurveTo(-r * 0.1, -r * 0.35, r * 0.15, r * 0.05, r * 0.4, -r * 0.12);
    ctx.moveTo(-r * 0.2, r * 0.28);
    ctx.bezierCurveTo(r * 0.05, r * 0.05, r * 0.2, r * 0.4, r * 0.42, r * 0.18);
    ctx.stroke();
    ctx.restore();
    var rand = seedRand(obj.id);
    ctx.fillStyle = obj.ink;
    for (var s = 0; s < 7; s++) {
      ctx.beginPath();
      ctx.arc((rand() - 0.5) * r * 0.9, (rand() - 0.5) * r * 0.9, Math.max(0.8, r * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
  },

  wave: function (ctx, r, obj) {
    var cycles = obj.id === "gamma" ? 9 : 4;
    var amp = obj.id === "gamma" ? r * 0.2 : r * 0.36;
    function path() {
      ctx.beginPath();
      for (var i = 0; i <= 72; i++) {
        var t = i / 72;
        var x = -r * 0.88 + t * r * 1.76;
        var y = Math.sin(t * Math.PI * cycles) * amp * Math.sin(t * Math.PI);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    styleLine(ctx, r, obj.ink);
    ctx.save();
    path();
    ctx.globalAlpha *= 0.2;
    ctx.lineWidth = glyphWidth(r) * 3.2;
    ctx.stroke();
    ctx.restore();
    path();
    ctx.stroke();
  },

  block: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.tone === "plane") {
      ctx.beginPath();
      ctx.moveTo(r * 0.9, r * 0.02);
      ctx.quadraticCurveTo(r * 0.62, -r * 0.16, r * 0.4, -r * 0.12);
      ctx.lineTo(r * 0.22, -r * 0.24);
      ctx.quadraticCurveTo(r * 0.02, -r * 0.28, -r * 0.12, -r * 0.12);
      ctx.lineTo(-r * 0.7, -r * 0.08);
      ctx.lineTo(-r * 0.78, -r * 0.36);
      ctx.lineTo(-r * 0.9, -r * 0.08);
      ctx.lineTo(-r * 0.9, r * 0.1);
      ctx.lineTo(-r * 0.62, r * 0.08);
      ctx.lineTo(r * 0.55, r * 0.1);
      ctx.quadraticCurveTo(r * 0.8, r * 0.1, r * 0.9, r * 0.02);
      ctx.closePath();
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.moveTo(r * 0.12, r * 0.0);
      ctx.lineTo(-r * 0.22, -r * 0.36);
      ctx.lineTo(r * 0.2, -r * 0.02);
      ctx.moveTo(-r * 0.55, r * 0.04);
      ctx.lineTo(-r * 0.78, r * 0.22);
      ctx.lineTo(-r * 0.48, r * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r * 0.02, r * 0.1, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
      ctx.fillStyle = obj.ink;
      ctx.fill();
      return;
    }
    if (obj.tone === "iss") {
      var panels = [[-0.7, -0.5], [0.22, -0.5], [-0.7, 0.12], [0.22, 0.12]];
      for (var p = 0; p < panels.length; p++) {
        ctx.beginPath();
        ctx.rect(panels[p][0] * r, panels[p][1] * r, r * 0.42, r * 0.32);
        ctx.fillStyle = "rgba(186, 214, 228, 0.85)";
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(panels[p][0] * r + r * 0.21, panels[p][1] * r);
        ctx.lineTo(panels[p][0] * r + r * 0.21, panels[p][1] * r + r * 0.32);
        ctx.moveTo(panels[p][0] * r, panels[p][1] * r + r * 0.16);
        ctx.lineTo(panels[p][0] * r + r * 0.42, panels[p][1] * r + r * 0.16);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.06, r * 1.76, r * 0.12, r * 0.04);
      fillInk(ctx, r, obj);
      ctx.beginPath();
      ctx.roundRect(-r * 0.18, -r * 0.1, r * 0.28, r * 0.2, r * 0.06);
      fillInk(ctx, r, obj);
      return;
    }
    if (obj.tone === "court") {
      var tennis = obj.id === "tennis-court";
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, tennis ? -r * 0.4 : -r * 0.42, r * 1.76, tennis ? r * 0.8 : r * 0.84, r * 0.04);
      ctx.fillStyle = tennis ? "rgba(196, 140, 96, 0.45)" : "rgba(96, 130, 78, 0.4)";
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.65);
      if (tennis) {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.4);
        ctx.lineTo(0, r * 0.4);
        ctx.moveTo(-r * 0.42, -r * 0.4);
        ctx.lineTo(-r * 0.42, r * 0.4);
        ctx.moveTo(r * 0.42, -r * 0.4);
        ctx.lineTo(r * 0.42, r * 0.4);
        ctx.moveTo(-r * 0.42, 0);
        ctx.lineTo(r * 0.42, 0);
        ctx.stroke();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(0, r * 0.42);
      ctx.moveTo(-r * 0.88, -r * 0.2);
      ctx.lineTo(-r * 0.58, -r * 0.2);
      ctx.lineTo(-r * 0.58, r * 0.2);
      ctx.lineTo(-r * 0.88, r * 0.2);
      ctx.moveTo(r * 0.88, -r * 0.2);
      ctx.lineTo(r * 0.58, -r * 0.2);
      ctx.lineTo(r * 0.58, r * 0.2);
      ctx.lineTo(r * 0.88, r * 0.2);
      ctx.moveTo(-r * 0.88, -r * 0.1);
      ctx.lineTo(-r * 0.74, -r * 0.1);
      ctx.lineTo(-r * 0.74, r * 0.1);
      ctx.lineTo(-r * 0.88, r * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    if (obj.tone === "bus") {
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.32, r * 1.8, r * 0.58, r * 0.1);
      fillInk(ctx, r, obj);
      ctx.fillStyle = "rgba(42, 28, 16, 0.35)";
      for (var w = 0; w < 4; w++) {
        ctx.beginPath();
        ctx.roundRect(-r * 0.72 + w * r * 0.38, -r * 0.2, r * 0.26, r * 0.2, r * 0.03);
        ctx.fill();
      }
      ctx.strokeStyle = obj.ink;
      ctx.beginPath();
      ctx.arc(-r * 0.52, r * 0.26, r * 0.09, 0, Math.PI * 2);
      ctx.arc(r * 0.5, r * 0.26, r * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = obj.ink;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-r * 0.52, r * 0.26, r * 0.035, 0, Math.PI * 2);
      ctx.arc(r * 0.5, r * 0.26, r * 0.035, 0, Math.PI * 2);
      ctx.fillStyle = obj.paper;
      ctx.fill();
      return;
    }
    if (obj.tone === "island") {
      function island() {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.86);
        ctx.bezierCurveTo(r * 0.16, -r * 0.64, r * 0.28, -r * 0.12, r * 0.22, r * 0.32);
        ctx.quadraticCurveTo(r * 0.18, r * 0.58, r * 0.12, r * 0.74);
        ctx.lineTo(-r * 0.12, r * 0.74);
        ctx.quadraticCurveTo(-r * 0.2, r * 0.52, -r * 0.26, r * 0.08);
        ctx.bezierCurveTo(-r * 0.24, -r * 0.36, -r * 0.12, -r * 0.7, 0, -r * 0.86);
      }
      island();
      fillInk(ctx, r, obj);
      ctx.save();
      island();
      ctx.clip();
      ctx.strokeStyle = obj.ink;
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.4);
      ctx.beginPath();
      for (var s = 0; s < 5; s++) {
        var y = (-0.48 + s * 0.22) * r;
        ctx.moveTo(-r * 0.2, y);
        ctx.lineTo(r * 0.2, y);
      }
      ctx.moveTo(-r * 0.06, -r * 0.55);
      ctx.lineTo(-r * 0.04, r * 0.58);
      ctx.moveTo(r * 0.06, -r * 0.48);
      ctx.lineTo(r * 0.04, r * 0.55);
      ctx.stroke();
      ctx.fillStyle = "rgba(78, 102, 70, 0.72)";
      ctx.fillRect(-r * 0.08, -r * 0.4, r * 0.16, r * 0.32);
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.roundRect(-r * 0.8, -r * 0.36, r * 1.6, r * 0.72, r * 0.08);
    fillInk(ctx, r, obj);
  },

  span: function (ctx, r, obj) {
    styleLine(ctx, r, obj.ink);
    if (obj.id === "golden-gate") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, r * 0.22);
      ctx.lineTo(r * 0.9, r * 0.22);
      ctx.moveTo(-r * 0.55, r * 0.22);
      ctx.lineTo(-r * 0.55, -r * 0.48);
      ctx.moveTo(r * 0.55, r * 0.22);
      ctx.lineTo(r * 0.55, -r * 0.48);
      ctx.moveTo(-r * 0.9, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.28, -r * 0.55, -r * 0.48);
      ctx.moveTo(r * 0.9, r * 0.05);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.28, r * 0.55, -r * 0.48);
      ctx.moveTo(-r * 0.55, -r * 0.48);
      ctx.quadraticCurveTo(0, r * 0.08, r * 0.55, -r * 0.48);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.45);
      ctx.beginPath();
      for (var i = 0; i < 7; i++) {
        var t = 0.18 + (i / 6) * 0.64;
        var u = 1 - t;
        var x = (u * u * -0.55 + t * t * 0.55) * r;
        var y = (u * u * -0.48 + 2 * u * t * 0.08 + t * t * -0.48) * r;
        ctx.moveTo(x, y);
        ctx.lineTo(x, r * 0.22);
      }
      ctx.stroke();
      return;
    }
    if (obj.id === "trench") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.62);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.78, r * 0.1, -r * 0.6);
      ctx.quadraticCurveTo(r * 0.4, -r * 0.46, r * 0.7, -r * 0.64);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(0, r * 0.72);
      ctx.moveTo(-r * 0.08, r * 0.58);
      ctx.lineTo(0, r * 0.78);
      ctx.lineTo(r * 0.08, r * 0.58);
      ctx.stroke();
      return;
    }
    if (obj.id === "baikal") {
      smoothClosed(ctx, r, [[-0.88, 0.05], [-0.4, -0.22], [0.35, -0.16], [0.88, 0.02], [0.4, 0.2], [-0.3, 0.18]]);
      ctx.fillStyle = paperWash(ctx, r, obj.paper);
      ctx.fill();
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.84, 0);
    ctx.lineTo(r * 0.84, 0);
    ctx.moveTo(-r * 0.84, -r * 0.1);
    ctx.lineTo(-r * 0.84, r * 0.1);
    ctx.moveTo(r * 0.84, -r * 0.1);
    ctx.lineTo(r * 0.84, r * 0.1);
    ctx.stroke();
    if (obj.id === "proxima" || obj.id === "galactic-center") {
      atom(ctx, -r * 0.84, 0, r * 0.06, "#f0c14e", obj.ink, 1);
      if (obj.id === "proxima") star4(ctx, r * 0.16);
      ctx.save();
      ctx.translate(r * 0.84, 0);
      if (obj.id === "proxima") {
        star4(ctx, r * 0.16);
        fillCircle(ctx, r * 0.04, obj.ink);
      } else {
        fillCircle(ctx, r * 0.1, obj.paper);
        ctx.strokeStyle = obj.ink;
        strokeCircle(ctx, r * 0.1, obj.ink, glyphWidth(r) * 0.6);
      }
      ctx.restore();
      return;
    }
    if (obj.id === "andromeda-distance") {
      function mini(x) {
        ctx.beginPath();
        ctx.ellipse(x, 0, r * 0.1, r * 0.04, x < 0 ? -0.4 : 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      mini(-r * 0.84);
      mini(r * 0.84);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.08);
    ctx.lineTo(r * 0.06, 0);
    ctx.lineTo(0, r * 0.08);
    ctx.lineTo(-r * 0.06, 0);
    ctx.closePath();
    ctx.fill();
  }
};
