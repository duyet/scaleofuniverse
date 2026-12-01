var LY = 9.4607304725808e15;
var AU = 149597870700;
var C = 299792458;
var HUMAN = 1.7;

var FLAG_LABEL = {
  hypothetical: "Hypothetical",
  effective: "Effective size",
  "upper bound": "Upper bound",
  uncertain: "Uncertain size",
  approximate: "Approximate",
  disputed: "Disputed"
};

var shownId = "";
var shownNearest = false;
var touring = false;
var tourIndex = 0;
var tourTimer = 0;
var hashTimer = 0;
var hintOn = true;
var dragging = false;
var dragMoved = false;
var searchOn = false;
var searchActive = 0;
var lastFrame = 0;
var loopOn = false;
var pinch = null;

function trimNum(n) {
  if (n >= 100) return String(Math.round(n));
  if (n >= 10) return n.toFixed(1).replace(/\.0$/, "");
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

var SUP_DIGIT = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

function supDigits(exp) {
  return String(exp).split("").map(function (ch) {
    if (ch === "-" || ch === "−") return "⁻";
    return SUP_DIGIT[ch] || ch;
  }).join("");
}

function sciText(n) {
  var exp = Math.floor(Math.log10(n));
  var mant = n / Math.pow(10, exp);
  return trimNum(mant) + " × 10" + supDigits(exp);
}

function formatCount(n) {
  if (!isFinite(n) || n <= 0) return "—";
  if (n < 0.001) return sciText(n);
  if (n < 10) return trimNum(n);
  if (n < 1e6) return Math.round(n).toLocaleString("en-US");
  return sciText(n);
}

function formatSciHTML(m) {
  var exp = Math.floor(Math.log10(m));
  var mant = m / Math.pow(10, exp);
  var digits = Math.abs(exp) >= 6 ? 2 : 2;
  var expStr = String(exp).replace("-", "−");
  return trimNum(Number(mant.toFixed(digits))) + " × 10<sup>" + expStr + "</sup> m";
}

function formatHuman(m) {
  if (m >= 0.1 * LY) {
    var ly = m / LY;
    if (ly >= 1e6) return formatCount(ly) + " light-years";
    return trimNum(ly) + " light-years";
  }
  if (m >= 0.05 * AU) return trimNum(m / AU) + " AU";
  if (m >= 1000) return trimNum(m / 1000) + " km";
  if (m >= 1) return trimNum(m) + " m";
  if (m >= 1e-3) return trimNum(m * 1e3) + " mm";
  if (m >= 1e-6) return trimNum(m * 1e6) + " µm";
  if (m >= 1e-9) return trimNum(m * 1e9) + " nm";
  if (m >= 1e-12) return trimNum(m * 1e12) + " pm";
  if (m >= 1e-15) return trimNum(m * 1e15) + " fm";
  return sciText(m) + " m";
}

function formatLight(m) {
  var s = m / C;
  if (s < 1e-18) return sciText(s) + " s";
  if (s < 1e-15) return trimNum(s * 1e18) + " as";
  if (s < 1e-12) return trimNum(s * 1e15) + " fs";
  if (s < 1e-9) return trimNum(s * 1e12) + " ps";
  if (s < 1e-6) return trimNum(s * 1e9) + " ns";
  if (s < 1e-3) return trimNum(s * 1e6) + " µs";
  if (s < 1) return trimNum(s * 1e3) + " ms";
  if (s < 60) return trimNum(s) + " s";
  if (s < 3600) return trimNum(s / 60) + " min";
  if (s < 86400) return trimNum(s / 3600) + " h";
  if (s < 86400 * 365.25) return trimNum(s / 86400) + " days";
  var y = s / (86400 * 365.25);
  if (y < 1e6) return trimNum(y) + " years";
  return formatCount(y) + " years";
}

function lightSentence(obj) {
  var t = formatLight(obj.metres);
  if (/distance|wavelength/.test(obj.measure)) return "Light covers this in " + t + ".";
  return "Light crosses it in " + t + ".";
}

function versusPerson(m) {
  var r = m / HUMAN;
  if (r > 0.98 && r < 1.02) return "This is the height the other comparisons use.";
  if (r >= 1) return formatCount(r) + "× the height of the 1.7 m person.";
  return "The 1.7 m person is " + formatCount(1 / r) + "× this length.";
}

function compareSentence(from, to) {
  var ratio = to.metres / from.metres;
  if (ratio >= 0.98 && ratio <= 1.02) return to.name + " is about this length.";
  if (ratio > 1) return to.name + " is " + formatCount(ratio) + "× this length.";
  return "This is " + formatCount(1 / ratio) + "× the length of " + to.name + ".";
}

function expLabel(x) {
  var exp = x.toFixed(2);
  if (exp === "-0.00") exp = "0.00";
  return exp.replace("-", "−");
}

function prefixNear(x) {
  var names = {
    "-35": "Planck scale",
    "-30": "quectometres",
    "-27": "rontometres",
    "-24": "yoctometres",
    "-21": "zeptometres",
    "-18": "attometres",
    "-15": "femtometres",
    "-12": "picometres",
    "-9": "nanometres",
    "-6": "micrometres",
    "-3": "millimetres",
    "0": "metres",
    "3": "kilometres",
    "6": "megametres",
    "9": "gigametres",
    "12": "terametres",
    "15": "petametres",
    "18": "exametres",
    "21": "zettametres",
    "24": "yottametres",
    "27": "ronnametres"
  };
  var n = Math.round(x);
  if (Math.abs(x - n) > 0.12) return bandAt(x).name.toLowerCase();
  return names[String(n)] || bandAt(x).name.toLowerCase();
}

function gapMessage(x) {
  var proton = Math.log10(BY_ID.proton.metres);
  var hydrogen = Math.log10(BY_ID.hydrogen.metres);
  if (x > proton + 0.4 && x < hydrogen - 0.4) {
    return "An atom is about 63,000 times wider than its nucleus. The stretch between them is the electron cloud.";
  }
  var best = Infinity;
  for (var i = 0; i < OBJECTS.length; i++) {
    best = Math.min(best, Math.abs(Math.log10(OBJECTS[i].metres) - x));
  }
  if (best > 0.35) return "Nothing in the catalog sits at this size. The ruler is still crossing empty scale.";
  return "";
}

function dismissHint() {
  if (!hintOn) return;
  hintOn = false;
  document.getElementById("hint").hidden = true;
}

function flyTo(id, fromTour) {
  var o = BY_ID[id];
  if (!o) return;
  if (!fromTour) stopTour();
  pinned = id;
  clearTimeout(hashTimer);
  var jump = Math.abs(Math.log10(o.metres) - CAMERA.x) > 0.6;
  setTarget(Math.log10(o.metres), jump);
  if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
  dismissHint();
  requestRender();
}

function stepObject(dir) {
  var focus = currentFocus();
  var next = focus.index + dir;
  if (next < 0 || next >= OBJECTS.length) return;
  flyTo(OBJECTS[next].id);
}

function startTour() {
  touring = true;
  tourIndex = 0;
  document.getElementById("btn-tour").textContent = "Stop";
  flyTo(TOUR[0], true);
  scheduleTour();
}

function scheduleTour() {
  clearTimeout(tourTimer);
  tourTimer = setTimeout(function () {
    if (!touring) return;
    tourIndex += 1;
    if (tourIndex >= TOUR.length) {
      stopTour();
      return;
    }
    flyTo(TOUR[tourIndex], true);
    scheduleTour();
  }, 5200);
}

function stopTour() {
  if (!touring) return;
  touring = false;
  clearTimeout(tourTimer);
  document.getElementById("btn-tour").textContent = "Tour";
}

function toggleTour() {
  if (touring) stopTour();
  else startTour();
}

function renderCard(obj) {
  var dLog = Math.abs(Math.log10(obj.metres) - CAMERA.x);
  if (CAMERA.tween && pinned === obj.id) dLog = 0;
  var band = bandAt(Math.log10(obj.metres));
  var eyebrow = band.name;
  if (obj.flag && FLAG_LABEL[obj.flag]) eyebrow += " · " + FLAG_LABEL[obj.flag];
  if (dLog > 0.35) eyebrow += " · nearest";
  document.getElementById("card-eyebrow").textContent = eyebrow;
  document.getElementById("card-name").textContent = obj.name;
  document.getElementById("card-size").innerHTML = formatSciHTML(obj.metres);
  document.getElementById("card-human").textContent = formatHuman(obj.metres);
  document.getElementById("card-measure").textContent = obj.measure;
  document.getElementById("card-light").textContent = lightSentence(obj);
  document.getElementById("card-versus").textContent = versusPerson(obj.metres);
  document.getElementById("card-blurb").textContent = obj.blurb;

  var links = document.getElementById("card-links");
  var html = "";
  var prev = obj.index > 0 ? OBJECTS[obj.index - 1] : null;
  var next = obj.index < OBJECTS.length - 1 ? OBJECTS[obj.index + 1] : null;
  if (prev) html += '<button type="button" data-go="' + prev.id + '">Smaller · ' + prev.name + "</button>";
  if (next) html += '<button type="button" data-go="' + next.id + '">Larger · ' + next.name + "</button>";
  for (var i = 0; i < obj.also.length; i++) {
    var other = BY_ID[obj.also[i]];
    if (!other) continue;
    html += '<button type="button" data-go="' + other.id + '">' + compareSentence(obj, other) + "</button>";
  }
  links.innerHTML = html;

  var source = document.getElementById("card-source");
  source.href = obj.href;
  source.textContent = obj.source;
  document.title = obj.name + " · Scale";
  shownId = obj.id;
  shownNearest = dLog > 0.35;
}

function updateReadout() {
  var exp = expLabel(CAMERA.x);
  document.getElementById("readout").innerHTML = "10<sup>" + exp + "</sup> m";
  document.getElementById("prefix").textContent = prefixNear(CAMERA.x);
  var thumb = document.getElementById("thumb");
  var t = (CAMERA.x - CAMERA.min) / (CAMERA.max - CAMERA.min);
  thumb.style.left = (t * 100) + "%";
  thumb.setAttribute("aria-valuenow", CAMERA.x.toFixed(2));
  thumb.setAttribute("aria-valuetext", "10 to the " + exp + " metres");
}

function updateGap() {
  var el = document.getElementById("gap");
  var msg = gapMessage(CAMERA.x);
  el.textContent = msg;
  el.hidden = !msg;
  var hint = document.getElementById("hint");
  if (hint) hint.hidden = !hintOn || !!msg;
}

function updateChrome() {
  updateReadout();
  updateGap();
  var focus = currentFocus();
  var nearest = Math.abs(Math.log10(focus.metres) - CAMERA.x) > 0.35;
  if (CAMERA.tween && pinned === focus.id) nearest = false;
  if (focus.id !== shownId || nearest !== shownNearest) renderCard(focus);
}

function scheduleHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(function () {
    if (searchOn || touring) return;
    if (CAMERA.tween || Math.abs(CAMERA.x - CAMERA.target) > 0.01) return;
    var id = currentFocus().id;
    if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
  }, 450);
}

