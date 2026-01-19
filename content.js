// Guard against double-injection (content_scripts + programmatic injection)
if (globalThis.__CGPA_CONTENT_SCRIPT_LOADED__) {
  // Already initialized in this isolated world.
} else {
  globalThis.__CGPA_CONTENT_SCRIPT_LOADED__ = true;

const PROFILE_KEY = "cgpaProfile";

const JOB_KEY = "cgpaJob";
const MAIN_CONTAINER_SELECTOR = "div.uk-card.uk-card-body.cn-pad-20.cn-fee-head";

function storageGet(key) {
  return new Promise((resolve) => {
    chrome.storage.local.get([key], (data) => resolve(data[key]));
  });
}

function storageSet(obj) {
  return new Promise((resolve) => {
    chrome.storage.local.set(obj, () => resolve());
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeLooseText(value) {
  if (value === null || value === undefined) return "";
  // Edge/Chromium sometimes preserves zero-width chars or NBSP from the DOM.
  // Normalize to keep subject keys + course codes stable across browsers.
  return String(value)
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCourseCode(value) {
  // Course codes should be compared without any whitespace.
  return normalizeLooseText(value).replace(/\s+/g, "");
}

function normalizeMarkText(value) {
  // Normalize unicode slash variants and spacing (Edge sometimes yields 1/3 styles).
  return normalizeLooseText(value).replace(/[⁄／]/g, "/");
}

function parseNumberLike(value) {
  const s = normalizeLooseText(value)
    // support comma decimal separators
    .replace(/,/g, ".");
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

async function waitFor(conditionFn, { timeoutMs = 15000, intervalMs = 200 } = {}) {
  const start = Date.now();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      const value = conditionFn();
      if (value) return value;
    } catch {
      // ignore and keep polling
    }
    if (Date.now() - start > timeoutMs) throw new Error("Timeout waiting for condition");
    await sleep(intervalMs);
  }
}

function parseMarkString(markStr) {
  if (!markStr) return 0;
  const left = normalizeMarkText(markStr).split("/")[0]?.trim();
  return parseNumberLike(left);
}

function parseMarkPair(markStr) {
  if (!markStr) return null;
  const normalized = normalizeMarkText(markStr);
  const m = normalized.match(/(\d+(?:[\.,]\d+)?)\s*\/\s*(\d+(?:[\.,]\d+)?)/);
  if (!m) return null;
  const scored = parseNumberLike(m[1]);
  const max = parseNumberLike(m[2]);
  if (!Number.isFinite(scored) || !Number.isFinite(max) || max <= 0) return null;
  return { scored, max };
}

function normalizeToHundredFromPairs(pairs) {
  const clamp100 = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
  };

  const valid = Array.isArray(pairs)
    ? pairs.filter((p) => p && Number.isFinite(p.scored) && Number.isFinite(p.max) && p.max > 0 && p.scored <= p.max)
    : [];
  if (!valid.length) return 0;

  const scoredSum = valid.reduce((a, p) => a + p.scored, 0);
  const maxSum = valid.reduce((a, p) => a + p.max, 0);
  if (!Number.isFinite(scoredSum) || !Number.isFinite(maxSum) || maxSum <= 0) return 0;

  return clamp100((scoredSum * 100) / maxSum);
}

function extractSem3Pairs(rawMarkStrings) {
  // SEM3 components are built from 20/30 and 50/50 patterns.
  // Ignore TOTAL rows like 78/100, 120/150, 160/200 by only allowing component denominators.
  const allowedMax = new Set([20, 30, 50]);
  return (Array.isArray(rawMarkStrings) ? rawMarkStrings : [])
    .map(parseMarkPair)
    .filter(Boolean)
    .filter((p) => allowedMax.has(Math.round(p.max)) && p.scored <= p.max);
}

function extractSem1Pairs(rawMarkStrings) {
  // SEM1 can be TH (20/30/20/30), TU/PR (20/30), or 50/50 components.
  // Ignore TOTAL rows like 78/100, 120/150, 160/200 by only allowing component denominators.
  const allowedMax = new Set([20, 30, 40, 50, 60]);
  return (Array.isArray(rawMarkStrings) ? rawMarkStrings : [])
    .map(parseMarkPair)
    .filter(Boolean)
    .filter((p) => allowedMax.has(Math.round(p.max)) && p.scored <= p.max);
}

function computeSubjectMarkEcsSem1(_subjectKey, rawMarkStrings) {
  const pairs = extractSem1Pairs(rawMarkStrings);
  if (pairs.length) return normalizeToHundredFromPairs(pairs);

  // Fallback: if parsing failed, keep old safe behavior.
  const vals = (Array.isArray(rawMarkStrings) ? rawMarkStrings : []).map(parseMarkString);
  const sum = Array.isArray(vals) ? vals.reduce((a, b) => a + b, 0) : 0;
  if (vals.length === 1) return sum * 2;
  return sum;
}

function computeSubjectMarkCompsSem3(_subjectKey, rawMarkStrings) {
  const pairs = extractSem3Pairs(rawMarkStrings);
  if (pairs.length) return normalizeToHundredFromPairs(pairs);

  // Fallback: if pairs parsing fails, keep old safe behavior.
  const vals = (Array.isArray(rawMarkStrings) ? rawMarkStrings : []).map(parseMarkString);
  const sum = Array.isArray(vals) ? vals.reduce((a, b) => a + b, 0) : 0;
  // Many SEM3 views are out of 50; default to *2 if it looks like that.
  if (vals.length === 1) return sum * 2;
  return sum;
}

function extractSem7ComponentMarks(subjectKey, rawMarkStrings) {
  const nameUpper = (subjectKey || "").toUpperCase();

  // Only accept real components; ignore TOTAL rows like 78/100, 45/50, etc.
  // We pick components by their denominators.
  let allowedMax = new Set();
  if (nameUpper.includes("MAJOR PROJECT")) {
    // CS: 25+25+25 (/75). AI&DS: 15+20+40 (/75). Sometimes the total 75 appears too.
    // Include 10 for ECS major project (10+20+20).
    allowedMax = new Set([10, 15, 20, 25, 40]);
  } else if (nameUpper.includes("PRACTICAL")) {
    // SEM7 Mech practicals: 20 + 30 = 50
    allowedMax = new Set([20, 30]);
  } else if (nameUpper.includes("LAB")) {
    if (nameUpper.includes("OPTIONAL") && (nameUpper.includes("COURSE-3") || nameUpper.includes("COURSE-4"))) {
      // Optional labs: 10 + 15 = 25
      allowedMax = new Set([10, 15]);
    } else {
      // Regular labs: either 25+25 or 20+30 = 50
      allowedMax = new Set([20, 25, 30]);
    }
  } else {
    // Theory subjects: 20+30+20+30 = 100
    allowedMax = new Set([20, 30]);
  }

  const pairsInOrder = (Array.isArray(rawMarkStrings) ? rawMarkStrings : [])
    .map(parseMarkPair)
    .filter(Boolean);

  const filtered = pairsInOrder.filter((p) => allowedMax.has(Math.round(p.max)) && p.scored <= p.max);
  if (filtered.length) return filtered.map((p) => p.scored);

  // Fallback: old behavior if parsing failed
  return (Array.isArray(rawMarkStrings) ? rawMarkStrings : []).map(parseMarkString);
}

function computeSubjectMarkMechSem7(subjectKey, componentMarks) {
  const safeSum = (arr) => (Array.isArray(arr) ? arr.reduce((a, b) => a + b, 0) : 0);
  const clamp100 = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
  };
  const scaleTo100 = (value, max) => {
    const v = Number(value);
    const m = Number(max);
    if (!Number.isFinite(v) || !Number.isFinite(m) || m <= 0) return 0;
    return (v * 100) / m;
  };

  const nameUpper = (subjectKey || "").toUpperCase();

  // SEM7 Mech Major Project I: total is /50 -> scale to /100
  if (nameUpper.includes("MAJOR PROJECT")) {
    const total = componentMarks.length >= 2 ? safeSum(componentMarks) : Number(componentMarks?.[0] ?? 0);
    return clamp100(scaleTo100(total, 50));
  }

  // SEM7 Mech practicals are /50 (20+30)
  if (nameUpper.includes("PRACTICAL")) {
    const total = componentMarks.length >= 2 ? safeSum(componentMarks) : Number(componentMarks?.[0] ?? 0);
    return clamp100(scaleTo100(total, 50));
  }

  // Theory subjects are already /100 (20+30+20+30)
  if (componentMarks.length >= 4) {
    return clamp100(safeSum(componentMarks.slice(0, 4)));
  }

  return clamp100(safeSum(componentMarks));
}

function computeSubjectMarkEcsSem7(subjectKey, componentMarks) {
  const safeSum = (arr) => (Array.isArray(arr) ? arr.reduce((a, b) => a + b, 0) : 0);
  const clamp100 = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
  };
  const scaleTo100 = (value, max) => {
    const v = Number(value);
    const m = Number(max);
    if (!Number.isFinite(v) || !Number.isFinite(m) || m <= 0) return 0;
    return (v * 100) / m;
  };

  const nameUpper = (subjectKey || "").toUpperCase();

  // ECS Major Project - I: total is /50 -> scale to /100
  if (nameUpper.includes("MAJOR PROJECT")) {
    const total = componentMarks.length >= 2 ? safeSum(componentMarks) : Number(componentMarks?.[0] ?? 0);
    return clamp100(scaleTo100(total, 50));
  }

  // ECS labs are /50 (20+30)
  if (nameUpper.includes("LAB")) {
    const total = componentMarks.length >= 2 ? safeSum(componentMarks) : Number(componentMarks?.[0] ?? 0);
    return clamp100(scaleTo100(total, 50));
  }

  // Theory subjects are already /100 (20+30+20+30)
  if (componentMarks.length >= 4) {
    return clamp100(safeSum(componentMarks.slice(0, 4)));
  }

  return clamp100(safeSum(componentMarks));
}


function normalizeProfile(profile) {
  const def = (window.CGPA_DEFAULT_PROFILE && {
    branch: window.CGPA_DEFAULT_PROFILE.branch,
    sem: window.CGPA_DEFAULT_PROFILE.sem,
  }) || { branch: "Comps", sem: "SEM5" };

  const branch = profile?.branch || def.branch;
  const sem = profile?.sem || def.sem;
  return { branch, sem };
}

function getCurriculumForProfile(profile) {
  const p = normalizeProfile(profile);
  const cur = window.CGPA_CURRICULUM;
  const entry = cur?.[p.branch]?.[p.sem];
  return entry || null;
}

function isSem5CsProfile(profile) {
  const p = normalizeProfile(profile);
  return p.sem === "SEM5" && (p.branch === "Comps" || p.branch === "CS");
}

function getFallbackSem5CsCredits(profile) {
  if (!isSem5CsProfile(profile)) return {};
  const credits = window.CGPA_CURRICULUM_FLAT?.sem5_cs?.credits;
  if (credits && typeof credits === "object" && Object.keys(credits).length) return credits;
  return {};
}

async function getActiveProfile(job) {
  // Priority: job.profile (fixed for run) -> saved profile -> default
  if (job?.profile) return normalizeProfile(job.profile);
  const saved = await storageGet(PROFILE_KEY);
  return normalizeProfile(saved);
}

function getCreditsForProfile(profile) {
  const c = getCurriculumForProfile(profile);
  const credits = c?.credits;
  if (credits && typeof credits === "object" && Object.keys(credits).length) return credits;

  // Fallback only for Sem5 CS/Comps.
  // For other branches/sems, returning CS credits would be incorrect.
  return getFallbackSem5CsCredits(profile);
}

// CGPA calculation is delegated to cgpa.js (shared generic calculator)
function calculateCGPAUsingProfile(marks, profile) {
  const creditsBySubject = getCreditsForProfile(profile);
  if (typeof window.calculateCGPAFromCredits === "function") {
    return window.calculateCGPAFromCredits(marks, creditsBySubject);
  }
  // Safety fallback (shouldn't happen if cgpa.js is loaded)
  return 0;
}

function mapSubjectKeyWithProfile(courseCode, rawSubjectName, profile) {
  const p = normalizeProfile(profile);
  const cur = getCurriculumForProfile(profile);

  // 1) Exact code mapping
  const exact = cur?.codeToSubjectKey?.[courseCode];
  if (exact) return exact;

  // 2) Prefix mapping
  const prefixes = Array.isArray(cur?.codePrefixToSubjectKey) ? cur.codePrefixToSubjectKey : [];
  for (const rule of prefixes) {
    if (!rule?.prefix || !rule?.subjectKey) continue;
    if (courseCode && String(courseCode).startsWith(String(rule.prefix))) return rule.subjectKey;
  }

  // 3) Name keyword mapping
  const nameUpper = (rawSubjectName || "").toUpperCase();
  const includesRules = Array.isArray(cur?.nameIncludesToSubjectKey) ? cur.nameIncludesToSubjectKey : [];
  for (const rule of includesRules) {
    if (!rule?.includesUpper || !rule?.subjectKey) continue;
    if (nameUpper.includes(String(rule.includesUpper).toUpperCase())) return rule.subjectKey;
  }

  // 4) Legacy fallback (only for Sem5 CS/Comps)
  if (p.sem === "SEM5" && (p.branch === "Comps" || p.branch === "CS")) {
    return mapSubjectKey(courseCode, rawSubjectName);
  }

  return null;
}

function mapSubjectKey(courseCode, rawSubjectName) {
  const nameUpper = (rawSubjectName || "").toUpperCase();

  // Core Subjects
  if (courseCode === "25PCC13CE11") return "Computer Networks";
  if (courseCode === "25PCC13CE12") return "Theory of Computer Science and Compiler Construction";
  if (courseCode === "25PCC13CE13") return "Operating System with System Programming";
  if (courseCode === "25PCC13CE14") return "Data Warehousing & Mining";

  // Program Elective
  if (
    courseCode.startsWith("25PEC13CE") ||
    nameUpper.includes("DEEP LEARNING AND REINFORCEMENT LEARNING") ||
    nameUpper.includes("HUMAN MACHINE INTERFACE")
  ) {
    return "Program Elective Course (DLRL/HMI)";
  }

  // Multidisciplinary / MDM
  if (
    courseCode.startsWith("25MDM4") ||
    nameUpper.includes("EMOTIONAL AND SPIRITUAL INTELLIGENCE") ||
    nameUpper.includes("HEALTH, WELLNESS AND PSYCHOLOGY")
  ) {
    return "MDM (ESI/HWP)";
  }

  // Lab Course
  if (
    courseCode.startsWith("25PECL13CE1") ||
    nameUpper.includes("NATURAL LANGUAGE PROCESSING LAB") ||
    nameUpper.includes("INNOVATIVE PRODUCT DEVELOPMENT LAB-PHASE1") ||
    nameUpper.includes("OPEN-SOURCE INTELLIGENCE AND THREAT INTELLIGENCE LAB")
  ) {
    return "Program Elective Course Lab (NLP/OSINT/IPD)";
  }

  // Open Elective(SCM/IoT/E-Vechicle/3D Printing)
  if (
    courseCode.startsWith("25OE13CE4") ||
    nameUpper.includes("SUPPLY CHAIN MANAGEMENT") ||
    nameUpper.includes("INTERNET OF THINGS") ||
    nameUpper.includes("E-VEHICLE") ||
    nameUpper.includes("3D PRINTING")
  ) {
    return "Open Elective (SCM/IoT/E-Vechicle/3D Printing)";
  }

  return null;
}

function extractRawMarkStringsFromMarksPage() {
  // Strategy 1: cells with '/'
  const candidates1 = Array.from(document.querySelectorAll("table td"))
    .map((td) => normalizeMarkText(td.textContent || ""))
    .filter((t) => /\//.test(t));
  const marks1 = candidates1.filter((t) => /\d+(?:[\.,]\d+)?\s*\/\s*\d+(?:[\.,]\d+)?/.test(t));
  if (marks1.length) return marks1;

  // Strategy 2: last column of body rows
  const lastTds = Array.from(document.querySelectorAll("tbody tr")).map((tr) => {
    const tds = tr.querySelectorAll("td");
    const last = tds[tds.length - 1];
    return normalizeMarkText(last?.textContent || "");
  });
  const marks2 = lastTds.filter((t) => /\d+(?:[\.,]\d+)?\s*\/\s*\d+(?:[\.,]\d+)?/.test(t));
  if (marks2.length) return marks2;

  // Strategy 3: regex over all table text
  const table = document.querySelector("table");
  const tableText = normalizeMarkText(table?.textContent || "");
  const matches = tableText.match(/\d+(?:[\.,]\d+)?\s*\/\s*\d+(?:[\.,]\d+)?/g);
  return matches ? matches.map((m) => normalizeMarkText(m)) : [];
}

function computeSubjectMarkSem5Normalized(subjectKey, rawMarkStrings) {
  const nameUpper = (subjectKey || "").toUpperCase();

  // SEM5 pages commonly include a TOTAL row (e.g., 78/100 or 120/150).
  // We avoid double counting by only accepting component denominators.
  let allowedMax;
  if (nameUpper.includes("MDM")) {
    // MDM is typically 50 + 50 (total 100)
    allowedMax = new Set([50]);
  } else {
    // Theory components are usually 20/30, but some subjects (e.g., Cloud Computing / DWM)
    // use 10/15/10/15 for theory and 20/30 for practical.
    // Practical/lab components are often 20/25/30.
    // Exclude 50/50 total rows by not allowing 50 here.
    allowedMax = new Set([10, 15, 20, 25, 30]);
  }

  const pairs = (Array.isArray(rawMarkStrings) ? rawMarkStrings : [])
    .map(parseMarkPair)
    .filter(Boolean)
    .filter((p) => allowedMax.has(Math.round(p.max)) && p.scored <= p.max);

  if (pairs.length) return normalizeToHundredFromPairs(pairs);
  return 0;
}

function computeSubjectMarkComps(subjectKey, componentMarks) {
  const corePlusOE = [
    "Computer Networks",
    "Theory of Computer Science and Compiler Construction",
    "Operating System with System Programming",
    "Data Warehousing & Mining",
    "Program Elective Course (DLRL/HMI)",
    "Open Elective (SCM/IoT/E-Vechicle/3D Printing)",
  ];

  if (corePlusOE.includes(subjectKey) && componentMarks.length >= 6) {
    const [ise1Theory, mse, ise2Theory, ese] = componentMarks.slice(0, 4);
    const [ise1Practical, ise2Practical] = componentMarks.slice(4, 6);
    const theoryTotal = ise1Theory + mse + ise2Theory + ese;
    const practicalTotal = ise1Practical + ise2Practical;
    const totalComputed = theoryTotal + practicalTotal;

    // Python logic: divide by 1.5 for all except Open Elective
    if (subjectKey === "Open Elective (SCM/IoT/E-Vechicle/3D Printing)") return totalComputed;
    return totalComputed / 1.5;
  }

  if (subjectKey === "MDM (ESI/HWP)" && componentMarks.length >= 2) {
    const [ise1, ise2] = componentMarks.slice(0, 2);
    return ise1 + ise2;
  }

  if (subjectKey === "Program Elective Course Lab (NLP/OSINT/IPD)" && componentMarks.length >= 2) {
    const sum = componentMarks.reduce((a, b) => a + b, 0);
    return sum * 2;
  }

  if (componentMarks.length === 1) {
    // Default scaling (mirrors the safe default path in your python)
    return componentMarks[0] * 2;
  }

  // Fallback: sum components
  return componentMarks.reduce((a, b) => a + b, 0);
}

function isEcsSem5NoScaleSubjectKey(subjectKey) {
  // ECS SEM5: these subjects are not out of 150, so they must NOT be divided by 1.5.
  // Normalize '&' vs 'and', whitespace, and case.
  const upper = normalizeLooseText(subjectKey).toUpperCase();
  const normalized = upper.replace(/&/g, "AND").replace(/\s+/g, " ").trim();
  return normalized === "OPEN ELECTIVE (CLOUD COMPUTING)" || normalized === "DATA WAREHOUSING AND MINING";
}

function computeSubjectMarkEcs(subjectKey, componentMarks, profile) {
  const nameUpper = (subjectKey || "").toUpperCase();
  // Lab: (usually 50+50) -> out of 100
  if ((subjectKey || "").toUpperCase().includes("LAB") && componentMarks.length >= 2) {
    const sum = componentMarks.reduce((a, b) => a + b, 0);
    return sum * 2;
  }

  //AoA
  // Keep this only for the 2-component view; if Contineo shows 6 components, the generic path should handle it.
  if ((subjectKey || "").toUpperCase().includes("ANALYSIS OF ALGORITHMS") && componentMarks.length === 2) {
    const sum = componentMarks.reduce((a, b) => a + b, 0);
    return sum * 2;
  }


  // MDM: ISE1 + ISE2
  if ((subjectKey || "").toUpperCase().includes("MDM") && componentMarks.length >= 2) {
    const [ise1, ise2] = componentMarks.slice(0, 2);
    return ise1 + ise2;
  }

  // Core / PEC / OE: same structure as Comps if marks page provides 6 components.
  if (componentMarks.length >= 6) {
    const [ise1Theory, mse, ise2Theory, ese] = componentMarks.slice(0, 4);
    const [ise1Practical, ise2Practical] = componentMarks.slice(4, 6);
    const theoryTotal = ise1Theory + mse + ise2Theory + ese;
    const practicalTotal = ise1Practical + ise2Practical;
    const totalComputed = theoryTotal + practicalTotal;

    // ECS: match Comps scaling rule — only Open Elective skips /1.5
    if (isEcsSem5NoScaleSubjectKey(subjectKey)) return totalComputed;
    return totalComputed / 1.5;
  }

  if (componentMarks.length === 1) {
    return componentMarks[0] * 2;
  }

  return componentMarks.reduce((a, b) => a + b, 0);
  
}

function computeSubjectMarkMech(subjectKey, componentMarks, profile) {
  const nameUpper = (subjectKey || "").toUpperCase();

  // MDM (50 + 50 = 100)
  if (nameUpper.includes("MDM") && componentMarks.length >= 2) {
    const [ise1, ise2] = componentMarks.slice(0, 2);
    return ise1 + ise2;
  }

  // Labs / PR-only / PEC lab: usually 2 components out of 50 -> scale to 100
  if (nameUpper.includes("LAB")) {
    if (componentMarks.length >= 2) {
      const sum = componentMarks.reduce((a, b) => a + b, 0);
      return sum * 2;
    }
    if (componentMarks.length === 1) return componentMarks[0] * 2;
  }

  // TH+PR or TH+TU combined: 6 components -> total is out of 150
  if (componentMarks.length >= 6) {
    const [ise1Theory, mse, ise2Theory, ese] = componentMarks.slice(0, 4);
    const [ise1Practical, ise2Practical] = componentMarks.slice(4, 6);
    const theoryTotal = ise1Theory + mse + ise2Theory + ese;
    const practicalTotal = ise1Practical + ise2Practical;
    const totalComputed = theoryTotal + practicalTotal;

    // Open Elective-4 totals to 100 (50 TH + 50 PR), so no /1.5
    // ECS: match Comps scaling rule — only Open Elective skips /1.5
    if (nameUpper.includes("OPEN ELECTIVE")) return totalComputed;
    return totalComputed / 1.5;
  }

  // TH-only subjects: 4 components already out of 100
  if (componentMarks.length === 4) {
    return componentMarks.reduce((a, b) => a + b, 0);
  }

  // TU/PR-only view: 2 components out of 50 -> scale to 100
  if (componentMarks.length === 2) {
    const sum = componentMarks.reduce((a, b) => a + b, 0);
    return sum * 2;
  }

  if (componentMarks.length === 1) return componentMarks[0] * 2;
  return componentMarks.reduce((a, b) => a + b, 0);
}

function computeSubjectMarkAids(subjectKey, componentMarks, profile) {
  const nameUpper = (subjectKey || "").toUpperCase();

  // MDM (table shows 50 + 50 = 100)
  if (nameUpper.includes("MDM") && componentMarks.length >= 2) {
    const [ise1, ise2] = componentMarks.slice(0, 2);
    return ise1 + ise2;
  }

  // Machine Learning: PR-only (50 marks) -> scale to 100
  if (nameUpper.includes("MACHINE LEARNING")) {
    if (componentMarks.length >= 2) {
      const sum = componentMarks.reduce((a, b) => a + b, 0);
      return sum * 2;
    }
    if (componentMarks.length === 1) return componentMarks[0] * 2;
  }

  // 6-component subjects: same as Comps
  if (componentMarks.length >= 6) {
    const [ise1Theory, mse, ise2Theory, ese] = componentMarks.slice(0, 4);
    const [ise1Practical, ise2Practical] = componentMarks.slice(4, 6);
    const theoryTotal = ise1Theory + mse + ise2Theory + ese;
    const practicalTotal = ise1Practical + ise2Practical;
    const totalComputed = theoryTotal + practicalTotal;

    // Only Open Elective skips /1.5
    if (nameUpper.includes("OPEN ELECTIVE")) return totalComputed;
    return totalComputed / 1.5;
  }

  // TU/PR-only view: 2 components usually out of 50 -> scale to 100
  if (componentMarks.length === 2) {
    const sum = componentMarks.reduce((a, b) => a + b, 0);
    return sum * 2;
  }

  if (componentMarks.length === 1) return componentMarks[0] * 2;
  return componentMarks.reduce((a, b) => a + b, 0);
}

function computeSubjectMarkCompsSem7(subjectKey, componentMarks) {
  const safeSum = (arr) => (Array.isArray(arr) ? arr.reduce((a, b) => a + b, 0) : 0);
  const clamp100 = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
  };
  const scaleTo100 = (value, max) => {
    const v = Number(value);
    const m = Number(max);
    if (!Number.isFinite(v) || !Number.isFinite(m) || m <= 0) return 0;
    return (v * 100) / m;
  };

  const nameUpper = (subjectKey || "").toUpperCase();

  // Major Project 1: total is /75 -> scale to /100
  if (nameUpper.includes("MAJOR PROJECT")) {
    const total = componentMarks.length >= 2 ? safeSum(componentMarks) : Number(componentMarks?.[0] ?? 0);
    return clamp100(scaleTo100(total, 75));
  }

  // Labs
  if (nameUpper.includes("LAB")) {
    const total = componentMarks.length >= 2 ? safeSum(componentMarks) : Number(componentMarks?.[0] ?? 0);

    // Department level optional labs are /25 (10+15)
    if (nameUpper.includes("OPTIONAL") && (nameUpper.includes("COURSE-3") || nameUpper.includes("COURSE-4"))) {
      return clamp100(scaleTo100(total, 25));
    }

    // Regular labs are /50 (25+25)
    return clamp100(scaleTo100(total, 50));
  }

  // Theory subjects are already /100 (20+30+20+30)
  if (componentMarks.length >= 4) {
    return clamp100(safeSum(componentMarks.slice(0, 4)));
  }

  return clamp100(safeSum(componentMarks));
}

function computeSubjectMarkWithProfile(subjectKey, componentMarks, profile) {
  const p = normalizeProfile(profile);
  if ((p.branch === "Comps" || p.branch === "CS" || p.branch === "CSE(AI&DS)" || p.branch === "Mech" || p.branch === "ECS") && p.sem === "SEM3") {
    return computeSubjectMarkCompsSem3(subjectKey, componentMarks);
  }
  if ((p.branch === "Comps" || p.branch === "CS") && p.sem === "SEM7") return computeSubjectMarkCompsSem7(subjectKey, componentMarks);
  if (p.branch === "CSE(AI&DS)" && p.sem === "SEM7") return computeSubjectMarkCompsSem7(subjectKey, componentMarks);
  if (p.branch === "ECS" && p.sem === "SEM7") return computeSubjectMarkEcsSem7(subjectKey, componentMarks);
  if (p.branch === "Mech" && p.sem === "SEM7") return computeSubjectMarkMechSem7(subjectKey, componentMarks);
  if (p.branch === "ECS" && p.sem === "SEM5") return computeSubjectMarkEcs(subjectKey, componentMarks, profile);
  if (p.branch === "CSE(AI&DS)" && p.sem === "SEM5") return computeSubjectMarkAids(subjectKey, componentMarks, profile);
  if (p.branch === "Mech" && p.sem === "SEM5") return computeSubjectMarkMech(subjectKey, componentMarks, profile);
  // Default: keep your current Comps behavior unchanged
  return computeSubjectMarkComps(subjectKey, componentMarks);
}

async function clickCieInRow(rowEl) {
  // Preferred: button with cn-cieclr and text 'CIE'
  const cieButton = Array.from(rowEl.querySelectorAll("a,button,input"))
    .map((el) => {
      const text = (el.textContent || "").trim();
      if (text === "CIE") return el;

      // Sometimes <a><button>...</button></a>
      const innerBtn = el.querySelector?.("button");
      const innerText = (innerBtn?.textContent || "").trim();
      if (innerText === "CIE") return el;
      return null;
    })
    .find(Boolean);

  if (!cieButton) throw new Error("CIE button not found in subject row");

  cieButton.scrollIntoView({ block: "center" });
  await sleep(300);
  cieButton.click();
}

async function navigateBackToDashboard() {
  window.history.back();
  await waitFor(
    () => document.querySelector(`${MAIN_CONTAINER_SELECTOR} table`),
    { timeoutMs: 15000 }
  );
}

function isDashboardPage() {
  return Boolean(document.querySelector(`${MAIN_CONTAINER_SELECTOR} table`));
}

function looksLikeMarksView() {
  // Heuristic: a table with cells containing "x/y" patterns.
  const cells = Array.from(document.querySelectorAll("table td"));
  return cells.some((td) => /\d+(?:[\.,]\d+)?\s*\/\s*\d+(?:[\.,]\d+)?/.test(normalizeMarkText(td.textContent || "")));
}

function getSubjectRowsFromDashboard() {
  const container = document.querySelector(MAIN_CONTAINER_SELECTOR);
  const table = container?.querySelector("table");
  if (!table) return [];
  return Array.from(table.querySelectorAll("tr")).filter((tr) => tr.querySelectorAll("td").length >= 2);
}

async function buildSubjectListFromDashboard(job) {
  await waitFor(() => document.querySelector(MAIN_CONTAINER_SELECTOR), { timeoutMs: 15000 });
  const rows = getSubjectRowsFromDashboard();
  if (!rows.length) throw new Error("No subject rows found on dashboard");

  const profile = await getActiveProfile(job);

  const subjects = [];
  const skipped = [];

  for (const row of rows) {
    const tds = row.querySelectorAll("td");
    const courseCode = normalizeCourseCode(tds[0]?.textContent || "");
    const rawSubjectName = normalizeLooseText(tds[1]?.textContent || "");
    const subjectKey = mapSubjectKeyWithProfile(courseCode, rawSubjectName, profile);
    if (!subjectKey) {
      skipped.push({ courseCode, rawSubjectName, reason: "unmapped" });
      continue;
    }
    subjects.push({ courseCode, rawSubjectName, subjectKey });
  }

  const nextJob = {
    ...job,
    subjects,
    index: 0,
    marks: job.marks || {},
    debug: {
      processed: 0,
      skipped,
      errors: (job.debug && job.debug.errors) || [],
    },
  };

  await storageSet({ [JOB_KEY]: nextJob });
  return nextJob;
}

async function finalizeJob(job) {
  const marks = job.marks || {};
  const profile = await getActiveProfile(job);
  const cgpa = calculateCGPAUsingProfile(marks, profile);
  const done = {
    ...job,
    status: "done",
    finishedAt: Date.now(),
    result: {
      cgpa,
      marks,
      profile,
      debug: job.debug || {},
    },
    error: null,
  };
  await storageSet({ [JOB_KEY]: done });
}

async function dashboardStep(job) {
  let working = job;
  if (!working.subjects) {
    working = await buildSubjectListFromDashboard(working);
  }

  if (!Array.isArray(working.subjects) || working.subjects.length === 0) {
    throw new Error("No mapped subjects found on dashboard");
  }

  const idx = Number(working.index ?? 0);
  if (idx >= working.subjects.length) {
    await finalizeJob(working);
    return;
  }

  const current = working.subjects[idx];
  const rows = getSubjectRowsFromDashboard();
  const row = rows.find((r) => {
    const tds = r.querySelectorAll("td");
    const code = normalizeCourseCode(tds[0]?.textContent || "");
    return code === current.courseCode;
  });

  if (!row) {
    const next = {
      ...working,
      index: idx + 1,
      debug: {
        ...(working.debug || {}),
        errors: [
          ...((working.debug && working.debug.errors) || []),
          { subjectKey: current.subjectKey, courseCode: current.courseCode, error: "Row not found on dashboard" },
        ],
      },
    };
    await storageSet({ [JOB_KEY]: next });
    return;
  }

  const next = {
    ...working,
    stage: "marks",
    currentSubject: current,
  };
  await storageSet({ [JOB_KEY]: next });

  await clickCieInRow(row);

  // If Contineo uses SPA/modal (no full reload), we still need to continue.
  setTimeout(() => {
    continueJobIfNeeded();
  }, 900);
}

async function marksStep(job) {
  const current = job.currentSubject;
  if (!current) throw new Error("Missing currentSubject while on marks step");

  const profile = await getActiveProfile(job);

  await waitFor(() => document.querySelector("table") || looksLikeMarksView(), { timeoutMs: 15000 });
  await sleep(400);

  const rawMarksStrings = extractRawMarkStringsFromMarksPage();
  const errors = (job.debug && job.debug.errors) || [];

  let computed = 0;
  if (!rawMarksStrings.length) {
    errors.push({ subjectKey: current.subjectKey, courseCode: current.courseCode, error: "No marks found" });
  } else {
    const p = normalizeProfile(profile);

    const clamp100 = (v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return 0;
      if (n < 0) return 0;
      if (n > 100) return 100;
      return n;
    };

    const normalizeTotalPairTo100 = () => {
      // If the marks page only exposes TOTAL like 78/100 (common in Edge due to DOM/text differences),
      // avoid treating it as a single /50 component (which would incorrectly *2).
      const pairs = rawMarksStrings.map(parseMarkPair).filter(Boolean);
      if (!pairs.length) return null;

      // Prefer the largest denominator as the total row.
      const best = pairs
        .filter((pp) => Number.isFinite(pp.max) && pp.max > 0 && Number.isFinite(pp.scored) && pp.scored <= pp.max)
        .sort((a, b) => b.max - a.max)[0];
      if (!best) return null;

      // Scale total to /100.
      return clamp100((best.scored * 100) / best.max);
    };

    // SEM1: normalize variable totals -> /100 using component denominators.
    if (p.sem === "SEM1" && (p.branch === "ECS" || p.branch === "CSE(AI&DS)" || p.branch === "Comps" || p.branch === "CS" || p.branch === "Mech")) {
      computed = computeSubjectMarkEcsSem1(current.subjectKey, rawMarksStrings);
    }

    // SEM3: normalize variable totals (100/150/200) -> /100 using component denominators.
    else if (p.sem === "SEM3" && (p.branch === "Comps" || p.branch === "CS" || p.branch === "CSE(AI&DS)" || p.branch === "Mech" || p.branch === "ECS")) {
      computed = computeSubjectMarkCompsSem3(current.subjectKey, rawMarksStrings);
    }

    // SEM7 CS + AI&DS + ECS: use component-based scaling
    // but first remove TOTAL rows by filtering using denominators.
    else if (p.sem === "SEM7" && (p.branch === "Comps" || p.branch === "CS" || p.branch === "CSE(AI&DS)" || p.branch === "ECS" || p.branch === "Mech")) {
      const componentMarks = extractSem7ComponentMarks(current.subjectKey, rawMarksStrings);
      if (p.branch === "ECS") computed = computeSubjectMarkEcsSem7(current.subjectKey, componentMarks);
      else if (p.branch === "Mech") computed = computeSubjectMarkMechSem7(current.subjectKey, componentMarks);
      else computed = computeSubjectMarkCompsSem7(current.subjectKey, componentMarks);
    }

    // SEM5: prefer pair-based normalization to avoid counting TOTAL rows.
    else if (p.sem === "SEM5") {
      // ECS special-case subjects: compute via mark pairs (keeps denominators) to avoid ordering/scale mistakes.
      if (p.branch === "ECS" && isEcsSem5NoScaleSubjectKey(current.subjectKey)) {
        const allowedMax = new Set([10, 15, 20, 30]);
        const pairs = rawMarksStrings
          .map(parseMarkPair)
          .filter(Boolean)
          // Only keep real component rows; drop TOTAL rows like */50, */100, */150.
          .filter((pp) => allowedMax.has(Math.round(pp.max)) && Number.isFinite(pp.scored) && pp.scored <= pp.max);
        const normalizedSpecial = normalizeToHundredFromPairs(pairs);
        if (normalizedSpecial > 0) {
          computed = normalizedSpecial;
        }
      }

      if (computed > 0) {
        // already computed via special-case
      }
      else {
      const normalized = computeSubjectMarkSem5Normalized(current.subjectKey, rawMarksStrings);
      if (normalized > 0) {
        computed = normalized;
      } else {
        // If we only have a total like 78/100 (or 120/150), normalize that to /100 first.
        const totalAs100 = normalizeTotalPairTo100();
        if (totalAs100 !== null && totalAs100 > 0) {
          computed = totalAs100;
        } else {
          const componentMarks = rawMarksStrings.map(parseMarkString);
          computed = computeSubjectMarkWithProfile(current.subjectKey, componentMarks, profile);
        }
      }
      }
    }

    else {
      const componentMarks = rawMarksStrings.map(parseMarkString);
      computed = computeSubjectMarkWithProfile(current.subjectKey, componentMarks, profile);
    }
  }

  const marks = { ...(job.marks || {}) };
  marks[current.subjectKey] = computed;

  const processed = Number(job.debug?.processed ?? 0) + 1;
  const next = {
    ...job,
    marks,
    index: Number(job.index ?? 0) + 1,
    stage: "dashboard",
    currentSubject: null,
    debug: {
      ...(job.debug || {}),
      processed,
      errors,
    },
  };

  await storageSet({ [JOB_KEY]: next });
  await navigateBackToDashboard();

  // Similar SPA/modal safety: keep advancing.
  setTimeout(() => {
    continueJobIfNeeded();
  }, 700);
}

let continueRunning = false;
async function continueJobIfNeeded() {
  if (continueRunning) return;
  continueRunning = true;
  try {
    const job = await storageGet(JOB_KEY);
    if (!job || job.status !== "running") return;

    // Prefer marks step when job expects marks and page looks like marks.
    if (job.stage === "marks" && job.currentSubject && looksLikeMarksView()) {
      await marksStep(job);
      return;
    }

    if (isDashboardPage()) {
      await dashboardStep(job);
      return;
    }

    // Non-dashboard page: treat as marks step if we have a current subject
    if (job.stage === "marks" && job.currentSubject) {
      await marksStep(job);
    }
  } catch (e) {
    const job = await storageGet(JOB_KEY);
    const msg = String(e?.message || e);
    if (job && job.status === "running") {
      await storageSet({
        [JOB_KEY]: {
          ...job,
          status: "error",
          finishedAt: Date.now(),
          error: msg,
        },
      });
    }
  } finally {
    continueRunning = false;
  }

}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "PING") {
    sendResponse({ ok: true });
    return;
  }

  if (request.action === "START_JOB") {
    // One-shot trigger; actual work continues across navigations.
    setTimeout(() => {
      continueJobIfNeeded();
    }, 0);
    sendResponse({ ok: true });
    return;
  }
});

// Auto-continue if a job is already running (survives dashboard <-> marks navigation)
setTimeout(() => {
  continueJobIfNeeded();
}, 0);

} // end __CGPA_CONTENT_SCRIPT_LOADED__ guard
