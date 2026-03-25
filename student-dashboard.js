const PASSPORT_KEY = "skillbridgeTalentPassport";
const ASSESSMENT_KEY = "skillbridgeAssessmentResult";
const APPLIED_JOBS_KEY = "appliedJobs";
const SAVED_JOBS_KEY = "savedJobs";
const NOTIFICATIONS_KEY = "skillbridgeStudentNotifications";

document.addEventListener("DOMContentLoaded", () => {
  setupTopbar();
  setupDropdowns();
  setupReveal();
  renderDashboard();
  setupNotificationCenter();
});

function setupTopbar() {
  const topbar = document.getElementById("studentTopbar");
  const toggle = document.querySelector("[data-menu-toggle]");

  toggle?.addEventListener("click", () => {
    topbar?.classList.toggle("is-open");
  });

  window.addEventListener("scroll", () => {
    topbar?.classList.toggle("is-scrolled", window.scrollY > 24);
  });
}

function setupDropdowns() {
  const triggers = document.querySelectorAll("[data-dropdown-trigger]");

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const target = document.getElementById(trigger.getAttribute("data-dropdown-trigger"));
      document.querySelectorAll(".dropdown-panel").forEach((panel) => {
        if (panel !== target) panel.classList.remove("is-open");
      });
      target?.classList.toggle("is-open");
    });
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-dropdown-trigger]") || event.target.closest(".dropdown-panel")) return;
    document.querySelectorAll(".dropdown-panel").forEach((panel) => panel.classList.remove("is-open"));
  });
}

function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (typeof IntersectionObserver === "undefined") {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  items.forEach((item) => observer.observe(item));
}

function renderDashboard() {
  const passport = readJson(PASSPORT_KEY, {});
  const assessment = readJson(ASSESSMENT_KEY, {});
  const appliedJobs = readJson(APPLIED_JOBS_KEY, []);
  const savedJobs = readJson(SAVED_JOBS_KEY, []);

  const profile = buildDashboardProfile(passport, assessment, appliedJobs, savedJobs);

  replaceText("topbarName", profile.firstName);
  replaceText("topbarAvatar", profile.avatar);
  replaceText("sidebarAvatar", profile.avatar);
  replaceText("sidebarName", profile.fullName);
  replaceText("sidebarTrack", profile.track);
  replaceText("sidebarNoteCopy", profile.sidebarNote);
  replaceText("welcomeTitle", `أهلاً يا ${profile.firstName}`);
  replaceText("welcomeCopy", profile.welcomeCopy);
  replaceText("snapshotTitle", profile.snapshotTitle);
  replaceText("snapshotMatch", `${profile.match}%`);
  replaceText("snapshotCopy", profile.snapshotCopy);
  replaceText("journeyProgressCopy", `${profile.journeyProgress}%`);
  replaceText("xpProgressCopy", `${profile.xp} / 1000`);
  replaceText("levelBadge", profile.levelBadge);
  replaceText("nextStepTitle", profile.nextStepTitle);
  replaceText("nextStepCopy", profile.nextStepCopy);
  replaceText("todayFocusTitle", profile.nextStepTitle);
  replaceText("todayFocusCopy", profile.todayFocusCopy);
  replaceText("journeyActiveCopy", profile.journeyActiveCopy);

  const journeyProgressBar = document.getElementById("journeyProgressBar");
  const xpProgressBar = document.getElementById("xpProgressBar");
  if (journeyProgressBar) journeyProgressBar.style.width = `${profile.journeyProgress}%`;
  if (xpProgressBar) xpProgressBar.style.width = `${Math.min(profile.xp, 1000) / 10}%`;

  renderSkillList("topSkillsList", profile.skills, "مستوى جيد");
  renderSkillList("skillGapsList", profile.gaps, "طوّرها الآن", true);
  renderTimeline(profile.timeline);
  renderBadges(profile.badges);
  renderProjects(profile.projects);
  renderJobStats(profile);

  const notifications = ensureNotifications(profile);
  renderNotifications(notifications);
  renderUpdates(profile, notifications);
}