function buildRuler() {
  var ticks = document.getElementById("ticks");
  var pips = document.getElementById("pips");
  var span = CAMERA.max - CAMERA.min;
  var tickHtml = "";
  for (var exp = -35; exp <= 27; exp++) {
    var t = (exp - CAMERA.min) / span;
    var cls = "tick";
    if (exp % 5 === 0) cls += " major";
    if (exp % 10 === 0 || exp === -35 || exp === 25) cls += " super";
    var label = exp % 5 === 0 ? "<span>" + String(exp).replace("-", "−") + "</span>" : "";
    tickHtml += '<i class="' + cls + '" style="left:' + (t * 100) + '%">' + label + "</i>";
  }
  ticks.innerHTML = tickHtml;
  var pipHtml = "";
  for (var i = 0; i < OBJECTS.length; i++) {
    var o = OBJECTS[i];
    var tp = (Math.log10(o.metres) - CAMERA.min) / span;
    pipHtml += '<button type="button" class="pip" data-go="' + o.id + '" style="left:' + (tp * 100) + '%" title="' + o.name + '" aria-label="' + o.name + '"></button>';
  }
  pips.innerHTML = pipHtml;
}

function markPips() {
  var id = currentFocus().id;
  var pips = document.querySelectorAll(".pip");
  for (var i = 0; i < pips.length; i++) {
    pips[i].classList.toggle("on", pips[i].getAttribute("data-go") === id);
  }
}

