prepareObjects();
reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", function () {
  syncReducedMotion();
  requestRender();
});
initStage();
initUI();

var hashId = location.hash.replace("#", "");
if (BY_ID[hashId]) {
  CAMERA.x = Math.log10(1.7);
  CAMERA.target = CAMERA.x;
  flyTo(hashId);
} else {
  CAMERA.x = Math.log10(1.7);
  CAMERA.target = CAMERA.x;
  history.replaceState(null, "", "#human");
}

drawStage();
updateChrome();
markPips();
requestRender();
