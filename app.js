/* ---------- Seed data ---------- */
const SEED_JOBS = [
  { id: "j1", title: "Senior Frontend Engineer", company: "Kestrel Labs", location: "Remote", type: "Full-time", category: "Engineering", experience: "Senior", salary: 145000, posted: "2026-08-01", description: "Own our design system and lead migration to a component-driven architecture used by 40+ engineers." },
  { id: "j2", title: "Product Designer", company: "Almanac Studio", location: "New York, NY", type: "Full-time", category: "Design", experience: "Mid", salary: 108000, posted: "2026-07-30", description: "Shape end-to-end flows for a fintech onboarding product, from research through polished UI." },
  { id: "j3", title: "Backend Engineer (Go)", company: "Fathom Systems", location: "Remote", type: "Full-time", category: "Engineering", experience: "Mid", salary: 128000, posted: "2026-07-28", description: "Build low-latency services for a real-time analytics pipeline processing billions of events daily." },
  { id: "j4", title: "Growth Marketing Manager", company: "Bramble & Co", location: "Austin, TX", type: "Full-time", category: "Marketing", experience: "Mid", salary: 92000, posted: "2026-07-27", description: "Run acquisition experiments across paid and lifecycle channels for a growing DTC brand." },
  { id: "j5", title: "Product Manager, Platform", company: "Kestrel Labs", location: "San Francisco, CA", type: "Full-time", category: "Product", experience: "Senior", salary: 152000, posted: "2026-07-25", description: "Define roadmap for internal developer platform used across 6 product teams." },
  { id: "j6", title: "UX Research Intern", company: "Almanac Studio", location: "Remote", type: "Internship", category: "Design", experience: "Entry", salary: 42000, posted: "2026-07-24", description: "Support a small research team running usability studies for a consumer mobile app." },
  { id: "j7", title: "Account Executive", company: "Fathom Systems", location: "Chicago, IL", type: "Full-time", category: "Sales", experience: "Mid", salary: 88000, posted: "2026-07-22", description: "Own the full sales cycle for mid-market accounts in the logistics vertical." },
  { id: "j8", title: "DevOps Contractor", company: "Bramble & Co", location: "Remote", type: "Contract", category: "Engineering", experience: "Senior", salary: 118000, posted: "2026-07-20", description: "6-month engagement hardening CI/CD and observability for a small but fast-moving team." },
  { id: "j9", title: "Operations Coordinator", company: "Almanac Studio", location: "New York, NY", type: "Part-time", category: "Operations", experience: "Entry", salary: 54000, posted: "2026-07-18", description: "Keep the studio running smoothly: vendor relationships, scheduling, and light finance ops." },
  { id: "j10", title: "Lead Product Designer", company: "Fathom Systems", location: "Remote", type: "Full-time", category: "Design", experience: "Lead", salary: 165000, posted: "2026-07-15", description: "Set design direction across three squads and mentor a team of five designers." },
  { id: "j11", title: "Engineering Manager", company: "Kestrel Labs", location: "Seattle, WA", type: "Full-time", category: "Engineering", experience: "Lead", salary: 178000, posted: "2026-07-12", description: "Lead a team of 8 building the core billing and subscriptions platform." },
  { id: "j12", title: "Junior Sales Development Rep", company: "Bramble & Co", location: "Austin, TX", type: "Full-time", category: "Sales", experience: "Entry", salary: 58000, posted: "2026-07-10", description: "Generate and qualify pipeline for the enterprise sales team through outbound outreach." },
];

/* ---------- Storage helpers ---------- */
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
};

let allJobs = store.get("np_jobs", null);
if (!allJobs) { allJobs = SEED_JOBS.slice(); store.set("np_jobs", allJobs); }

let savedIds = new Set(store.get("np_saved", []));
let applications = store.get("np_applications", []); // [{jobId, name, email, resume, note, date}]
let recruiterPostIds = new Set(store.get("np_recruiter_posts", []));

const state = {
  search: "",
  sort: "newest",
  filters: { type: new Set(), category: new Set(), location: new Set(), experience: new Set() }
};

/* ---------- Utilities ---------- */
function formatSalary(n) {
  return "$" + n.toLocaleString("en-US");
}
function formatDate(d) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function uniqueValues(field) {
  return [...new Set(allJobs.map(j => j[field]))].sort();
}
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 2400);
}

/* ---------- Tabs / views ---------- */
document.getElementById("mainTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");
  const view = btn.dataset.view;
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  document.getElementById("view-" + view).classList.remove("hidden");
  if (view === "saved") renderSaved();
  if (view === "applications") renderApplications();
  if (view === "recruiter") renderRecruiterPostings();
});

/* ---------- Filter chips setup ---------- */
function buildChipGroup(containerId, field) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  uniqueValues(field).forEach(val => {
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.textContent = val;
    chip.addEventListener("click", () => {
      const set = state.filters[field === "type" ? "type" : field === "category" ? "category" : field === "location" ? "location" : "experience"];
      if (set.has(val)) { set.delete(val); chip.classList.remove("selected"); }
      else { set.add(val); chip.classList.add("selected"); }
      renderJobList();
    });
    container.appendChild(chip);
  });
}

