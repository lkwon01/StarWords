import { userManager } from "../../main.js";
import { progressConfig } from "./progress-config.js";
import { createProgressClient } from "./progress-client.js";

const client = createProgressClient({ ...progressConfig, getUser: () => userManager.getUser() });
const status = document.getElementById("accountProgressStatus");
const saveButton = document.getElementById("saveAccountProgress");
const retryButton = document.getElementById("retryAccountProgress");
let busy = false;
let loaded = false;
let saved = false;

function message(text) { status.textContent = text; }
function refresh() {
  saveButton.disabled = busy || !loaded || saved || !window.starWordsMission1.isComplete();
  retryButton.disabled = busy;
}
function failure(error) {
  const messages = {
    "not-configured": "Account progress is not connected yet. You can still practice in this browser.",
    "sign-in-required": "Sign in from the home page, then return and reload your account progress.",
    "account-changed": "Your account changed. Reload the page before saving progress."
  };
  message(messages[error.message] || "Could not reach account progress. Retry when you are online.");
}
async function load() {
  if (busy) return;
  busy = true;
  loaded = false;
  saved = false;
  refresh();
  message("Loading account progress…");
  try {
    const progress = await client.load();
    saved = progress.completed;
    loaded = true;
    if (saved) window.starWordsMission1.restoreCompletion();
    message(saved ? "Mission 1 complete — saved to your account." : "No Mission 1 completion saved to this account yet.");
  } catch (error) { failure(error); }
  finally { busy = false; refresh(); }
}
async function save() {
  if (busy || !loaded || saved || !window.starWordsMission1.isComplete()) return;
  busy = true;
  refresh();
  message("Saving Mission 1 to your account…");
  try {
    const progress = await client.complete();
    if (!progress.completed) throw new Error("invalid-response");
    saved = true;
    message("Mission 1 complete — saved to your account.");
  } catch (error) { failure(error); }
  finally { busy = false; refresh(); }
}
saveButton.addEventListener("click", save);
retryButton.addEventListener("click", load);
window.addEventListener("starwords:mission1-complete", () => {
  refresh();
  // Browser practice is never silently copied into a signed-in account.
  if (loaded && !saved) message("Mission 1 complete in this browser. Select Save to my account to keep it with your sign-in.");
});
window.addEventListener("starwords:mission1-reset", refresh);
userManager.events.addUserLoaded(() => { window.location.reload(); });
userManager.events.addUserUnloaded(() => { window.location.reload(); });
load();
