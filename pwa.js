"use strict";

(() => {
  const button = document.getElementById("installApp");
  let pendingPrompt = null;

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    pendingPrompt = event;
    button.hidden = false;
  });

  button.addEventListener("click", async () => {
    if (!pendingPrompt) return;
    const event = pendingPrompt;
    pendingPrompt = null;
    button.hidden = true;
    try {
      await event.prompt();
      await event.userChoice;
    } catch (error) {
      console.warn("Install prompt unavailable:", error);
    }
  });

  window.addEventListener("appinstalled", () => {
    pendingPrompt = null;
    button.hidden = true;
  });

  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js")
        .catch(error => console.warn("Offline cache unavailable:", error));
    });
  }
})();