function buildDashboardProfile(passport, assessment, appliedJobs, savedJobs) {
  const fullName = passport.name || "Gamal Ahmed";
  const firstName = fullName.split(" ")[0];
  const track = passport.track || assessment.careerPath || "Data Analysis";
  const strengths = Array.isArray(assessment.strengths) && assessment.strengths.length
    ? assessment.strengths
    : Array.isArray(passport.strengths) && passport.strengths.length
      ? passport.strengths
      : ["Analytical Thinking", "Problem Solving", "Execution"];
  const gaps = Array.isArray(assessment.weaknesses) && assessment.weaknesses.length
    ? assessment.weaknesses
    : Array.isArray(passport.weaknesses) && passport.weaknesses.length
      ? passport.weaknesses
      : ["SQL Advanced", "Presentation", "Portfolio Depth"];
  const skills = Array.isArray(passport.skills) && passport.skills.length
    ? passport.skills.slice(0, 6)
    : ["Python", "SQL", "Excel", "Dashboards", "Communication"];
  const projects = Array.isArray(passport.projects) && passport.projects.length
    ? passport.projects.slice(0, 3)
    : [
        { title: "Customer Insights Dashboard", summary: "مشروع يوضح القدرة على قراءة البيانات وتحويلها لقرارات." },
        { title: "SQL Reporting Pack", summary: "تقارير واستعلامات عملية مرتبطة بالتحليل." }
      ];
  const xp = Number(passport.xp || 620);
  const journeyProgress = Math.max(Number(passport.learningProgress || passport.jobReadiness || 0), 60);
  const match = Math.min(94, Math.max(Number(passport.jobReadiness || 82), 68));
  const avatar = passport.avatar || initials(fullName);

  return {
    fullName,
    firstName,
    avatar,
    track,
    xp,
    journeyProgress,
    match,
    skills,
    gaps: gaps.slice(0, 4),
    strengths,
    projects,
    badges: Array.isArray(passport.badges) && passport.badges.length ? passport.badges : ["Explorer", "Smart Explorer", "Job Hunter"],
    appliedJobs,
    savedJobs,
    levelBadge: passport.levelLabel || "Level 2 - Explorer",
    snapshotTitle: `أنت مناسب لـ ${track}`,
    snapshotCopy: assessment.copy || `المسار الأقرب لك دلوقتي هو ${track} لأن عندك نقاط قوة واضحة في ${strengths.slice(0, 2).join(" و")}.`,
    welcomeCopy: appliedJobs.length
      ? `أنت ماشي بشكل ممتاز. عندك ${appliedJobs.length} تقديمات جاهزة للمتابعة، والخطوة الجاية هي تحسين مهارة واحدة لرفع فرصك.`
      : `أنت دلوقتي في منتصف الرحلة. المطلوب منك واضح: كمّل مهارة أساسية، حدّث بروفايلك، ثم قدّم على الفرص المناسبة.`,
    sidebarNote: savedJobs.length
      ? `عندك ${savedJobs.length} وظائف محفوظة. خلّي الخطوة الجاية هي إنك تكمل المهارة المطلوبة ثم تقدّم.`
      : "خلصت التحليل. الخطوة الأهم دلوقتي هي تقوية مهارة واحدة ثم التقديم على فرصة مناسبة.",
    nextStepTitle: `تعلم ${gaps[0] || skills[0] || "Python"}`,
    nextStepCopy: `دي المهارة اللي هتزود فرص قبولك مباشرة في الوظائف الأقرب لك ضمن مسار ${track}.`,
    todayFocusCopy: "لو هتعمل حاجة واحدة اليوم، خلّيها الخطوة اللي ترفع الـ match وتقرّبك من أول فرصة.",
    journeyActiveCopy: appliedJobs.length
      ? "أنت بدأت التقديم بالفعل. ركّز الآن على رفع الجودة وليس كثرة الخطوات."
      : "دلوقتي ركز على تطوير أهم مهارة ترفع فرصك.",
    timeline: buildTimeline(passport, assessment, appliedJobs)
  };
}

function buildTimeline(passport, assessment, appliedJobs) {
  const timeline = [];

  if (assessment.careerPath || assessment.fullTitle) {
    timeline.push({
      title: "تم تحديد مسارك",
      copy: assessment.careerPath || assessment.fullTitle
    });
  }

  if (Array.isArray(passport.completedSteps) && passport.completedSteps.length) {
    timeline.push({
      title: "تم تحديث بروفايلك",
      copy: `أنهيت ${passport.completedSteps.length} خطوات داخل الرحلة`
    });
  }

  if (appliedJobs.length) {
    timeline.push({
      title: "بدأت التقديم على فرص",
      copy: `آخر تقديم كان على ${appliedJobs[appliedJobs.length - 1].title}`
    });
  }

  if (!timeline.length) {
    timeline.push(
      { title: "بدأت الرحلة", copy: "أنشأت بروفايلك وحددت مسارك الأساسي." },
      { title: "الخطوة التالية", copy: "كمّل Learning Path ثم راجع Smart Jobs." }
    );
  }

  return timeline.slice(0, 4);
}

