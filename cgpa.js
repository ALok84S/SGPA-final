(function initCgpaUtils() {
  // Shared CGPA calculator (like calculate_cgpa_generic in your all.py).
  //
  // - curriculum.js stores per-sem+branch CREDITS
  // - content.js extracts MARKS
  // - this file only converts (marks + credits) -> CGPA

  function gradePointFromMark(mark) {
    const raw = Number(mark);
    // if (!Number.isFinite(raw)) return 0;
    // const m = Math.max(0, Math.min(100, raw));
    if (!Number.isFinite(raw)) return 0;
    const m = Math.max(0, Math.min(100, raw));
    if (m >= 85) return 10;
    if (m >= 80) return 9;
    if (m >= 70) return 8;
    if (m >= 60) return 7;
    if (m >= 50) return 6;
    if (m >= 45) return 5;
    if (m >= 40) return 4;
    return 0;
  }

  // Generic: marks
  //   { "Subject A": 78, "Subject B": 66 }
  // credits
  //   { "Subject A": 3, "Subject B": 2 }
  function calculateCGPAFromCredits(marks, credits) {
    const marksObj = marks && typeof marks === "object" ? marks : {};
    const creditsObj = credits && typeof credits === "object" ? credits : {};

    let totalWeighted = 0;
    let creditSum = 0;

    // Iterate credits (expected subjects). If a mark is missing, treat as 0.
    for (const subject of Object.keys(creditsObj)) {
      const credit = Number(creditsObj[subject]);
      if (!Number.isFinite(credit) || credit <= 0) continue;

      const gp = gradePointFromMark(marksObj[subject] ?? 0);
      totalWeighted += gp * credit;
      creditSum += credit;
    }

    return creditSum ? totalWeighted / creditSum : 0;
  }

  // Expose globally (MV3 scripts don't use imports).
  window.calculateCGPAFromCredits = calculateCGPAFromCredits;
  window.gradePointFromMark = gradePointFromMark;
})();
