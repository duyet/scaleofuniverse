function glyphWidth(r) {
  return Math.max(1, Math.min(r * 0.045, 6));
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

function highlightArc(ctx, r) {
  ctx.beginPath();
  ctx.strokeStyle = "rgba(255,248,236,0.55)";
  ctx.lineWidth = Math.max(1, Math.min(r * 0.035, 4));
  ctx.arc(0, 0, r * 0.72, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();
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

var PAINTERS = {
  point: function (ctx, r, obj) {
    fillCircle(ctx, r * 0.28, obj.ink);
    strokeCircle(ctx, r * 0.72, obj.ink, glyphWidth(r));
  },
  dashed: function (ctx, r, obj) {
    ctx.save();
    ctx.setLineDash([Math.max(3, r * 0.12), Math.max(3, r * 0.1)]);
    strokeCircle(ctx, r * 0.82, obj.ink, glyphWidth(r));
    ctx.restore();
    fillCircle(ctx, Math.max(1.5, r * 0.08), obj.ink);
  },
  nucleus: function (ctx, r, obj) {
    var rand = seedRand(obj.id);
    var n = 4 + Math.floor(rand() * 4);
    for (var i = 0; i < n; i++) {
      var a = rand() * Math.PI * 2;
      var d = rand() * r * 0.45;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.18 + rand() * 0.12), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? obj.ink : obj.paper;
      ctx.fill();
      ctx.strokeStyle = obj.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  },
  orbital: function (ctx, r, obj) {
    fillCircle(ctx, Math.max(2, r * 0.08), obj.ink);
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.85, r * 0.32, 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.85, r * 0.32, -0.8, 0, Math.PI * 2);
    ctx.stroke();
  },
  sticks: function (ctx, r, obj) {
    ctx.strokeStyle = obj.ink;
    ctx.fillStyle = obj.paper;
    ctx.lineWidth = glyphWidth(r);
    var pts;
    if (obj.tone === "water") pts = [[-r * 0.55, r * 0.28], [0, -r * 0.35], [r * 0.55, r * 0.28]];
    else if (obj.tone === "salt") pts = [[-r * 0.4, -r * 0.4], [r * 0.4, -r * 0.4], [r * 0.4, r * 0.4], [-r * 0.4, r * 0.4]];
    else pts = [[r * 0.7, 0], [r * 0.35, r * 0.6], [-r * 0.35, r * 0.6], [-r * 0.7, 0], [-r * 0.35, -r * 0.6], [r * 0.35, -r * 0.6]];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (obj.tone !== "water") ctx.closePath();
    ctx.stroke();
    for (var j = 0; j < pts.length; j++) {
      ctx.beginPath();
      ctx.arc(pts[j][0], pts[j][1], r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  },
  helix: function (ctx, r, obj) {
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    function strand(phase) {
      ctx.beginPath();
      for (var i = 0; i <= 48; i++) {
        var t = i / 48;
        var y = -r * 0.82 + t * r * 1.64;
        var x = Math.sin(t * Math.PI * 3.2 + phase) * r * 0.42;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    strand(0);
    strand(Math.PI);
    ctx.fillStyle = obj.paper;
    for (var k = 0; k < 5; k++) {
      var t2 = (k + 0.5) / 5;
      var y2 = -r * 0.82 + t2 * r * 1.64;
      var x2 = Math.sin(t2 * Math.PI * 3.2) * r * 0.42;
      ctx.beginPath();
      ctx.arc(x2, y2, Math.max(1.5, r * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  },
  blob: function (ctx, r, obj) {
    var rand = seedRand(obj.id);
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var a = (i / 40) * Math.PI * 2;
      var wobble = 0.78 + rand() * 0.28;
      var x = Math.cos(a) * r * wobble;
      var y = Math.sin(a) * r * wobble;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = obj.paper;
    ctx.fill();
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.stroke();
  },
  cell: function (ctx, r, obj) {
    fillCircle(ctx, r * 0.92, obj.paper);
    strokeCircle(ctx, r * 0.92, obj.ink, glyphWidth(r));
    if (obj.tone !== "disc") {
      fillCircle(ctx, r * 0.28, obj.ink);
    }
    ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    ctx.ellipse(r * 0.35, r * 0.2, r * 0.16, r * 0.1, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = obj.ink;
    ctx.fill();
  },
  rod: function (ctx, r, obj) {
    var thin = obj.tone === "hair" || obj.tone === "sheet" || obj.tone === "grain";
    var rw = r * (thin ? 0.28 : 0.42);
    var rh = r * 0.92;
    ctx.beginPath();
    ctx.roundRect(-rw, -rh, rw * 2, rh * 2, rw);
    ctx.fillStyle = obj.paper;
    ctx.fill();
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.stroke();
  },
  insect: function (ctx, r, obj) {
    ctx.fillStyle = obj.paper;
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = Math.max(1, glyphWidth(r) * 0.7);
    var legs = obj.tone === "mite" ? 4 : 3;
    for (var i = 0; i < legs; i++) {
      var y = -r * 0.25 + i * r * 0.22;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, y);
      ctx.lineTo(-r * 0.72, y - r * 0.18);
      ctx.moveTo(r * 0.1, y);
      ctx.lineTo(r * 0.72, y - r * 0.18);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, r * 0.08, r * 0.28, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -r * 0.48, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (obj.tone === "bee") {
      ctx.beginPath();
      ctx.ellipse(-r * 0.38, -r * 0.05, r * 0.28, r * 0.14, -0.6, 0, Math.PI * 2);
      ctx.ellipse(r * 0.38, -r * 0.05, r * 0.28, r * 0.14, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  },
  person: function (ctx, r, obj) {
    ctx.strokeStyle = obj.ink;
    ctx.fillStyle = obj.ink;
    ctx.lineWidth = Math.max(1.6, r * 0.075);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.arc(0, -r * 0.66, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(0, r * 0.16);
    ctx.moveTo(-r * 0.36, -r * 0.1);
    ctx.lineTo(r * 0.36, -r * 0.1);
    ctx.moveTo(0, r * 0.16);
    ctx.lineTo(-r * 0.26, r * 0.86);
    ctx.moveTo(0, r * 0.16);
    ctx.lineTo(r * 0.26, r * 0.86);
    ctx.stroke();
  },
  beast: function (ctx, r, obj) {
    ctx.fillStyle = obj.ink;
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = Math.max(1.4, r * 0.06);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(-r * 0.06, r * 0.02, r * 0.46, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    var hx = r * 0.4;
    ctx.beginPath();
    ctx.arc(hx, -r * 0.16, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    if (obj.tone !== "elephant") {
      ctx.beginPath();
      ctx.moveTo(hx - r * 0.08, -r * 0.28);
      ctx.lineTo(hx, -r * 0.56);
      ctx.lineTo(hx + r * 0.14, -r * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    if (obj.tone === "elephant") {
      ctx.moveTo(hx + r * 0.08, -r * 0.02);
      ctx.quadraticCurveTo(r * 0.78, r * 0.22, r * 0.46, r * 0.4);
    } else {
      ctx.moveTo(-r * 0.46, 0);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.28, -r * 0.52, -r * 0.4);
    }
    ctx.stroke();
    ctx.beginPath();
    var legs = [-0.34, -0.12, 0.1, 0.28];
    for (var i = 0; i < legs.length; i++) {
      ctx.moveTo(legs[i] * r, r * 0.16);
      ctx.lineTo(legs[i] * r, r * 0.58);
    }
    ctx.stroke();
  },
  whale: function (ctx, r, obj) {
    ctx.fillStyle = obj.ink;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.05);
    ctx.bezierCurveTo(-r * 0.2, -r * 0.55, r * 0.45, -r * 0.42, r * 0.9, -r * 0.02);
    ctx.bezierCurveTo(r * 0.45, r * 0.12, r * 0.1, r * 0.32, -r * 0.35, r * 0.22);
    ctx.bezierCurveTo(-r * 0.7, r * 0.42, -r * 0.9, r * 0.18, -r * 0.85, r * 0.05);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, r * 0.02);
    ctx.lineTo(-r * 1.0, -r * 0.28);
    ctx.lineTo(-r * 0.7, r * 0.02);
    ctx.lineTo(-r * 1.0, r * 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.15, r * 0.02, r * 0.16, r * 0.06, -0.5, 0, Math.PI * 2);
    ctx.fill();
  },
  tree: function (ctx, r, obj) {
    ctx.fillStyle = obj.ink;
    var trunk = obj.tone === "tall" ? r * 0.08 : r * 0.12;
    ctx.fillRect(-trunk, r * 0.15, trunk * 2, r * 0.75);
    ctx.fillStyle = obj.paper;
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    var caps = obj.tone === "tall"
      ? [[0, -r * 0.35, r * 0.28], [0, -r * 0.05, r * 0.36]]
      : [[-r * 0.22, -r * 0.05, r * 0.32], [r * 0.2, -r * 0.02, r * 0.3], [0, -r * 0.38, r * 0.34]];
    for (var i = 0; i < caps.length; i++) {
      ctx.beginPath();
      ctx.arc(caps[i][0], caps[i][1], caps[i][2], 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  },
  tower: function (ctx, r, obj) {
    ctx.fillStyle = obj.paper;
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    if (obj.tone === "needle") {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(r * 0.22, r * 0.85);
      ctx.lineTo(-r * 0.22, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, r * 0.85);
      ctx.lineTo(-r * 0.16, -r * 0.45);
      ctx.lineTo(r * 0.16, -r * 0.45);
      ctx.lineTo(r * 0.45, r * 0.85);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, r * 0.35);
      ctx.quadraticCurveTo(0, r * 0.05, r * 0.28, r * 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, -r * 0.92);
      ctx.stroke();
    }
  },
  mountain: function (ctx, r, obj) {
    ctx.fillStyle = obj.paper;
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.7);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.9, r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 0.28);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.22, -r * 0.28);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fill();
  },
  disc: function (ctx, r, obj) {
    fillCircle(ctx, r, obj.paper);
    if (obj.tone === "earth") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(40, 70, 58, 0.45)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.12, r * 0.4, r * 0.22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 0.28, r * 0.22, r * 0.26, r * 0.16, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (obj.tone === "jupiter") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      var bands = ["rgba(120,80,40,0.35)", "rgba(255,255,255,0.2)", "rgba(90,50,30,0.3)", "rgba(255,255,255,0.14)"];
      for (var i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(-r, -r * 0.7 + i * r * 0.38, r * 2, r * 0.16);
      }
      ctx.restore();
    } else if (obj.tone === "hole") {
      fillCircle(ctx, r * 0.62, "#0c0b09");
      strokeCircle(ctx, r * 0.78, obj.ink, Math.max(2, Math.min(r * 0.06, 8)));
    } else if (obj.tone === "sun" || obj.tone === "giant") {
      ctx.save();
      ctx.strokeStyle = obj.ink;
      ctx.globalAlpha *= 0.45;
      ctx.lineWidth = glyphWidth(r);
      for (var k = 0; k < 10; k++) {
        var a = (k / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
        ctx.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08);
        ctx.stroke();
      }
      ctx.restore();
    }
    strokeCircle(ctx, r, obj.ink, glyphWidth(r));
    if (obj.tone !== "hole") highlightArc(ctx, r);
  },
  ring: function (ctx, r, obj) {
    strokeCircle(ctx, r * 0.9, obj.ink, Math.max(1.25, glyphWidth(r)));
    fillCircle(ctx, Math.max(1.5, Math.min(r * 0.04, 4)), obj.ink);
  },
  spiral: function (ctx, r, obj) {
    fillCircle(ctx, r * 0.16, obj.paper);
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.beginPath();
    for (var i = 0; i <= 90; i++) {
      var t = i / 90;
      var a = t * Math.PI * 5.2;
      var rad = r * 0.08 + t * r * 0.85;
      var x = Math.cos(a) * rad;
      var y = Math.sin(a) * rad * 0.72;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (var j = 0; j <= 90; j++) {
      var t2 = j / 90;
      var a2 = t2 * Math.PI * 5.2 + Math.PI;
      var rad2 = r * 0.08 + t2 * r * 0.85;
      var x2 = Math.cos(a2) * rad2;
      var y2 = Math.sin(a2) * rad2 * 0.72;
      if (j === 0) ctx.moveTo(x2, y2);
      else ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  },
  cluster: function (ctx, r, obj) {
    var rand = seedRand(obj.id);
    for (var i = 0; i < 36; i++) {
      var a = rand() * Math.PI * 2;
      var d = Math.pow(rand(), 0.55) * r * 0.9;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1, r * (0.025 + rand() * 0.04)), 0, Math.PI * 2);
      ctx.fillStyle = rand() > 0.7 ? obj.paper : obj.ink;
      ctx.fill();
    }
  },
  arc: function (ctx, r, obj) {
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.beginPath();
    ctx.arc(0, r * 0.35, r * 0.95, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    var rand = seedRand(obj.id);
    for (var i = 0; i < 14; i++) {
      var t = 1.15 + (i / 13) * 0.7;
      var a = t * Math.PI;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.95, r * 0.35 + Math.sin(a) * r * 0.95, Math.max(1.2, r * 0.035), 0, Math.PI * 2);
      ctx.fillStyle = rand() > 0.5 ? obj.paper : obj.ink;
      ctx.fill();
    }
  },
  horizon: function (ctx, r, obj) {
    strokeCircle(ctx, r * 0.96, obj.ink, Math.max(1.25, glyphWidth(r)));
    strokeCircle(ctx, r * 0.82, obj.ink, 1);
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = 1;
    for (var i = 0; i < 24; i++) {
      var a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      ctx.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
      ctx.stroke();
    }
  },
  wave: function (ctx, r, obj) {
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.beginPath();
    for (var i = 0; i <= 40; i++) {
      var t = i / 40;
      var x = -r + t * r * 2;
      var y = Math.sin(t * Math.PI * 4) * r * 0.45;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  },
  block: function (ctx, r, obj) {
    ctx.fillStyle = obj.paper;
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    if (obj.tone === "plane") {
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.lineTo(r * 0.95, -r * 0.08);
      ctx.lineTo(r * 0.7, r * 0.06);
      ctx.lineTo(-r * 0.2, r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, 0);
      ctx.lineTo(-r * 0.55, -r * 0.42);
      ctx.lineTo(r * 0.15, -r * 0.02);
      ctx.moveTo(-r * 0.15, 0.02 * r);
      ctx.lineTo(-r * 0.5, r * 0.38);
      ctx.lineTo(r * 0.1, r * 0.06);
      ctx.stroke();
    } else if (obj.tone === "iss") {
      ctx.fillRect(-r * 0.85, -r * 0.06, r * 1.7, r * 0.12);
      ctx.strokeRect(-r * 0.85, -r * 0.06, r * 1.7, r * 0.12);
      ctx.fillRect(-r * 0.7, -r * 0.55, r * 0.35, r * 0.42);
      ctx.fillRect(r * 0.35, -r * 0.55, r * 0.35, r * 0.42);
      ctx.fillRect(-r * 0.7, r * 0.13, r * 0.35, r * 0.42);
      ctx.fillRect(r * 0.35, r * 0.13, r * 0.35, r * 0.42);
      ctx.strokeRect(-r * 0.7, -r * 0.55, r * 0.35, r * 0.42);
      ctx.strokeRect(r * 0.35, -r * 0.55, r * 0.35, r * 0.42);
    } else if (obj.tone === "court") {
      ctx.strokeRect(-r * 0.9, -r * 0.45, r * 1.8, r * 0.9);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, r * 0.45);
      ctx.stroke();
    } else if (obj.tone === "bus") {
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.32, r * 1.8, r * 0.64, r * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = obj.ink;
      for (var w = 0; w < 4; w++) {
        ctx.fillRect(-r * 0.7 + w * r * 0.38, -r * 0.18, r * 0.22, r * 0.22);
      }
    } else {
      ctx.beginPath();
      ctx.roundRect(-r * 0.85, -r * 0.4, r * 1.7, r * 0.8, 4);
      ctx.fill();
      ctx.stroke();
    }
  },
  span: function (ctx, r, obj) {
    ctx.strokeStyle = obj.ink;
    ctx.lineWidth = glyphWidth(r);
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, 0);
    ctx.lineTo(r * 0.85, 0);
    ctx.moveTo(-r * 0.85, -r * 0.18);
    ctx.lineTo(-r * 0.85, r * 0.18);
    ctx.moveTo(r * 0.85, -r * 0.18);
    ctx.lineTo(r * 0.85, r * 0.18);
    ctx.stroke();
  }
};