function initFilters() {
  buildChipGroup("filterType", "type");
  buildChipGroup("filterCategory", "category");
  buildChipGroup("filterLocation", "location");
  buildChipGroup("filterExperience", "experience");
}

document.getElementById("clearFilters").addEventListener("click", () => {
  Object.values(state.filters).forEach(s => s.clear());
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("selected"));
  renderJobList();
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  state.search = e.target.value.trim().toLowerCase();
  renderJobList();
});
document.getElementById("sortSelect").addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderJobList();
});

/* ---------- Filtering / sorting ---------- */
function getFilteredJobs() {
  let jobs = allJobs.filter(j => {
    if (state.search) {
      const hay = (j.title + " " + j.company + " " + j.description).toLowerCase();
      if (!hay.includes(state.search)) return false;
    }
    for (const [field, set] of Object.entries(state.filters)) {
      if (set.size && !set.has(j[field])) return false;
    }
    return true;
  });
  if (state.sort === "salaryHigh") jobs.sort((a, b) => b.salary - a.salary);
  else if (state.sort === "salaryLow") jobs.sort((a, b) => a.salary - b.salary);
  else jobs.sort((a, b) => new Date(b.posted) - new Date(a.posted));
  return jobs;
}

/* ---------- Job card rendering ---------- */
function jobCardHTML(job) {
  const isSaved = savedIds.has(job.id);
  const hasApplied = applications.some(a => a.jobId === job.id);
  return `
    <div class="job-card" data-id="${job.id}">
      <div class="job-main">
        <div class="job-top-row">
          <h3 class="job-title">${escapeHTML(job.title)}</h3>
        </div>
        <div class="job-company">${escapeHTML(job.company)}</div>
        <div class="job-meta">
          <span>📍 ${escapeHTML(job.location)}</span>
          <span>🗓 Posted ${formatDate(job.posted)}</span>
        </div>
        <p class="job-desc">${escapeHTML(job.description)}</p>
        <div class="tag-row">
          <span class="stamp-badge badge-type">${escapeHTML(job.type)}</span>
          <span class="stamp-badge badge-category">${escapeHTML(job.category)}</span>
          <span class="stamp-badge badge-exp">${escapeHTML(job.experience)}</span>
        </div>
      </div>
      <div class="job-actions">
        <div class="job-salary">${formatSalary(job.salary)}</div>
        <button class="btn-save ${isSaved ? "saved" : ""}" data-action="save" data-id="${job.id}">${isSaved ? "★ Saved" : "☆ Save"}</button>
        <button class="btn-apply ${hasApplied ? "applied" : ""}" data-action="apply" data-id="${job.id}">${hasApplied ? "✓ Applied" : "Apply"}</button>
      </div>
    </div>`;
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderJobList() {
  const jobs = getFilteredJobs();
  const list = document.getElementById("jobList");
  document.getElementById("resultsMeta").textContent = `${jobs.length} job${jobs.length === 1 ? "" : "s"} found`;
  list.innerHTML = jobs.length
    ? jobs.map(jobCardHTML).join("")
    : `<div class="empty-state"><p><strong>No jobs match your search.</strong></p><p>Try clearing a filter or using a different keyword.</p></div>`;
}

/* ---------- Save / Apply actions (event delegation) ---------- */
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const job = allJobs.find(j => j.id === id);
  if (!job) return;

  if (btn.dataset.action === "save") {
    if (savedIds.has(id)) { savedIds.delete(id); showToast("Removed from saved jobs"); }
    else { savedIds.add(id); showToast("Saved to your list"); }
    store.set("np_saved", [...savedIds]);
    renderJobList();
    renderSaved();
    updateCounts();
  }

  if (btn.dataset.action === "apply") {
    if (applications.some(a => a.jobId === id)) return;
    openApplyModal(job);
  }

  if (btn.dataset.action === "remove-saved") {
    savedIds.delete(id);
    store.set("np_saved", [...savedIds]);
    renderSaved();
    renderJobList();
    updateCounts();
    showToast("Removed from saved jobs");
  }

  if (btn.dataset.action === "delete-posting") {
    allJobs = allJobs.filter(j => j.id !== id);
    recruiterPostIds.delete(id);
    store.set("np_jobs", allJobs);
    store.set("np_recruiter_posts", [...recruiterPostIds]);
    renderRecruiterPostings();
    renderJobList();
    initFilters();
    showToast("Posting removed");
  }
});

