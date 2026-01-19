// Browser-safe extension API alias (Chrome/Edge expose `chrome`, Firefox supports `chrome` too)
const ext = globalThis.chrome ?? globalThis.browser;

let currentJob = {
  status: "idle", // idle | running | done | error
  startedAt: null,
  finishedAt: null,
  result: null,
  error: null,
};

const PROFILE_KEY = "cgpaProfile";

function queryTabs(queryInfo) {
  return new Promise((resolve, reject) => {
    ext.tabs.query(queryInfo, (tabs) => {
      const err = ext.runtime.lastError;
      if (err) {
        reject(new Error(err.message || String(err)));
        return;
      }
      resolve(Array.isArray(tabs) ? tabs : []);
    });
  });
}

function sendMessageToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    ext.tabs.sendMessage(tabId, message, (resp) => {
      const err = ext.runtime.lastError;
      if (err) {
        reject(new Error(err.message || String(err)));
        return;
      }
      resolve(resp);
    });
  });
}

function executeScriptInTab(tabId, files) {
  return new Promise((resolve, reject) => {
    if (!ext.scripting?.executeScript) {
      reject(new Error("scripting.executeScript is unavailable (missing permission or unsupported browser)."));
      return;
    }
    ext.scripting.executeScript(
      {
        target: { tabId },
        files,
      },
      () => {
        const err = ext.runtime.lastError;
        if (err) {
          reject(new Error(err.message || String(err)));
          return;
        }
        resolve();
      }
    );
  });
}

function getSavedProfile() {
  return new Promise((resolve) => {
    ext.storage.local.get([PROFILE_KEY], (data) => {
      const p = data?.[PROFILE_KEY];
      resolve(p || null);
    });
  });
}

async function ensureContentScript(tabId) {
  // Edge sometimes won't have the manifest content script injected yet (e.g., tab was open before extension load).
  // Try to ping; if it fails, inject and ping again.
  try {
    await sendMessageToTab(tabId, { action: "PING" });
    return;
  } catch {
    // Attempt programmatic injection
    await executeScriptInTab(tabId, ["curriculum.js", "cgpa.js", "content.js"]);
    // Verify
    await sendMessageToTab(tabId, { action: "PING" });
  }
}

async function saveJob() {
  await ext.storage.local.set({ cgpaJob: currentJob });
}

async function setJob(partial) {
  currentJob = { ...currentJob, ...partial };
  await saveJob();
}

ext.runtime.onInstalled.addListener(() => {
  // Initialize storage so popup has something to read.
  ext.storage.local.get(["cgpaJob"], (data) => {
    if (!data.cgpaJob) {
      ext.storage.local.set({ cgpaJob: currentJob });
    } else {
      currentJob = data.cgpaJob;
    }
  });
});

ext.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request?.action === "GET_STATUS") {
    ext.storage.local.get(["cgpaJob"], (data) => {
      sendResponse({ ok: true, job: data.cgpaJob || currentJob });
    });
    return true;
  }

  if (request?.action === "CLEAR_STATUS") {
    (async () => {
      await setJob({
        status: "idle",
        startedAt: null,
        finishedAt: null,
        result: null,
        error: null,
      });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (request?.action === "START_CALC") {
    (async () => {
      try {
        const tabs = await queryTabs({ active: true, currentWindow: true });
        const tab = tabs[0];
        if (!tab?.id) throw new Error("No active tab found");

        await ensureContentScript(tab.id);

        const profile = await getSavedProfile();

        // Create a job that the content script will advance across navigations.
        await setJob({
          status: "running",
          startedAt: Date.now(),
          finishedAt: null,
          result: null,
          error: null,
          profile,
          // State machine fields used by content script
          stage: "dashboard",
          subjects: null,
          index: 0,
          currentSubject: null,
          marks: {},
          debug: { processed: 0, skipped: [], errors: [] },
        });

        await sendMessageToTab(tab.id, { action: "START_JOB" });
        sendResponse({ ok: true });
      } catch (e) {
        let msg = String(e?.message || e);
        if (msg.includes("Receiving end does not exist")) {
          msg = "Open Contineo (crce-students.contineo.in), refresh the tab, and ensure extension Site access is allowed for this site in edge://extensions.";
        }
        await setJob({
          status: "error",
          finishedAt: Date.now(),
          error: msg,
        });
        sendResponse({ ok: false, error: msg });
      }
    })();

    return true;
  }
});