function expFromClient(clientX) {
  var rect = document.getElementById("ruler-track").getBoundingClientRect();
  var t = (clientX - rect.left) / rect.width;
  t = Math.max(0, Math.min(1, t));
  return CAMERA.min + t * (CAMERA.max - CAMERA.min);
}

function openSearch() {
  searchOn = true;
  searchActive = 0;
  var panel = document.getElementById("search");
  panel.hidden = false;
  var q = document.getElementById("q");
  q.value = "";
  renderResults("");
  q.focus();
}

function closeSearch() {
  searchOn = false;
  document.getElementById("search").hidden = true;
}

function renderResults(query) {
  var list = document.getElementById("results");
  var words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  var hits = [];
  for (var i = 0; i < OBJECTS.length && hits.length < 14; i++) {
    var o = OBJECTS[i];
    var hay = (o.name + " " + o.measure + " " + o.blurb).toLowerCase();
    var ok = true;
    for (var w = 0; w < words.length; w++) {
      if (hay.indexOf(words[w]) === -1) ok = false;
    }
    if (ok) hits.push(o);
  }
  if (!hits.length) {
    list.innerHTML = "<li class='empty'>No match</li>";
    return;
  }
  if (searchActive >= hits.length) searchActive = hits.length - 1;
  var html = "";
  for (var j = 0; j < hits.length; j++) {
    html += '<li><button type="button" data-go="' + hits[j].id + '"' + (j === searchActive ? " class='active'" : "") + ">" + hits[j].name + "<small>" + formatHuman(hits[j].metres) + "</small></button></li>";
  }
  list.innerHTML = html;
  list._hits = hits;
}

