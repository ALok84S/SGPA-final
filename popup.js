// document.getElementById("run").onclick = () => {
//   chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
//     chrome.tabs.sendMessage(tab.id, { run: true });
//   });
// };

// Browser-safe extension API alias (Chrome/Edge expose `chrome`, Firefox supports `chrome` too)
const ext = globalThis.chrome ?? globalThis.browser;

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function storageGet(key) {
  return new Promise((resolve) => {
    ext.storage.local.get([key], (data) => resolve(data[key]));
  });
}

function storageSet(obj) {
  return new Promise((resolve) => {
    ext.storage.local.set(obj, () => resolve());
  });
}

const PROFILE_KEY = "cgpaProfile";

function getDefaultProfile() {
  return (window.CGPA_DEFAULT_PROFILE && {
    branch: window.CGPA_DEFAULT_PROFILE.branch,
    sem: window.CGPA_DEFAULT_PROFILE.sem,
  }) || { branch: "Comps", sem: "SEM5" };
}

function normalizeProfile(profile) {
  const def = getDefaultProfile();
  const branch = profile?.branch || def.branch;
  const sem = profile?.sem || def.sem;
  return { branch, sem };
}

function setSubtitleForProfile(profile) {
  const el = document.getElementById("subtitle");
  if (!el) return;
  const p = normalizeProfile(profile);
  el.textContent = `${p.branch} • ${p.sem.replace(/^SEM/, "Sem ")} • Performance Overview`;
}

function fillSelectOptions(selectEl, values, placeholder) {
  if (!selectEl) return;
  selectEl.innerHTML = "";
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = placeholder;
  selectEl.appendChild(ph);
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    selectEl.appendChild(opt);
  }
}

function setBadge(status, text) {
  const badge = document.getElementById("statusBadge");
  if (!badge) return;
  badge.classList.remove("good", "warn", "bad", "neutral");
  if (status === "done") badge.classList.add("good");
  else if (status === "running") badge.classList.add("warn");
  else if (status === "error") badge.classList.add("bad");
  else badge.classList.add("neutral");
  badge.textContent = text;
}

function setProgress(processed, total, rightText) {
  const fill = document.getElementById("progressFill");
  const left = document.getElementById("progressLeft");
  const right = document.getElementById("progressRight");
  const pct = total > 0 ? Math.max(0, Math.min(1, processed / total)) : 0;
  if (fill) fill.style.width = `${Math.round(pct * 100)}%`;
  if (left) left.textContent = total > 0 ? `${processed}/${total}` : `${processed}/0`;
  if (right) right.textContent = rightText || "—";
}

function setCgpaValue(value) {
  const el = document.getElementById("cgpaValue");
  if (!el) return;
  if (value === null || value === undefined) {
    el.textContent = "—";
    return;
  }
  const num = Number(value);
  el.textContent = Number.isFinite(num) ? num.toFixed(2) : "—";
}