/* ---------- Saved view ---------- */
function renderSaved() {
  const jobs = allJobs.filter(j => savedIds.has(j.id));
  const list = document.getElementById("savedList");
  const empty = document.getElementById("savedEmpty");
  if (!jobs.length) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  list.innerHTML = jobs.map(job => {
    const hasApplied = applications.some(a => a.jobId === job.id);
    return `
    <div class="job-card" data-id="${job.id}">
      <div class="job-main">
        <h3 class="job-title">${escapeHTML(job.title)}</h3>
        <div class="job-company">${escapeHTML(job.company)}</div>
        <div class="job-meta"><span>📍 ${escapeHTML(job.location)}</span></div>
        <div class="tag-row">
          <span class="stamp-badge badge-type">${escapeHTML(job.type)}</span>
          <span class="stamp-badge badge-category">${escapeHTML(job.category)}</span>
        </div>
      </div>
      <div class="job-actions">
        <div class="job-salary">${formatSalary(job.salary)}</div>
        <button class="btn-apply ${hasApplied ? "applied" : ""}" data-action="apply" data-id="${job.id}">${hasApplied ? "✓ Applied" : "Apply"}</button>
        <button class="btn-save saved" data-action="remove-saved" data-id="${job.id}">✕ Remove</button>
      </div>
    </div>`;
  }).join("");
}

/* ---------- Applications view ---------- */
function renderApplications() {
  const list = document.getElementById("applicationsList");
  const empty = document.getElementById("appEmpty");
  if (!applications.length) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  list.innerHTML = applications.slice().reverse().map(app => {
    const job = allJobs.find(j => j.id === app.jobId);
    return `
    <div class="app-row">
      <div>
        <div class="app-row-title">${escapeHTML(job ? job.title : "Listing removed")}</div>
        <div class="app-row-meta">${escapeHTML(job ? job.company : "")} · Applied ${formatDate(app.date)}</div>
      </div>
      <span class="app-status">Sent</span>
    </div>`;
  }).join("");
}

/* ---------- Apply modal ---------- */
let currentApplyJob = null;
function openApplyModal(job) {
  currentApplyJob = job;
  document.getElementById("modalJobType").textContent = job.type;
  document.getElementById("modalJobTitle").textContent = job.title;
  document.getElementById("modalJobCompany").textContent = job.company;
  document.getElementById("applyForm").reset();
  document.getElementById("applyModal").classList.remove("hidden");
}
function closeApplyModal() {
  document.getElementById("applyModal").classList.add("hidden");
  currentApplyJob = null;
}
document.getElementById("modalClose").addEventListener("click", closeApplyModal);
document.getElementById("applyModal").addEventListener("click", (e) => {
  if (e.target.id === "applyModal") closeApplyModal();
});
document.getElementById("applyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!currentApplyJob) return;
  applications.push({
    jobId: currentApplyJob.id,
    name: document.getElementById("a_name").value,
    email: document.getElementById("a_email").value,
    resume: document.getElementById("a_resume").value,
    note: document.getElementById("a_note").value,
    date: new Date().toISOString()
  });
  store.set("np_applications", applications);
  showToast(`Application sent to ${currentApplyJob.company}`);
  closeApplyModal();
  renderJobList();
  renderSaved();
  updateCounts();
});

/* ---------- Recruiter dashboard ---------- */
document.getElementById("postForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = "j" + Date.now();
  const job = {
    id,
    title: document.getElementById("f_title").value,
    company: document.getElementById("f_company").value,
    location: document.getElementById("f_location").value,
    type: document.getElementById("f_type").value,
    category: document.getElementById("f_category").value,
    experience: document.getElementById("f_experience").value,
    salary: Number(document.getElementById("f_salary").value) || 0,
    description: document.getElementById("f_description").value,
    posted: new Date().toISOString()
  };
  allJobs.unshift(job);
  recruiterPostIds.add(id);
  store.set("np_jobs", allJobs);
  store.set("np_recruiter_posts", [...recruiterPostIds]);
  document.getElementById("postForm").reset();
  renderRecruiterPostings();
  renderJobList();
  initFilters();
  showToast("Job posted to the board");
});

function renderRecruiterPostings() {
  const jobs = allJobs.filter(j => recruiterPostIds.has(j.id));
  const list = document.getElementById("myPostings");
  const empty = document.getElementById("myPostEmpty");
  document.getElementById("myPostCount").textContent = jobs.length;
  if (!jobs.length) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  list.innerHTML = jobs.map(job => {
    const applicantCount = applications.filter(a => a.jobId === job.id).length;
    return `
    <div class="posting-card">
      <div class="posting-info">
        <h4>${escapeHTML(job.title)}</h4>
        <p>${escapeHTML(job.company)} · ${escapeHTML(job.location)} · Posted ${formatDate(job.posted)}</p>
      </div>
      <div class="posting-stats">
        <span class="applicant-pill">${applicantCount} applicant${applicantCount === 1 ? "" : "s"}</span>
        <button class="btn-delete" data-action="delete-posting" data-id="${job.id}">Delete</button>
      </div>
    </div>`;
  }).join("");
}

/* ---------- Counts ---------- */
function updateCounts() {
  document.getElementById("savedCount").textContent = savedIds.size;
  document.getElementById("appCount").textContent = applications.length;
}

/* ---------- Init ---------- */
initFilters();
renderJobList();
renderSaved();
renderApplications();
renderRecruiterPostings();
updateCounts();