function wheelDecades(e) {
  var dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16;
  if (e.deltaMode === 2) dy *= window.innerHeight;
  var capped = Math.max(-180, Math.min(180, dy));
  return capped * 0.00075;
}

function requestRender() {
  if (loopOn) return;
  loopOn = true;
  lastFrame = performance.now();
  requestAnimationFrame(frame);
}

function frame(now) {
  var dt = Math.min(48, now - lastFrame);
  lastFrame = now;
  var moving = cameraTick(dt, now);
  if (STAGE.w < 2) resizeStage();
  drawStage();
  updateChrome();
  markPips();
  if (moving || dragging) {
    requestAnimationFrame(frame);
  } else {
    loopOn = false;
    scheduleHash();
  }
}

function initUI() {
  buildRuler();
  document.getElementById("btn-you").addEventListener("click", function () { flyTo("human"); });
  document.getElementById("btn-search").addEventListener("click", openSearch);
  document.getElementById("btn-tour").addEventListener("click", toggleTour);
  document.getElementById("search-close").addEventListener("click", closeSearch);
  document.getElementById("card-links").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-go]");
    if (btn) flyTo(btn.getAttribute("data-go"));
  });
  document.getElementById("pips").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-go]");
    if (!btn) return;
    e.stopPropagation();
    flyTo(btn.getAttribute("data-go"));
  });
  document.getElementById("results").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-go]");
    if (!btn) return;
    closeSearch();
    flyTo(btn.getAttribute("data-go"));
  });
  document.getElementById("q").addEventListener("input", function (e) {
    searchActive = 0;
    renderResults(e.target.value);
  });

  var track = document.getElementById("ruler-track");
  track.addEventListener("pointerdown", function (e) {
    if (e.target.closest(".pip")) return;
    dragging = true;
    dragMoved = false;
    track.setPointerCapture(e.pointerId);
    stopTour();
    dismissHint();
  });
  track.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    dragMoved = true;
    cancelTween();
    var x = expFromClient(e.clientX);
    CAMERA.x = x;
    CAMERA.target = x;
    releasePinIfFar();
    requestRender();
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    if (!dragMoved) {
      setTarget(expFromClient(e.clientX), true);
      releasePinIfFar();
      requestRender();
    }
  }
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);

  STAGE.canvas.addEventListener("pointerdown", onStageDown);
  STAGE.canvas.addEventListener("pointermove", onStageMove);
  STAGE.canvas.addEventListener("pointerup", onStageUp);
  STAGE.canvas.addEventListener("pointercancel", onStageUp);
  STAGE.canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  STAGE.canvas.addEventListener("wheel", function (e) {
    e.preventDefault();
    stopTour();
    dismissHint();
    cancelTween();
    setTarget(CAMERA.target + wheelDecades(e), false);
    releasePinIfFar();
    requestRender();
  }, { passive: false });

  window.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", function () {
    var id = location.hash.replace("#", "");
    if (BY_ID[id] && id !== currentFocus().id) flyTo(id);
  });
  window.addEventListener("resize", function () {
    resizeStage();
    requestRender();
  });
}

var stagePointer = null;

function onStageDown(e) {
  STAGE.canvas.setPointerCapture(e.pointerId);
  if (!pinch) pinch = { pointers: {}, moved: false };
  pinch.pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
  stagePointer = { x: e.clientX, y: e.clientY, moved: false, orbit: e.button === 2 || e.shiftKey };
}