function setLastUpdated(ms) {
  const el = document.getElementById("lastUpdated");
  if (!el) return;
  if (!ms) {
    el.textContent = "";
    return;
  }
  const d = new Date(ms);
  el.textContent = `Updated ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

function renderMarks(marks) {
  const container = document.getElementById("marks");
  if (!container) return;
  container.innerHTML = "";

  const subjects = Object.keys(marks || {}).sort();
  if (!subjects.length) {
    const row = document.createElement("div");
    row.className = "markRow";
    const name = document.createElement("div");
    name.className = "markName";
    name.style.color = "rgba(255,255,255,0.62)";
    name.textContent = "No marks extracted yet.";
    const value = document.createElement("div");
    value.className = "markValue";
    value.style.color = "rgba(255,255,255,0.62)";
    value.textContent = "";
    row.appendChild(name);
    row.appendChild(value);
    container.appendChild(row);
    return;
  }

  for (const subject of subjects) {
    const row = document.createElement("div");
    row.className = "markRow";

    const name = document.createElement("div");
    name.className = "markName";
    name.textContent = subject;

    const value = document.createElement("div");
    value.className = "markValue";
    const num = Number(marks[subject] ?? 0);
    value.textContent = Number.isFinite(num) ? num.toFixed(2) : String(marks[subject]);

    row.appendChild(name);
    row.appendChild(value);
    container.appendChild(row);
  }
}

function renderJob(job) {
  if (!job) {
    setBadge("idle", "Idle");
    setText("result", "Open dashboard");
    setCgpaValue(null);
    setProgress(0, 0, "—");
    setLastUpdated(null);
    renderMarks({});
    return;
  }

  if (job.status === "idle") {
    setBadge("idle", "Idle");
    setText("result", "Ready");
    setCgpaValue(null);
    setProgress(0, 0, "—");
    setLastUpdated(null);
    renderMarks({});
    return;
  }

  if (job.status === "running") {
    const processed = Number(job.debug?.processed ?? 0);
    const total = Array.isArray(job.subjects) ? job.subjects.length : 0;
    const current = job.currentSubject?.subjectKey || "";
    const stage = job.stage || "";
    const progress = total ? `${processed}/${total}` : `${processed}`;
    const suffix = current ? ` — ${stage}: ${current}` : stage ? ` — ${stage}` : "";
    setBadge("running", "Running");
    setText("result", `Running ${progress}`);
    setCgpaValue(null);
    setProgress(processed, total, suffix ? suffix.replace(/^ — /, "") : "Working");
    setLastUpdated(job.startedAt || null);
    return;
  }

  if (job.status === "error") {
    setBadge("error", "Error");
    setText("result", job.error || "Failed");
    setCgpaValue(null);
    setProgress(0, 0, "—");
    setLastUpdated(job.finishedAt || null);
    renderMarks({});
    return;
  }

  if (job.status === "done") {
    const cgpa = Number(job.result?.cgpa ?? 0);
    setBadge("done", "Done");
    setText("result", "Completed");
    setCgpaValue(cgpa);
    const processed = Number(job.debug?.processed ?? 0);
    const total = Array.isArray(job.subjects) ? job.subjects.length : processed;
    setProgress(processed, total, "All subjects" );
    setLastUpdated(job.finishedAt || null);
    renderMarks(job.result?.marks || {});
  }
}

async function getStatus() {
  return new Promise((resolve) => {
    ext.runtime.sendMessage({ action: "GET_STATUS" }, (resp) => {
      resolve(resp);
    });
  });
}

async function loadAndRenderProfile() {
  const branches = Array.isArray(window.CGPA_BRANCHES) ? window.CGPA_BRANCHES : ["Comps", "ECS", "CSE(AI&DS)", "Mech"];
  const sems = Array.isArray(window.CGPA_SEMESTERS) ? window.CGPA_SEMESTERS : ["SEM1", "SEM3", "SEM5", "SEM7"];

  const branchSelect = document.getElementById("branchSelect");
  const semSelect = document.getElementById("semSelect");
  fillSelectOptions(branchSelect, branches, "Branch");
  fillSelectOptions(semSelect, sems, "Semester");

  const saved = await storageGet(PROFILE_KEY);
  const profile = normalizeProfile(saved);
  if (branchSelect) branchSelect.value = profile.branch;
  if (semSelect) semSelect.value = profile.sem;
  setSubtitleForProfile(profile);

  const onChange = async () => {
    const next = normalizeProfile({
      branch: branchSelect?.value,
      sem: semSelect?.value,
    });
    await storageSet({ [PROFILE_KEY]: next });
    setSubtitleForProfile(next);
  };

  if (branchSelect) branchSelect.addEventListener("change", onChange);
  if (semSelect) semSelect.addEventListener("change", onChange);
}

let pollTimer = null;

async function refreshStatusOnce() {
  const resp = await getStatus();
  if (!resp?.ok) return;
  renderJob(resp.job);
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(() => {
    refreshStatusOnce();
  }, 800);
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

document.getElementById("calculate").addEventListener("click", () => {
  setBadge("running", "Running");
  setText("result", "Starting…");
  setCgpaValue(null);
  setProgress(0, 0, "Starting");
  renderMarks({});
  startPolling();

  ext.runtime.sendMessage({ action: "START_CALC" }, (resp) => {
    if (ext.runtime.lastError) {
      setBadge("error", "Error");
      setText("result", "Extension error. Reload in edge://extensions and retry.");
      stopPolling();
      return;
    }

    if (!resp?.ok) {
      setBadge("error", "Error");
      setText("result", resp?.error || "Failed to start.");
      stopPolling();
      return;
    }
  });
});

document.getElementById("clear").addEventListener("click", () => {
  ext.runtime.sendMessage({ action: "CLEAR_STATUS" }, () => {
    refreshStatusOnce();
  });
});

// Initial render
refreshStatusOnce();
startPolling();

// Profile UI
loadAndRenderProfile();