function ensureNotifications(profile) {
  const existing = readJson(NOTIFICATIONS_KEY, []);
  const defaults = [
    {
      id: "step-focus",
      title: "الخطوة التالية واضحة",
      message: `${profile.nextStepTitle} هي أسرع خطوة ترفع فرصك حاليًا.`,
      read: false
    },
    {
      id: "jobs-snapshot",
      title: "فرص مناسبة لك",
      message: profile.appliedJobs.length
        ? `أنت تتابع ${profile.appliedJobs.length} تقديمات بالفعل.`
        : "في وظائف مناسبة لك جاهزة للمراجعة في Smart Jobs.",
      read: false
    },
    {
      id: "passport-reminder",
      title: "حدّث Passport",
      message: "أي مهارة أو مشروع جديد هيقوي صورتك قدام الشركات.",
      read: existing.some((item) => item.id === "passport-reminder")
    }
  ];

  const merged = defaults.map((item) => existing.find((current) => current.id === item.id) || item);
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(merged));
  return merged;
}

function renderNotifications(notifications) {
  const unread = notifications.filter((item) => !item.read).length;
  const trigger = document.getElementById("studentNotificationsTrigger");
  const count = document.getElementById("studentNotificationCount");
  const topbarList = document.getElementById("studentNotificationsList");
  const feed = document.getElementById("studentNotificationFeed");

  if (trigger) trigger.setAttribute("data-badge", String(unread));
  if (count) count.textContent = String(unread);

  if (topbarList) {
    topbarList.innerHTML = notifications.map((item) => `
      <article class="dropdown-note">
        <strong>${item.title}</strong>
        <span>${item.message}</span>
      </article>
    `).join("");
  }

  if (feed) {
    feed.innerHTML = notifications.map((item) => `
      <article class="notification-item">
        <strong>${item.title}</strong>
        <span>${item.message}</span>
      </article>
    `).join("");
  }
}

function renderUpdates(profile, notifications) {
  const updates = document.getElementById("studentUpdatesList");
  if (!updates) return;

  const items = [
    { title: "Next Action", copy: profile.nextStepTitle },
    { title: "Current Path", copy: profile.track },
    { title: "Notifications", copy: `${notifications.filter((item) => !item.read).length} unread` }
  ];

  updates.innerHTML = items.map((item) => `
    <article class="update-item">
      <strong>${item.title}</strong>
      <span>${item.copy}</span>
    </article>
  `).join("");
}

function renderSkillList(id, items, hint, isGap = false) {
  const el = document.getElementById(id);
  if (!el) return;

  el.innerHTML = items.map((item) => `
    <article class="${isGap ? "gap-chip" : "skill-chip"}">
      <strong>${item}</strong>
      <span>${hint}</span>
    </article>
  `).join("");
}

function renderTimeline(items) {
  const el = document.getElementById("studentGrowthChart");
  if (!el) return;

  el.innerHTML = items.map((item) => `
    <article class="timeline-item">
      <strong>${item.title}</strong>
      <span>${item.copy}</span>
    </article>
  `).join("");
}

function renderBadges(items) {
  const el = document.getElementById("studentBadgeSummary");
  if (!el) return;

  el.innerHTML = items.slice(0, 4).map((item) => `
    <article class="badge-card">
      <strong>${item}</strong>
      <span>Unlocked in your journey</span>
    </article>
  `).join("");
}

function renderProjects(projects) {
  const el = document.getElementById("projectsGrid");
  if (!el) return;

  el.innerHTML = projects.map((project) => `
    <article class="project-card">
      <strong>${project.title || "Project"}</strong>
      <span class="project-meta">${project.summary || "Project added to your profile."}</span>
    </article>
  `).join("");
}

function renderJobStats(profile) {
  const el = document.getElementById("jobsStats");
  if (!el) return;

  el.innerHTML = [
    { title: "Applied Jobs", value: profile.appliedJobs.length },
    { title: "Saved Jobs", value: profile.savedJobs.length },
    { title: "Current Match", value: `${profile.match}%` },
    { title: "Readiness", value: `${profile.journeyProgress}%` }
  ].map((item) => `
    <article class="jobs-stat-card">
      <strong>${item.value}</strong>
      <span>${item.title}</span>
    </article>
  `).join("");
}

function setupNotificationCenter() {
  const fab = document.getElementById("studentNotificationFab");
  const panel = document.getElementById("studentNotificationPanel");
  const markAll = document.getElementById("studentMarkAllRead");

  fab?.addEventListener("click", (event) => {
    event.stopPropagation();
    panel?.classList.toggle("hidden");
  });

  markAll?.addEventListener("click", () => {
    const updated = readJson(NOTIFICATIONS_KEY, []).map((item) => ({ ...item, read: true }));
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    renderNotifications(updated);
    showToast("تم تعليم كل الإشعارات كمقروءة.");
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest(".notification-center")) return;
    panel?.classList.add("hidden");
  });
}

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function initials(name) {
  return String(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function replaceText(id, value) {
  const el = document.getElementById(id);
  if (el && value !== undefined && value !== null) {
    el.textContent = value;
  }
}

function showToast(message) {
  const toast = document.getElementById("studentDashboardToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}
