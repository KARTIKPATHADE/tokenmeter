(function () {
  var currentScript = document.currentScript;
  if (!currentScript) return;

  var scriptUrl = new URL(currentScript.src);
  var origin = scriptUrl.origin;

  var iframe = document.createElement("iframe");
  iframe.src = origin + "/embed";
  iframe.title = "TokenMeter LLM Cost Calculator";
  iframe.loading = "lazy";
  iframe.style.width = "100%";
  iframe.style.maxWidth = "560px";
  iframe.style.height = "460px";
  iframe.style.border = "0";
  iframe.style.borderRadius = "12px";
  iframe.style.overflow = "hidden";

  currentScript.parentNode.insertBefore(iframe, currentScript.nextSibling);
})();
