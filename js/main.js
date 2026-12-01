prepareObjects();
reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function () {
  syncReducedMotion();
  requestRender();
});
initStage();
initUI();

var hashId = location.hash.replace("#", "");
if (!BY_ID[hashId]) hashId = "human";
CAMERA.x = Math.log10(BY_ID[hashId].metres);
CAMERA.target = CAMERA.x;
pinned = hashId;
if (location.hash !== "#" + hashId) history.replaceState(null, "", "#" + hashId);

drawStage();
updateChrome();
markPips();
requestRender();