function pinchPoints() {
  return Object.keys(pinch.pointers).map(function (k) { return pinch.pointers[k]; });
}

function pinchDistance() {
  var pts = pinchPoints();
  if (pts.length < 2) return 0;
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

function pinchCentroid() {
  var pts = pinchPoints();
  return {
    x: (pts[0].x + pts[1].x) / 2,
    y: (pts[0].y + pts[1].y) / 2
  };
}

function onStageMove(e) {
  var hit = hitTest(e.offsetX, e.offsetY);
  STAGE.canvas.style.cursor = hit ? "pointer" : "default";
  if (!pinch || !pinch.pointers[e.pointerId]) return;
  var prevDist = pinchDistance();
  pinch.pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
  var nextDist = pinchDistance();
  if (prevDist > 0 && nextDist > 0) {
    stopTour();
    dismissHint();
    cancelTween();
    setTarget(CAMERA.target - Math.log10(nextDist / prevDist), false);
    releasePinIfFar();
    var c1 = pinchCentroid();
    if (pinch.centroid) orbitBy(c1.x - pinch.centroid.x, c1.y - pinch.centroid.y);
    pinch.centroid = c1;
    pinch.moved = true;
    requestRender();
    return;
  }
  if (!stagePointer) return;
  var dx = e.clientX - stagePointer.x;
  var dy = e.clientY - stagePointer.y;
  if (Math.hypot(dx, dy) > 6) stagePointer.moved = true;
  if (e.shiftKey || (e.buttons & 2)) stagePointer.orbit = true;
  if (stagePointer.moved && Object.keys(pinch.pointers).length === 1) {
    stopTour();
    dismissHint();
    if (stagePointer.orbit) {
      orbitBy(dx, dy);
    } else {
      cancelTween();
      var delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      setTarget(CAMERA.target + delta * 0.0045, false);
      releasePinIfFar();
    }
    stagePointer.x = e.clientX;
    stagePointer.y = e.clientY;
    requestRender();
  }
}

function onStageUp(e) {
  if (pinch && pinch.pointers[e.pointerId]) delete pinch.pointers[e.pointerId];
  var keys = pinch ? Object.keys(pinch.pointers) : [];
  if (!keys.length) {
    if (stagePointer && !stagePointer.moved && !(pinch && pinch.moved)) {
      var rect = STAGE.canvas.getBoundingClientRect();
      var obj = hitTest(e.clientX - rect.left, e.clientY - rect.top);
      if (obj) flyTo(obj.id);
    }
    pinch = null;
    stagePointer = null;
  }
}

function onKey(e) {
  var tag = document.activeElement && document.activeElement.tagName;
  if (searchOn) {
    var hits = document.getElementById("results")._hits || [];
    if (e.key === "Escape") { closeSearch(); e.preventDefault(); }
    else if (e.key === "ArrowDown") { searchActive = Math.min(hits.length - 1, searchActive + 1); renderResults(document.getElementById("q").value); e.preventDefault(); }
    else if (e.key === "ArrowUp") { searchActive = Math.max(0, searchActive - 1); renderResults(document.getElementById("q").value); e.preventDefault(); }
    else if (e.key === "Enter" && hits[searchActive]) {
      var id = hits[searchActive].id;
      closeSearch();
      flyTo(id);
      e.preventDefault();
    }
    return;
  }
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) {
    openSearch();
    e.preventDefault();
    return;
  }
  if (e.key === "Escape") { stopTour(); return; }
  if (e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "ArrowDown")) {
    var ox = e.key === "ArrowRight" ? 36 : e.key === "ArrowLeft" ? -36 : 0;
    var oy = e.key === "ArrowDown" ? 28 : e.key === "ArrowUp" ? -28 : 0;
    orbitBy(ox, oy);
    requestRender();
    e.preventDefault();
    return;
  }
  if (e.key === "ArrowRight") {
    stopTour();
    dismissHint();
    cancelTween();
    setTarget(CAMERA.target + 0.15, false);
    releasePinIfFar();
    requestRender();
    e.preventDefault();
  } else if (e.key === "ArrowLeft") {
    stopTour();
    dismissHint();
    cancelTween();
    setTarget(CAMERA.target - 0.15, false);
    releasePinIfFar();
    requestRender();
    e.preventDefault();
  } else if (e.key === "ArrowUp") {
    stepObject(1);
    e.preventDefault();
  } else if (e.key === "ArrowDown") {
    stepObject(-1);
    e.preventDefault();
  }
}
