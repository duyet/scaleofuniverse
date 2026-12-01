var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.join(__dirname, "..");
var ctx = { Math: Math, console: console, performance: { now: function () { return 0; } } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "js/objects.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(root, "js/glyphs.js"), "utf8"), ctx);
vm.runInContext("prepareObjects();", ctx);

var OBJECTS = ctx.OBJECTS;
var BY_ID = ctx.BY_ID;
var TOUR = ctx.TOUR;
var PAINTERS = ctx.PAINTERS;
var failed = 0;

function fail(msg) {
  failed += 1;
  console.error("FAIL " + msg);
}

var ids = {};
OBJECTS.forEach(function (o) {
  if (ids[o.id]) fail("duplicate id " + o.id);
  ids[o.id] = true;
  if (!/^[a-z0-9-]+$/.test(o.id)) fail("bad id " + o.id);
  ["name", "measure", "blurb", "source", "href", "glyph"].forEach(function (key) {
    if (!o[key] || typeof o[key] !== "string") fail(o.id + " missing " + key);
  });
  if (!(o.metres > 0) || !isFinite(o.metres)) fail(o.id + " bad metres");
  if (o.href.indexOf("https://") !== 0) fail(o.id + " href");
  if (o.blurb.length < 40) fail(o.id + " blurb too short");
  if (typeof PAINTERS[o.glyph] !== "function") fail(o.id + " unknown glyph " + o.glyph);
  o.also.forEach(function (id) {
    if (!BY_ID[id]) fail(o.id + " also " + id);
  });
});

if (OBJECTS[0].id !== "planck") fail("first is " + OBJECTS[0].id);
if (OBJECTS[OBJECTS.length - 1].id !== "observable-universe") fail("last is " + OBJECTS[OBJECTS.length - 1].id);
if (Math.abs(BY_ID.planck.metres / 1.616e-35 - 1) > 0.02) fail("planck value");
if (BY_ID.human.metres !== 1.7) fail("human");
if (Math.abs(BY_ID.earth.metres / 1.274e7 - 1) > 0.02) fail("earth");
if (Math.abs(BY_ID.sun.metres / 1.393e9 - 1) > 0.02) fail("sun");
if (!(BY_ID["observable-universe"].metres > 1e26 && BY_ID["observable-universe"].metres < 1e27)) fail("universe span");

var chain = ["proton", "hydrogen", "dna", "hair", "human", "earth", "sun", "proxima", "milky-way", "observable-universe"];
for (var i = 1; i < chain.length; i++) {
  if (!(BY_ID[chain[i]].metres > BY_ID[chain[i - 1]].metres)) fail("order " + chain[i]);
}

TOUR.forEach(function (id) {
  if (!BY_ID[id]) fail("tour " + id);
});

for (var j = 1; j < OBJECTS.length; j++) {
  if (OBJECTS[j].metres < OBJECTS[j - 1].metres) fail("unsorted at " + OBJECTS[j].id);
}

if (OBJECTS.length < 90) fail("catalog short: " + OBJECTS.length);

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("ok " + OBJECTS.length + " objects, " + Object.keys(PAINTERS).length + " painters");
