const standalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone;
let status = "Connect once to save the game offline.";
function showStatus(message: string) {
  status = message;
  const el = document.querySelector("#offline-state");
  if (el) el.textContent = message;
}
export function installHelp() {
  if (location.protocol === "file:") return "";
  return `<div class="install-help"><strong>${standalone() ? "Dough & Co." : "Install on iPhone"}</strong>
 ${standalone() ? "" : "<p>In Safari, tap Share → Add to Home Screen. Turn on Open as Web App if shown, then tap Add. Open the icon once while online.</p>"}
 <p id="offline-state" role="status">${status}</p></div>`;
}
if (
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then(async (registration) => {
      registration.installing?.addEventListener("statechange", (e) => {
        if (
          (e.target as ServiceWorker).state === "redundant" &&
          !registration.active
        )
          showStatus("Offline setup failed. Reload when online.");
      });
      await navigator.serviceWorker.ready;
      showStatus("Saved for offline play on this device.");
    })
    .catch(() =>
      showStatus(
        "Offline play is unavailable. Check your connection and reload.",
      ),
    );
}

// On an iPhone launched from the Home Screen the visual and layout viewports
// can settle in separate frames, especially after a keyboard or rotation.
export let gameHeight = innerHeight;
function measureWindow() {
  const height = Math.max(
    innerHeight,
    Math.round(window.visualViewport?.height || 0),
  );
  // Home Screen WebKit may exclude the safe area from innerHeight after
  // resuming. Only compensate on a full-width portrait iPhone, never in a tab.
  const gap = screen.height - height;
  const compensate =
    standalone() &&
    /iPhone/.test(navigator.userAgent) &&
    innerWidth === screen.width &&
    height > innerWidth &&
    gap > 0 &&
    gap <= 110;
  gameHeight = compensate ? screen.height : height;
  document.documentElement.style.setProperty("--h", gameHeight + "px");
}
measureWindow();
window.addEventListener("pageshow", measureWindow);
window.addEventListener("resize", measureWindow);
window.visualViewport?.addEventListener("resize", measureWindow);
