// Global curriculum configuration for the extension.
// Fill this with subject codes + credits when ready.
// This file is loaded before content.js and popup.js so they can read it.

(function initCurriculum() {
  const BRANCHES = ["Comps", "ECS", "CSE(AI&DS)", "Mech"];
  const SEMESTERS = ["SEM1", "SEM3", "SEM5", "SEM7"];

  // Helper template generator (keeps structure consistent).
  function blankCurriculum() {
    return {
      // Map exact Contineo course code -> canonical subject key
      // Example: "25PCC13CE11": "Computer Networks"
      codeToSubjectKey: {},

      // Prefix-based mapping (useful for elective/lab groups)
      // Example: [{ prefix: "25OE", subjectKey: "Open Elective" }]
      codePrefixToSubjectKey: [],

      // Name keyword mapping (fallback when codes vary)
      // Example: [{ includesUpper: "SUPPLY CHAIN MANAGEMENT", subjectKey: "Open Elective" }]
      nameIncludesToSubjectKey: [],

      // Credits keyed by canonical subject key
      // Example: { "Computer Networks": 3, "Open Elective": 2 }
      credits: {},
    };
  }

  function buildCurriculum({ credits = {}, codeToSubjectKey = {}, codePrefixToSubjectKey = [], nameIncludesToSubjectKey = [] } = {}) {
    return {
      ...blankCurriculum(),
      credits,
      codeToSubjectKey,
      codePrefixToSubjectKey,
      nameIncludesToSubjectKey,
    };
  }

  // ============================================================
  // all.py style structure
  //
  // In all.py you have functions like:
  //   calculate_cgpa_sem4_ce(marks): credits = {...}
  //
  // Here we do the same idea but as per-sem+branch “builder” functions
  // that return:
  //   { credits, codeToSubjectKey, codePrefixToSubjectKey, nameIncludesToSubjectKey }
  //
  // You will later fill SEM1/SEM3/SEM7 for each branch.
  // ============================================================

  // ---------- Comps (CS) SEM 5 (already working in your content.js legacy mapping) ----------
  // We define it here so the profile-based mapping works without relying on hard-coded logic.
  function build_sem5_comps() {
    return buildCurriculum({
      credits: {
        "Computer Networks": 3,
        "Operating System with System Programming": 3,
        "Theory of Computer Science and Compiler Construction": 3,
        "Data Warehousing & Mining": 3,
        "Program Elective Course (DLRL/HMI)": 3,
        "Open Elective (SCM/IoT/E-Vechicle/3D Printing)": 2,
        "MDM (ESI/HWP)": 2,
        "Program Elective Course Lab (NLP/OSINT/IPD)": 1,
      },
      codeToSubjectKey: {
        // Core
        "25PCC13CE11": "Computer Networks",
        "25PCC13CE12": "Theory of Computer Science and Compiler Construction",
        "25PCC13CE13": "Operating System with System Programming",
        "25PCC13CE14": "Data Warehousing & Mining",
      },
      codePrefixToSubjectKey: [
        // Program elective
        { prefix: "25PEC13CE", subjectKey: "Program Elective Course (DLRL/HMI)" },
        // Multidisciplinary / MDM
        { prefix: "25MDM4", subjectKey: "MDM (ESI/HWP)" },
        // Lab
        { prefix: "25PECL13CE1", subjectKey: "Program Elective Course Lab (NLP/OSINT/IPD)" },
        // Open elective
        { prefix: "25OE13CE4", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
        // Some Contineo instances show Open Elective-4 as 25OE04X / 25OE04..
        { prefix: "25OE04", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
      ],
      nameIncludesToSubjectKey: [
        // Program elective keywords
        { includesUpper: "DEEP LEARNING AND REINFORCEMENT LEARNING", subjectKey: "Program Elective Course (DLRL/HMI)" },
        { includesUpper: "HUMAN MACHINE INTERFACE", subjectKey: "Program Elective Course (DLRL/HMI)" },
        // MDM keywords
        { includesUpper: "EMOTIONAL AND SPIRITUAL INTELLIGENCE", subjectKey: "MDM (ESI/HWP)" },
        { includesUpper: "HEALTH, WELLNESS AND PSYCHOLOGY", subjectKey: "MDM (ESI/HWP)" },
        // Lab keywords
        { includesUpper: "NATURAL LANGUAGE PROCESSING LAB", subjectKey: "Program Elective Course Lab (NLP/OSINT/IPD)" },
        { includesUpper: "INNOVATIVE PRODUCT DEVELOPMENT LAB-PHASE1", subjectKey: "Program Elective Course Lab (NLP/OSINT/IPD)" },
        { includesUpper: "OPEN-SOURCE INTELLIGENCE AND THREAT INTELLIGENCE LAB", subjectKey: "Program Elective Course Lab (NLP/OSINT/IPD)" },
        // Open elective keywords
        { includesUpper: "SUPPLY CHAIN MANAGEMENT", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
        { includesUpper: "INTERNET OF THINGS", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
        { includesUpper: "E-VEHICLE", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
        { includesUpper: "3D PRINTING", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
        // Generic label variants
        { includesUpper: "OPEN ELECTIVE-4", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
        { includesUpper: "OPEN ELECTIVE 4", subjectKey: "Open Elective (SCM/IoT/E-Vechicle/3D Printing)" },
      ],
    });
  }

  // ---------- ECS SEM 5 (from your screenshot) ----------
  function build_sem5_ecs() {
    return buildCurriculum({
      credits: {
        "Control Systems": 3,
        "Computer Networks": 3,
        "Artificial Intelligence": 3,
        "Analysis of Algorithms": 1,
        "Data Warehousing and Mining": 2,
        // Keep a single common key for whichever PEC subject you have (Cryptography / AJP / etc.)
        "Program Elective (Crypto/Automation)": 3,
        "Program Elective Lab (Java/Biomedical)": 1,
        "Open Elective (Cloud Computing)": 2,
        "MDM (ESI/HWP)": 2,
      },
      codeToSubjectKey: {
        // Core
        "25PCC13EC11": "Control Systems",
        "25PCC13EC12": "Computer Networks",
        "25PCC13EC13": "Artificial Intelligence",
        "25PCC13EC14": "Analysis of Algorithms",
        "25PCC13EC15": "Data Warehousing and Mining",
      },
      //"25PEC13EC21": "Program Elective",
      // "25PEC13EC22": "Program Elective",

      codePrefixToSubjectKey: [
        // Program elective (add separately; don't use "A" || "B")
        { prefix: "25PEC13EC21", subjectKey: "Program Elective (Crypto/Automation)" },
        { prefix: "25PEC13EC11", subjectKey: "Program Elective (Crypto/Automation)" },
        //{ prefixes: ["25PEC13EC21", "25PEC13EC11"], subjectKey: "Program Elective" }

        // Multidisciplinary / MDM
        { prefix: "25MDM4", subjectKey: "MDM (ESI/HWP)" },

        // Lab
        { prefix: "25PEC13EC22", subjectKey: "Program Elective Lab (Java/Biomedical)" },
        { prefix: "25PEC13EC12", subjectKey: "Program Elective Lab (Java/Biomedical)" },
        // { prefix: "25PEC13EC22" || "25PEC13EC12", subjectKey: "Program Elective Course Lab" },

        // Open elective
        { prefix: "25OEEC41", subjectKey: "Open Elective (Cloud Computing)" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "CLOUD COMPUTING", subjectKey: "Open Elective (Cloud Computing)" },
         // MDM keywords
        { includesUpper: "EMOTIONAL AND SPIRITUAL INTELLIGENCE", subjectKey: "MDM (ESI/HWP)" },
        { includesUpper: "HEALTH, WELLNESS AND PSYCHOLOGY", subjectKey: "MDM (ESI/HWP)" },
      ],
    });
  }

  // ---------- CSE(AI&DS) SEM 5 (from your screenshot) ----------
  function build_sem5_cse_aids() {
    return buildCurriculum({
      credits: {
        "Operating System": 3,
        "Computer Network": 3,
        "Artificial Intelligence": 3,
        "Machine Learning": 1,
        "Theoretical Computer Science": 3,
        "Program Elective Course": 3,
        // Same MDM as other branches (HWP / ESI)
        "MDM (ESI/HWP)": 2,
        "Open Elective": 2,
      },
      codeToSubjectKey: {
        "25PCC13CS11": "Operating System",
        "25PCC13CS12": "Computer Network",
        "25PCC13CS13": "Artificial Intelligence",
        "25PCC13CS14": "Machine Learning",
        "25PCC13CS15": "Theoretical Computer Science",
      },
      codePrefixToSubjectKey: [
        // Program elective (code in table shown as 25PEC1CSXX)
        { prefix: "25PEC1CS", subjectKey: "Program Elective Course" },

        // MDM (code in table shown as 25MDM03X)
        { prefix: "25MDM03", subjectKey: "MDM (ESI/HWP)" },

        // Open Elective-4 (code in table shown as 25OECS3X)
        { prefix: "25OECS3", subjectKey: "Open Elective" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "OPEN ELECTIVE", subjectKey: "Open Elective" },
        { includesUpper: "HEALTH, WELLNESS AND PSYCHOLOGY", subjectKey: "MDM (ESI/HWP)" },
        { includesUpper: "EMOTIONAL AND SPIRITUAL INTELLIGENCE", subjectKey: "MDM (ESI/HWP)" },
      ],
    });
  }

  // ---------- Mech SEM 5 (from your screenshot) ----------
  function build_sem5_mech() {
    return buildCurriculum({
      credits: {
        "Applied Thermodynamics": 3,
        "Theory of Machines": 3,
        "Metrology and Quality Engineering": 2,
        "CAD/CAM and FEA": 3,
        "FEA and CFD Lab": 1,
        "Program Elective Course": 3,
        "Program Elective Lab": 1,
        "MDM (ESI/HWP)": 2,
        "Open Elective": 2,
      },
      codeToSubjectKey: {
        "25PCC13ME11": "Applied Thermodynamics",
        "25PCC13ME12": "Theory of Machines",
        "25PCC13ME13": "Metrology and Quality Engineering",
        "25PCC13ME14": "CAD/CAM and FEA",
        "25PCC13ME15": "FEA and CFD Lab",
      },
      codePrefixToSubjectKey: [

        // Multidisciplinary / MDM
        { prefix: "25MDM4", subjectKey: "MDM (ESI/HWP)" },

        // Program elective code shown as 25PEC13MEXX (dashboard typically differs by name)
        { prefix: "25PEC13ME11", subjectKey: "Program Elective Course" },
        { prefix: "25PEC13ME12", subjectKey: "Program Elective Course" },
        { prefix: "25PEC13ME13", subjectKey: "Program Elective Course" },
        { prefix: "25PEC13ME14", subjectKey: "Program Elective Course" },
        { prefix: "25PEC13ME21", subjectKey: "Program Elective Course" },
        { prefix: "25PEC13ME22", subjectKey: "Program Elective Course" },
        { prefix: "25PEC13ME23", subjectKey: "Program Elective Course" },

        //Program Elective Lab
        { prefix: "25PEC13ME15", subjectKey: "Program Elective Lab" },
        { prefix: "25PEC13ME24", subjectKey: "Program Elective Lab" },

        // MDM code shown as 25MDM0X
        { prefix: "25MDM0", subjectKey: "MDM (ESI/HWP)" },

        // Open elective code shown as 25OE03X
        { prefix: "25OE03", subjectKey: "Open Elective" },
      ],
      nameIncludesToSubjectKey: [
        // Split PEC course vs PEC lab (same code prefix)
        { includesUpper: "PROGRAM ELECTIVE LAB", subjectKey: "Program Elective Lab" },
        { includesUpper: "PROGRAM ELECTIVE COURSE", subjectKey: "Program Elective Course" },

        // MDM keywords
        { includesUpper: "HEALTH, WELLNESS AND PSYCHOLOGY", subjectKey: "MDM (ESI/HWP)" },
        { includesUpper: "EMOTIONAL AND SPIRITUAL INTELLIGENCE", subjectKey: "MDM (ESI/HWP)" },

        // Open elective keyword
        { includesUpper: "OPEN ELECTIVE", subjectKey: "Open Elective" },
      ],
    });
  }

  // ---------- ECS SEM 1 (as per provided photo) ----------
  function build_sem1_ecs() {
    return buildCurriculum({
      credits: {
        "Matrices and Differential Calculus": 3,
        "Fundamentals of Electromagnetics and Semiconductor Devices": 3,
        "Engineering Graphics": 3,
        "Programming Fundamentals": 4,
        "Innovation and Design Thinking": 1,
        "Essential Computing Skills for Engineers": 2,
        "Measuring Instruments and Testing Tools": 2,
        "Art of Communication": 2,
      },
      codeToSubjectKey: {
        "25BSC11EC01": "Matrices and Differential Calculus",
        "25BSC11EC02": "Fundamentals of Electromagnetics and Semiconductor Devices",
        "25ESC11EC01": "Engineering Graphics",
        "25ESC11EC02": "Programming Fundamentals",
        "25PCC11EC01": "Innovation and Design Thinking",
        "25PCC11EC02": "Essential Computing Skills for Engineers",
        "25VSE11EC01": "Measuring Instruments and Testing Tools",
        "25AEC11EC01": "Art of Communication",
      },
      codePrefixToSubjectKey: [],
      nameIncludesToSubjectKey: [
        { includesUpper: "MATRICES", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "DIFFERENTIAL CALCULUS", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "ELECTROMAGNETICS", subjectKey: "Fundamentals of Electromagnetics and Semiconductor Devices" },
        { includesUpper: "SEMICONDUCTOR DEVICES", subjectKey: "Fundamentals of Electromagnetics and Semiconductor Devices" },
        { includesUpper: "ENGINEERING GRAPHICS", subjectKey: "Engineering Graphics" },
        { includesUpper: "PROGRAMMING FUNDAMENTALS", subjectKey: "Programming Fundamentals" },
        { includesUpper: "INNOVATION AND DESIGN THINKING", subjectKey: "Innovation and Design Thinking" },
        { includesUpper: "ESSENTIAL COMPUTING SKILLS", subjectKey: "Essential Computing Skills for Engineers" },
        { includesUpper: "MEASURING INSTRUMENTS", subjectKey: "Measuring Instruments and Testing Tools" },
        { includesUpper: "TESTING TOOLS", subjectKey: "Measuring Instruments and Testing Tools" },
        { includesUpper: "ART OF COMMUNICATION", subjectKey: "Art of Communication" },
      ],
    });
  }

  // ---------- CSE(AI&DS) SEM 1 (as per provided photo) ----------
  function build_sem1_cse_aids() {
    return buildCurriculum({
      credits: {
        "Matrices and Differential Calculus": 3,
        "Engineering Physics": 3,
        "Engineering Graphics": 3,
        "Programming Fundamentals": 4,
        "Innovation and Design Thinking": 1,
        "Essential Computing Skills for Engineers": 2,
        "Measuring Instruments and Testing Tools": 2,
        "Art of Communication": 2,
      },
      codeToSubjectKey: {
        "25BSC11CS01": "Matrices and Differential Calculus",
        "25BSC11CS02": "Engineering Physics",
        "25ESC11CS01": "Engineering Graphics",
        "25ESC11CS02": "Programming Fundamentals",
        "25PCC11CS01": "Innovation and Design Thinking",
        "25PCC11CS02": "Essential Computing Skills for Engineers",
        "25VSE11CS01": "Measuring Instruments and Testing Tools",
        "25AEC11CS01": "Art of Communication",
      },
      codePrefixToSubjectKey: [],
      nameIncludesToSubjectKey: [
        { includesUpper: "MATRICES", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "DIFFERENTIAL CALCULUS", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "ENGINEERING PHYSICS", subjectKey: "Engineering Physics" },
        { includesUpper: "ENGINEERING GRAPHICS", subjectKey: "Engineering Graphics" },
        { includesUpper: "PROGRAMMING FUNDAMENTALS", subjectKey: "Programming Fundamentals" },
        { includesUpper: "INNOVATION AND DESIGN THINKING", subjectKey: "Innovation and Design Thinking" },
        { includesUpper: "ESSENTIAL COMPUTING SKILLS", subjectKey: "Essential Computing Skills for Engineers" },
        { includesUpper: "MEASURING INSTRUMENTS", subjectKey: "Measuring Instruments and Testing Tools" },
        { includesUpper: "TESTING TOOLS", subjectKey: "Measuring Instruments and Testing Tools" },
        { includesUpper: "ART OF COMMUNICATION", subjectKey: "Art of Communication" },
      ],
    });
  }

  // ---------- Comps (Computer Engineering) SEM 1 (as per provided photo) ----------
  function build_sem1_comps() {
    return buildCurriculum({
      credits: {
        "Matrices and Differential Calculus": 3,
        "Engineering Chemistry": 3,
        "Programming Fundamentals": 4,
        "Digital Electronics": 3,
        "Innovation and Design Thinking": 1,
        "Essential Psychomotor Skills for Engineers": 2,
        "Essential Computing Skills for Engineers": 2,
        "Indian Knowledge System": 2,
      },
      codeToSubjectKey: {
        "25BSC11CE01": "Matrices and Differential Calculus",
        "25BSC11CE04": "Engineering Chemistry",
        "25ESC11CE03": "Programming Fundamentals",
        "25PCC11CE03": "Digital Electronics",
        "25PCC11CE01": "Innovation and Design Thinking",
        "25PCC11CE04": "Essential Psychomotor Skills for Engineers",
        "25PCC11CE02": "Essential Computing Skills for Engineers",
        "25IKS11CE01": "Indian Knowledge System",
      },
      codePrefixToSubjectKey: [],
      nameIncludesToSubjectKey: [
        { includesUpper: "MATRICES", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "DIFFERENTIAL CALCULUS", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "ENGINEERING CHEMISTRY", subjectKey: "Engineering Chemistry" },
        { includesUpper: "PROGRAMMING FUNDAMENTALS", subjectKey: "Programming Fundamentals" },
        { includesUpper: "DIGITAL ELECTRONICS", subjectKey: "Digital Electronics" },
        { includesUpper: "INNOVATION AND DESIGN THINKING", subjectKey: "Innovation and Design Thinking" },
        { includesUpper: "PSYCHOMOTOR", subjectKey: "Essential Psychomotor Skills for Engineers" },
        { includesUpper: "ESSENTIAL PSYCHOMOTOR", subjectKey: "Essential Psychomotor Skills for Engineers" },
        { includesUpper: "ESSENTIAL COMPUTING SKILLS", subjectKey: "Essential Computing Skills for Engineers" },
        { includesUpper: "INDIAN KNOWLEDGE SYSTEM", subjectKey: "Indian Knowledge System" },
      ],
    });
  }

  // ---------- Mech SEM 1 (as per provided photo) ----------
  function build_sem1_mech() {
    return buildCurriculum({
      credits: {
        "Matrices and Differential Calculus": 3,
        "Engineering Chemistry": 3,
        "Programming Fundamentals": 4,
        "Basic Manufacturing Process": 3,
        "Innovation and Design Thinking": 1,
        "Essential Psychomotor Skills for Engineers": 2,
        "Essential Computing Skills for Engineers": 2,
        "Indian Knowledge System": 2,
      },
      codeToSubjectKey: {
        "25BSC11ME01": "Matrices and Differential Calculus",
        "25BSC11ME04": "Engineering Chemistry",
        "25ESC11ME03": "Programming Fundamentals",
        "25PCC11ME03": "Basic Manufacturing Process",
        "25PCC11ME01": "Innovation and Design Thinking",
        "25PCC11ME04": "Essential Psychomotor Skills for Engineers",
        "25PCC11ME02": "Essential Computing Skills for Engineers",
        "25IKS11ME01": "Indian Knowledge System",
      },
      codePrefixToSubjectKey: [],
      nameIncludesToSubjectKey: [
        { includesUpper: "MATRICES", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "DIFFERENTIAL CALCULUS", subjectKey: "Matrices and Differential Calculus" },
        { includesUpper: "ENGINEERING CHEMISTRY", subjectKey: "Engineering Chemistry" },
        { includesUpper: "PROGRAMMING FUNDAMENTALS", subjectKey: "Programming Fundamentals" },
        { includesUpper: "BASIC MANUFACTURING", subjectKey: "Basic Manufacturing Process" },
        { includesUpper: "MANUFACTURING PROCESS", subjectKey: "Basic Manufacturing Process" },
        { includesUpper: "INNOVATION AND DESIGN THINKING", subjectKey: "Innovation and Design Thinking" },
        { includesUpper: "PSYCHOMOTOR", subjectKey: "Essential Psychomotor Skills for Engineers" },
        { includesUpper: "ESSENTIAL PSYCHOMOTOR", subjectKey: "Essential Psychomotor Skills for Engineers" },
        { includesUpper: "ESSENTIAL COMPUTING SKILLS", subjectKey: "Essential Computing Skills for Engineers" },
        { includesUpper: "INDIAN KNOWLEDGE SYSTEM", subjectKey: "Indian Knowledge System" },
      ],
    });
  }

  // ---------- Comps (CS) SEM 3 (as per provided photo) ----------
  function build_sem3_comps() {
    return buildCurriculum({
      credits: {
        "Discrete Mathematics and Graph Theory": 2,
        "Computer Organization and Architecture": 3,
        "Data Structures": 4,
        "Object Oriented Programming with JAVA": 1,
        "Open Elective": 2,
        "MDM Course-1": 2,
        "MDM Course-2": 2,
        "Modern Indian Languages": 2,
        "Human Values and Professional Ethics": 2,
        "Community Engagement Project": 2,
      },
      codeToSubjectKey: {
        "25BSC12CE05": "Discrete Mathematics and Graph Theory",
        "25PCC12CE05": "Computer Organization and Architecture",
        "25PCC12CE06": "Data Structures",
        "25PCC12CE07": "Object Oriented Programming with JAVA",
        // MDM Course-1 (7 options)
        "25MDMCM1": "MDM Course-1",
        "25MDMME1": "MDM Course-1",
        "25MDMCE1": "MDM Course-1",
        "25MDMEL1": "MDM Course-1",
        "25MDMBM1": "MDM Course-1",
        "25MDMHM1": "MDM Course-1",
        "25MDMDE1": "MDM Course-1",

        // MDM Course-2 (7 options)
        "25MDMCM2": "MDM Course-2",
        "25MDMME2": "MDM Course-2",
        "25MDMCE2": "MDM Course-2",
        "25MDMEL2": "MDM Course-2",
        "25MDMBM2": "MDM Course-2",
        "25MDMHM2": "MDM Course-2",
        "25MDMDE2": "MDM Course-2",

        // Backward-compat fallback used in some dashboards
        "25MDMXX1": "MDM Course-1",
        "25MDMXX2": "MDM Course-2",
        "25AEC12CE02X": "Modern Indian Languages",
        "25VEC12CE01": "Human Values and Professional Ethics",
        "25CEP12CE01": "Community Engagement Project",
      },
      codePrefixToSubjectKey: [
        // OE can vary by department/college; use prefix.
        { prefix: "25OE", subjectKey: "Open Elective" },

        { prefix: "25AEC12CE02", subjectKey: "Modern Indian Languages" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "DISCRETE MATHEMATICS", subjectKey: "Discrete Mathematics and Graph Theory" },
        { includesUpper: "GRAPH THEORY", subjectKey: "Discrete Mathematics and Graph Theory" },
        { includesUpper: "COMPUTER ORGANIZATION", subjectKey: "Computer Organization and Architecture" },
        { includesUpper: "ARCHITECTURE", subjectKey: "Computer Organization and Architecture" },
        { includesUpper: "DATA STRUCTURES", subjectKey: "Data Structures" },
        { includesUpper: "OBJECT ORIENTED PROGRAMMING", subjectKey: "Object Oriented Programming with JAVA" },
        { includesUpper: "JAVA", subjectKey: "Object Oriented Programming with JAVA" },
        { includesUpper: "OPEN ELECTIVE", subjectKey: "Open Elective" },
        { includesUpper: "MDM COURSE-1", subjectKey: "MDM Course-1" },
        { includesUpper: "MDM COURSE-2", subjectKey: "MDM Course-2" },
        { includesUpper: "MODERN INDIAN LANGUAGES", subjectKey: "Modern Indian Languages" },
        { includesUpper: "HUMAN VALUES", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "PROFESSIONAL ETHICS", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "COMMUNITY ENGAGEMENT", subjectKey: "Community Engagement Project" },
        { includesUpper: "COMMUNITY ENGAGEMENT PROJECT", subjectKey: "Community Engagement Project" },
      ],
    });
  }

  // ---------- CSE(AI&DS) SEM 3 (as per provided photo) ----------
  function build_sem3_cse_aids() {
    return buildCurriculum({
      credits: {
        "Discrete Maths and Statistics": 2,
        "Analysis of Algorithms": 3,
        "Data Structure": 4,
        "Object Oriented Programming with JAVA": 1,
        "Open Elective": 2,
        "MDM Course-1": 2,
        "MDM Course-2": 2,
        "Modern Indian Language": 2,
        "Human Values and Professional Ethics": 2,
        "Community Engagement Project": 2,
      },
      codeToSubjectKey: {
        "25BSC12CS05": "Discrete Maths and Statistics",
        "25PCC12CS05": "Analysis of Algorithms",
        "25PCC12CS06": "Data Structure",
        "25PCC12CS07": "Object Oriented Programming with JAVA",
        "25OE01": "Open Elective",

        // MDM Course-1 (7 options)
        "25MDMCM1": "MDM Course-1",
        "25MDMME1": "MDM Course-1",
        "25MDMCE1": "MDM Course-1",
        "25MDMEL1": "MDM Course-1",
        "25MDMBM1": "MDM Course-1",
        "25MDMHM1": "MDM Course-1",
        "25MDMDE1": "MDM Course-1",

        // MDM Course-2 (7 options)
        "25MDMCM2": "MDM Course-2",
        "25MDMME2": "MDM Course-2",
        "25MDMCE2": "MDM Course-2",
        "25MDMEL2": "MDM Course-2",
        "25MDMBM2": "MDM Course-2",
        "25MDMHM2": "MDM Course-2",
        "25MDMDE2": "MDM Course-2",

        // Backward-compat fallback used in some dashboards
        "25MDMXX1": "MDM Course-1",
        "25MDMXX2": "MDM Course-2",

        "25AEC12CS02X": "Modern Indian Language",
        "25VEC12CS01": "Human Values and Professional Ethics",
        "25CEP12CS01": "Community Engagement Project",
      },
      codePrefixToSubjectKey: [
        // OE can vary by department/college; use prefix.
        { prefix: "25OE", subjectKey: "Open Elective" },

        { prefix: "25AEC12CS02", subjectKey: "Modern Indian Language" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "DISCRETE", subjectKey: "Discrete Maths and Statistics" },
        { includesUpper: "STATISTICS", subjectKey: "Discrete Maths and Statistics" },
        { includesUpper: "ANALYSIS OF ALGORITHMS", subjectKey: "Analysis of Algorithms" },
        { includesUpper: "DATA STRUCTURE", subjectKey: "Data Structure" },
        { includesUpper: "DATA STRUCTURES", subjectKey: "Data Structure" },
        { includesUpper: "OBJECT ORIENTED PROGRAMMING", subjectKey: "Object Oriented Programming with JAVA" },
        { includesUpper: "JAVA", subjectKey: "Object Oriented Programming with JAVA" },
        { includesUpper: "OPEN ELECTIVE", subjectKey: "Open Elective" },
        { includesUpper: "MDM COURSE-1", subjectKey: "MDM Course-1" },
        { includesUpper: "MDM COURSE-2", subjectKey: "MDM Course-2" },
        { includesUpper: "MODERN INDIAN", subjectKey: "Modern Indian Language" },
        { includesUpper: "HUMAN VALUES", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "PROFESSIONAL ETHICS", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "COMMUNITY ENGAGEMENT", subjectKey: "Community Engagement Project" },
        { includesUpper: "COMMUNITY ENGAGEMENT PROJECT", subjectKey: "Community Engagement Project" },
      ],
    });
  }

  // ---------- Mech SEM 3 (as per provided photo) ----------
  function build_sem3_mech() {
    return buildCurriculum({
      credits: {
        "Statistical Techniques and Partial Differential Equations": 3,
        "Advanced Manufacturing Processes": 2,
        "Engineering Mechanics": 4,
        "Machine Shop Practice": 1,
        "Open Elective": 2,
        "MDM Course-1": 2,
        "MDM Course-2": 2,
        "Modern Indian Language": 2,
        "Human Values and Professional Ethics": 2,
        "Community Engagement Project": 2,
      },
      codeToSubjectKey: {
        "25BSC12ME05": "Statistical Techniques and Partial Differential Equations",
        "25PCC12ME05": "Advanced Manufacturing Processes",
        "25PCC12ME06": "Engineering Mechanics",
        "25PCC12ME07": "Machine Shop Practice",
        "25OE1X": "Open Elective",
        "25OE01": "Open Elective",

        // MDM Course-1 (7 options)
        "25MDMCM1": "MDM Course-1",
        "25MDMME1": "MDM Course-1",
        "25MDMCE1": "MDM Course-1",
        "25MDMEL1": "MDM Course-1",
        "25MDMBM1": "MDM Course-1",
        "25MDMHM1": "MDM Course-1",
        "25MDMDE1": "MDM Course-1",

        // MDM Course-2 (7 options)
        "25MDMCM2": "MDM Course-2",
        "25MDMME2": "MDM Course-2",
        "25MDMCE2": "MDM Course-2",
        "25MDMEL2": "MDM Course-2",
        "25MDMBM2": "MDM Course-2",
        "25MDMHM2": "MDM Course-2",
        "25MDMDE2": "MDM Course-2",

        // Backward-compat fallback used in some dashboards
        "25MDMXX1": "MDM Course-1",
        "25MDMXX2": "MDM Course-2",

        "25AEC12ME02X": "Modern Indian Language",
        "25VEC12ME01": "Human Values and Professional Ethics",
        "25CEP12ME01": "Community Engagement Project",
      },
      codePrefixToSubjectKey: [
        { prefix: "25OE", subjectKey: "Open Elective" },
        { prefix: "25AEC12ME02", subjectKey: "Modern Indian Language" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "STATISTICAL TECHNIQUES", subjectKey: "Statistical Techniques and Partial Differential Equations" },
        { includesUpper: "PARTIAL DIFFERENTIAL", subjectKey: "Statistical Techniques and Partial Differential Equations" },
        { includesUpper: "ADVANCED MANUFACTURING", subjectKey: "Advanced Manufacturing Processes" },
        { includesUpper: "ENGINEERING MECHANICS", subjectKey: "Engineering Mechanics" },
        { includesUpper: "MACHINE SHOP PRACTICE", subjectKey: "Machine Shop Practice" },
        { includesUpper: "OPEN ELECTIVE", subjectKey: "Open Elective" },
        { includesUpper: "MDM COURSE-1", subjectKey: "MDM Course-1" },
        { includesUpper: "MDM COURSE-2", subjectKey: "MDM Course-2" },
        { includesUpper: "MODERN INDIAN", subjectKey: "Modern Indian Language" },
        { includesUpper: "HUMAN VALUES", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "PROFESSIONAL ETHICS", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "COMMUNITY ENGAGEMENT", subjectKey: "Community Engagement Project" },
        { includesUpper: "COMMUNITY ENGAGEMENT PROJECT", subjectKey: "Community Engagement Project" },
      ],
    });
  }

  // ---------- ECS SEM 3 (as per provided photo) ----------
  function build_sem3_ecs() {
    return buildCurriculum({
      credits: {
        "Electronic Devices": 3,
        "Computer Organization and Architecture": 3,
        "Database Management System": 3,
        "Object Oriented Programming with JAVA": 1,
        "Open Elective": 2,
        "MDM Course-1": 2,
        "MDM Course-2": 2,
        "Modern Indian Language": 2,
        "Human Values and Professional Ethics": 2,
        "Community Engagement Project": 2,
      },
      codeToSubjectKey: {
        "25PCC12EC05": "Electronic Devices",
        "25PCC12EC06": "Computer Organization and Architecture",
        "25PCC12EC07": "Database Management System",
        "25PCC12EC08": "Object Oriented Programming with JAVA",

        "25OE1X": "Open Elective",
        "25OE01": "Open Elective",

        // MDM Course-1 (7 options)
        "25MDMCM1": "MDM Course-1",
        "25MDMME1": "MDM Course-1",
        "25MDMCE1": "MDM Course-1",
        "25MDMEL1": "MDM Course-1",
        "25MDMBM1": "MDM Course-1",
        "25MDMHM1": "MDM Course-1",
        "25MDMDE1": "MDM Course-1",

        // MDM Course-2 (7 options)
        "25MDMCM2": "MDM Course-2",
        "25MDMME2": "MDM Course-2",
        "25MDMCE2": "MDM Course-2",
        "25MDMEL2": "MDM Course-2",
        "25MDMBM2": "MDM Course-2",
        "25MDMHM2": "MDM Course-2",
        "25MDMDE2": "MDM Course-2",

        // Backward-compat fallback used in some dashboards
        "25MDMXX1": "MDM Course-1",
        "25MDMXX2": "MDM Course-2",

        // ECS table uses EEM prefix for Modern Indian Language
        "25EEM12EC1X": "Modern Indian Language",
        "25VEC12EC01": "Human Values and Professional Ethics",
        "25CEP12EC01": "Community Engagement Project",
      },
      codePrefixToSubjectKey: [
        { prefix: "25OE", subjectKey: "Open Elective" },
        { prefix: "25EEM12EC1", subjectKey: "Modern Indian Language" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "ELECTRONIC DEVICES", subjectKey: "Electronic Devices" },
        { includesUpper: "COMPUTER ORGANIZATION", subjectKey: "Computer Organization and Architecture" },
        { includesUpper: "ARCHITECTURE", subjectKey: "Computer Organization and Architecture" },
        { includesUpper: "DATABASE", subjectKey: "Database Management System" },
        { includesUpper: "DBMS", subjectKey: "Database Management System" },
        { includesUpper: "OBJECT ORIENTED PROGRAMMING", subjectKey: "Object Oriented Programming with JAVA" },
        { includesUpper: "JAVA", subjectKey: "Object Oriented Programming with JAVA" },
        { includesUpper: "OPEN ELECTIVE", subjectKey: "Open Elective" },
        { includesUpper: "MDM COURSE-1", subjectKey: "MDM Course-1" },
        { includesUpper: "MDM COURSE-2", subjectKey: "MDM Course-2" },
        { includesUpper: "MODERN INDIAN", subjectKey: "Modern Indian Language" },
        { includesUpper: "HUMAN VALUES", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "PROFESSIONAL ETHICS", subjectKey: "Human Values and Professional Ethics" },
        { includesUpper: "COMMUNITY ENGAGEMENT", subjectKey: "Community Engagement Project" },
        { includesUpper: "COMMUNITY ENGAGEMENT PROJECT", subjectKey: "Community Engagement Project" },
      ],
    });
  }

  // ---------- Comps (CS) SEM 7 (as per provided photo) ----------
  function build_sem7_comps() {
    return buildCurriculum({
      credits: {
        "Machine Learning": 3,
        "Big Data Analysis": 3,
        "Department Level Optional Course-3": 3,
        "Department Level Optional Course-4": 3,
        "Institute Level Optional Course-1": 3,
        "Machine Learning Lab": 1,
        "Big Data Analytics Lab": 1,
        "Department Level Optional Course-3 Lab": 1,
        "Department Level Optional Course-4 Lab": 1,
        "Major Project 1": 3,
      },
      codeToSubjectKey: {
        CSC701: "Machine Learning",
        CSC702: "Big Data Analysis",
        CSDC701X: "Department Level Optional Course-3",
        CSDC702X: "Department Level Optional Course-4",
        "ILO 701X": "Institute Level Optional Course-1",
        CSL701: "Machine Learning Lab",
        CSL702: "Big Data Analytics Lab",
        CSDL701X: "Department Level Optional Course-3 Lab",
        CSDL702X: "Department Level Optional Course-4 Lab",
        CSP701: "Major Project 1",
      },
      codePrefixToSubjectKey: [
        { prefix: "CSC701", subjectKey: "Machine Learning" },
        { prefix: "CSC702", subjectKey: "Big Data Analysis" },
        { prefix: "CSDC701", subjectKey: "Department Level Optional Course-3" },
        { prefix: "CSDC702", subjectKey: "Department Level Optional Course-4" },
        { prefix: "ILO701", subjectKey: "Institute Level Optional Course-1" },
        { prefix: "CSL701", subjectKey: "Machine Learning Lab" },
        { prefix: "CSL702", subjectKey: "Big Data Analytics Lab" },
        { prefix: "CSDL701", subjectKey: "Department Level Optional Course-3 Lab" },
        { prefix: "CSDL702", subjectKey: "Department Level Optional Course-4 Lab" },
        { prefix: "CSP701", subjectKey: "Major Project 1" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "MACHINE LEARNING LAB", subjectKey: "Machine Learning Lab" },
        { includesUpper: "BIG DATA ANALYTICS LAB", subjectKey: "Big Data Analytics Lab" },
        { includesUpper: "COURSE-3 LAB", subjectKey: "Department Level Optional Course-3 Lab" },
        { includesUpper: "COURSE-4 LAB", subjectKey: "Department Level Optional Course-4 Lab" },
        { includesUpper: "MACHINE LEARNING", subjectKey: "Machine Learning" },
        { includesUpper: "BIG DATA ANALYSIS", subjectKey: "Big Data Analysis" },
        { includesUpper: "DEPARTMENT LEVEL OPTIONAL COURSE-3", subjectKey: "Department Level Optional Course-3" },
        { includesUpper: "DEPARTMENT LEVEL OPTIONAL COURSE-4", subjectKey: "Department Level Optional Course-4" },
        { includesUpper: "INSTITUTE LEVEL OPTIONAL COURSE-1", subjectKey: "Institute Level Optional Course-1" },
        { includesUpper: "MAJOR PROJECT", subjectKey: "Major Project 1" },
      ],
    });
  }

  // ---------- CSE(AI&DS) SEM 7 (as per provided photo) ----------
  // NOTE: For AI&DS on Contineo, you requested all course codes to be prefixed with "A".
  // Example: CSC701 -> ACSC701
  function build_sem7_cse_aids() {
    return buildCurriculum({
      credits: {
        "Deep Learning": 3,
        "Big Data Analytics": 3,
        "Department Level Optional Course-3": 3,
        "Department Level Optional Course-4": 3,
        "Institute Level Optional Course-1": 3,
        "Deep Learning Lab": 1,
        "Big Data Analytics Lab": 1,
        "Department Level Optional Course-3 Lab": 1,
        "Department Level Optional Course-4 Lab": 1,
        "Major Project1": 3,
      },
      codeToSubjectKey: {
        "ACSC701": "Deep Learning",
        "ACSC702": "Big Data Analytics",
        "ACSDO701X": "Department Level Optional Course-3",
        "ACSDO702X": "Department Level Optional Course-4",
        // "AILO701X": "Institute Level Optional Course-1",
        "ILO701X": "Institute Level Optional Course-1",
        "ACSL701": "Deep Learning Lab",
        "ACSL702": "Big Data Analytics Lab",
        "ACSDOL701X": "Department Level Optional Course-3 Lab",
        "ACSDOL702X": "Department Level Optional Course-4 Lab",
        "ACSP701": "Major Project1",
      },
      codePrefixToSubjectKey: [
        { prefix: "ACSC701", subjectKey: "Deep Learning" },
        { prefix: "ACSC702", subjectKey: "Big Data Analytics" },
        { prefix: "ACSDO701", subjectKey: "Department Level Optional Course-3" },
        { prefix: "ACSDO702", subjectKey: "Department Level Optional Course-4" },
        // { prefix: "AILO701", subjectKey: "Institute Level Optional Course-1" },
        { prefix: "ILO701", subjectKey: "Institute Level Optional Course-1" },
        { prefix: "ACSL701", subjectKey: "Deep Learning Lab" },
        { prefix: "ACSL702", subjectKey: "Big Data Analytics Lab" },
        { prefix: "ACSDOL701", subjectKey: "Department Level Optional Course-3 Lab" },
        { prefix: "ACSDOL702", subjectKey: "Department Level Optional Course-4 Lab" },
        { prefix: "ACSP701", subjectKey: "Major Project1" },
      ],
      nameIncludesToSubjectKey: [
        { includesUpper: "DEEP LEARNING LAB", subjectKey: "Deep Learning Lab" },
        { includesUpper: "BIG DATA ANALYTICS LAB", subjectKey: "Big Data Analytics Lab" },
        { includesUpper: "COURSE-3 LAB", subjectKey: "Department Level Optional Course-3 Lab" },
        { includesUpper: "COURSE-4 LAB", subjectKey: "Department Level Optional Course-4 Lab" },
        { includesUpper: "DEEP LEARNING", subjectKey: "Deep Learning" },
        { includesUpper: "BIG DATA ANALYTICS", subjectKey: "Big Data Analytics" },
        { includesUpper: "DEPARTMENT LEVEL OPTIONAL COURSE-3", subjectKey: "Department Level Optional Course-3" },
        { includesUpper: "DEPARTMENT LEVEL OPTIONAL COURSE-4", subjectKey: "Department Level Optional Course-4" },
        { includesUpper: "INSTITUTE LEVEL OPTIONAL COURSE-1", subjectKey: "Institute Level Optional Course-1" },
        { includesUpper: "MAJOR PROJECT", subjectKey: "Major Project1" },
      ],
    });
  }

  // ---------- ECS SEM 7 (as per provided photo) ----------
  function build_sem7_ecs() {
    return buildCurriculum({
      credits: {
        "VLSI Design": 3,
        "Internet of Things": 3,
        "Department Level Optional Course - III": 3,
        "Department Level Optional Course - IV": 3,
        "Institute Level Optional Course - I": 3,
        "VLSI Design Lab": 1,
        "Internet of Things Lab": 1,
        "Department Level Optional Course - III Lab": 1,
        "Major Project - I": 3,
      },
      codeToSubjectKey: {
        ECC701: "VLSI Design",
        ECC702: "Internet of Things",
        "ECC DO701": "Department Level Optional Course - III",
        ECCDO701: "Department Level Optional Course - III",
        "ECC DO702": "Department Level Optional Course - IV",
        ECCDO702: "Department Level Optional Course - IV",
        "ILO701": "Institute Level Optional Course - I",
        ILO701: "Institute Level Optional Course - I",

        ECL701: "VLSI Design Lab",
        ECL702: "Internet of Things Lab",
        ECL703: "Department Level Optional Course - III Lab",

        ECP701: "Major Project - I",
      },
      codePrefixToSubjectKey: [
        { prefix: "ECC701", subjectKey: "VLSI Design" },
        { prefix: "ECC702", subjectKey: "Internet of Things" },
        { prefix: "ECCDO701", subjectKey: "Department Level Optional Course - III" },
        { prefix: "ECC DO701", subjectKey: "Department Level Optional Course - III" },
        { prefix: "ECCDO702", subjectKey: "Department Level Optional Course - IV" },
        { prefix: "ECC DO702", subjectKey: "Department Level Optional Course - IV" },
        { prefix: "ILO701", subjectKey: "Institute Level Optional Course - I" },
        { prefix: "ILO701", subjectKey: "Institute Level Optional Course - I" },
        { prefix: "ECL701", subjectKey: "VLSI Design Lab" },
        { prefix: "ECL702", subjectKey: "Internet of Things Lab" },
        { prefix: "ECL703", subjectKey: "Department Level Optional Course - III Lab" },
        { prefix: "ECP701", subjectKey: "Major Project - I" },
      ],
      nameIncludesToSubjectKey: [
        // Put LAB matches first to avoid matching the theory keyword.
        { includesUpper: "VLSI DESIGN LAB", subjectKey: "VLSI Design Lab" },
        { includesUpper: "INTERNET OF THINGS LAB", subjectKey: "Internet of Things Lab" },
        { includesUpper: "OPTIONAL COURSE - III LAB", subjectKey: "Department Level Optional Course - III Lab" },
        { includesUpper: "OPTIONAL COURSE-III LAB", subjectKey: "Department Level Optional Course - III Lab" },
        { includesUpper: "VLSI DESIGN", subjectKey: "VLSI Design" },
        { includesUpper: "INTERNET OF THINGS", subjectKey: "Internet of Things" },
        { includesUpper: "OPTIONAL COURSE - III", subjectKey: "Department Level Optional Course - III" },
        { includesUpper: "OPTIONAL COURSE - IV", subjectKey: "Department Level Optional Course - IV" },
        { includesUpper: "INSTITUTE LEVEL OPTIONAL COURSE - I", subjectKey: "Institute Level Optional Course - I" },
        { includesUpper: "MAJOR PROJECT", subjectKey: "Major Project - I" },
      ],
    });
  }

  // ---------- Mech SEM 7 (as per provided photo) ----------
  function build_sem7_mech() {
    return buildCurriculum({
      credits: {
        "Design of Mechanical System": 4,
        "Logistics and Supply Chain Management": 3,
        "Department Level Optional Course - 3": 3,
        "Department Level Optional Course - 4": 3,
        "Institute Level Optional Course - 1": 3,
        "Design of Mechanical System Practical": 1,
        "Maintenance Engineering Practical": 1,
        "Industrial Skills Practical": 1,
        "Major Project I": 3,
      },
      codeToSubjectKey: {
        MEC701: "Design of Mechanical System",
        MEC702: "Logistics and Supply Chain Management",
        MEDLO703X: "Department Level Optional Course - 3",
        MEDLO704X: "Department Level Optional Course - 4",
        ILO701X: "Institute Level Optional Course - 1",
        "ILO 701X": "Institute Level Optional Course - 1",
        MEL701: "Design of Mechanical System Practical",
        MEL702: "Maintenance Engineering Practical",
        MEL703: "Industrial Skills Practical",
        MEP701: "Major Project I",
      },
      codePrefixToSubjectKey: [
        { prefix: "MEC701", subjectKey: "Design of Mechanical System" },
        { prefix: "MEC702", subjectKey: "Logistics and Supply Chain Management" },
        { prefix: "MEDLO703", subjectKey: "Department Level Optional Course - 3" },
        { prefix: "MEDLO704", subjectKey: "Department Level Optional Course - 4" },
        { prefix: "ILO701", subjectKey: "Institute Level Optional Course - 1" },
        { prefix: "MEL701", subjectKey: "Design of Mechanical System Practical" },
        { prefix: "MEL702", subjectKey: "Maintenance Engineering Practical" },
        { prefix: "MEL703", subjectKey: "Industrial Skills Practical" },
        { prefix: "MEP701", subjectKey: "Major Project I" },
      ],
      nameIncludesToSubjectKey: [
        // Put PRACTICAL matches first because some practicals share names with theory.
        { includesUpper: "INDUSTRIAL SKILLS", subjectKey: "Industrial Skills Practical" },
        { includesUpper: "MAINTENANCE ENGINEERING", subjectKey: "Maintenance Engineering Practical" },
        { includesUpper: "DESIGN OF MECHANICAL SYSTEM PRACTICAL", subjectKey: "Design of Mechanical System Practical" },
        { includesUpper: "DESIGN OF MECHANICAL SYSTEM", subjectKey: "Design of Mechanical System" },
        { includesUpper: "LOGISTICS AND SUPPLY CHAIN", subjectKey: "Logistics and Supply Chain Management" },
        { includesUpper: "DEPARTMENT LEVEL OPTIONAL COURSE - 3", subjectKey: "Department Level Optional Course - 3" },
        { includesUpper: "DEPARTMENT LEVEL OPTIONAL COURSE - 4", subjectKey: "Department Level Optional Course - 4" },
        { includesUpper: "INSTITUTE LEVEL OPTIONAL COURSE", subjectKey: "Institute Level Optional Course - 1" },
        { includesUpper: "MAJOR PROJECT", subjectKey: "Major Project I" },
      ],
    });
  }

  // ---------- Placeholders (you will fill later) ----------
  // Keep these as blank curricula until you provide subject codes/credits.
  function build_empty() {
    return blankCurriculum();
  }

  // ------------------------------------------------------------
  // Semester + Branch blocks (same idea as your Python all.py)
  // You will fill these with subject codes + credits.
  // Example:
  //   sem5_ecs.credits["Computer Networks"] = 3;
  //   sem5_ecs.codeToSubjectKey["25PCC13XX11"] = "Computer Networks";
  // ------------------------------------------------------------
  const sem1_comps = build_sem1_comps();
  const sem3_comps = build_sem3_comps();
  const sem5_comps = build_sem5_comps();
  const sem7_comps = build_sem7_comps();

  // Aliases for easier understanding (CS == Comps)
  const sem1_cs = sem1_comps;
  const sem3_cs = sem3_comps;
  const sem5_cs = sem5_comps;
  const sem7_cs = sem7_comps;

  const sem1_ecs = build_sem1_ecs();
  const sem3_ecs = build_sem3_ecs();
  const sem5_ecs = build_sem5_ecs();
  const sem7_ecs = build_sem7_ecs();

  const sem1_cse_aids = build_sem1_cse_aids();
  const sem3_cse_aids = build_sem3_cse_aids();
  const sem5_cse_aids = build_sem5_cse_aids();
  const sem7_cse_aids = build_sem7_cse_aids();

  const sem1_mech = build_sem1_mech();
  const sem3_mech = build_sem3_mech();
  const sem5_mech = build_sem5_mech();
  const sem7_mech = build_sem7_mech();

  // Build the structured curriculum object used by content.js
  const curriculum = {
    Comps: {
      SEM1: sem1_comps,
      SEM3: sem3_comps,
      SEM5: sem5_comps,
      SEM7: sem7_comps,
    },
    ECS: {
      SEM1: sem1_ecs,
      SEM3: sem3_ecs,
      SEM5: sem5_ecs,
      SEM7: sem7_ecs,
    },
    "CSE(AI&DS)": {
      SEM1: sem1_cse_aids,
      SEM3: sem3_cse_aids,
      SEM5: sem5_cse_aids,
      SEM7: sem7_cse_aids,
    },
    Mech: {
      SEM1: sem1_mech,
      SEM3: sem3_mech,
      SEM5: sem5_mech,
      SEM7: sem7_mech,
    },
  };

  // Default selection (popup + job creation uses this when nothing saved yet)
  const defaultProfile = { branch: "Comps", sem: "SEM5" };

  // Expose as globals (no module imports required)
  window.CGPA_BRANCHES = BRANCHES;
  window.CGPA_SEMESTERS = SEMESTERS;
  window.CGPA_DEFAULT_PROFILE = defaultProfile;
  window.CGPA_CURRICULUM = curriculum;

  // Flat aliases (exact keys you asked for: sem5_ecs, etc.)
  window.CGPA_CURRICULUM_FLAT = {
    sem1_comps,
    sem3_comps,
    sem5_comps,
    sem7_comps,
    // CS aliases (same objects as Comps)
    sem1_cs,
    sem3_cs,
    sem5_cs,
    sem7_cs,
    sem1_ecs,
    sem3_ecs,
    sem5_ecs,
    sem7_ecs,
    sem1_cse_aids,
    sem3_cse_aids,
    sem5_cse_aids,
    sem7_cse_aids,
    sem1_mech,
    sem3_mech,
    sem5_mech,
    sem7_mech,
  };
})();
