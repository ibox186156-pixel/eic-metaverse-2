const state = {
  user: null,
  missions: [],
  events: [],
  leaderboard: []
};

const $ = selector => document.querySelector(selector);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || "Request failed.");
  }
  return response.json();
}

function renderTags(target, items, className = "tag", emptyText = "No signals yet.") {
  const element = $(target);
  element.innerHTML = "";
  if (!items || items.length === 0) {
    element.innerHTML = `<span class="${className}">${emptyText}</span>`;
    return;
  }
  items.forEach(item => {
    const tag = document.createElement("span");
    tag.className = className;
    tag.textContent = item;
    element.appendChild(tag);
  });
}

function updatePassport(user) {
  state.user = user;
  $("#passportName").textContent = user.name;
  $("#passportMeta").textContent = `${user.school} · ${user.major} · Class of ${user.graduation}`;
  renderTags("#badgeList", user.badges, "badge", "No badges yet.");
  renderTags("#signalList", user.signals, "tag", "Complete missions to create consent-based signals.");
}

function requireUser() {
  if (!state.user) {
    throw new Error("Create a Career Passport first.");
  }
  return state.user;
}

function renderMissions() {
  const grid = $("#missionGrid");
  grid.innerHTML = "";
  state.missions.forEach(mission => {
    const card = document.createElement("article");
    card.className = "mission-card";
    card.innerHTML = `
      <div class="card-meta">
        <span>${escapeHtml(mission.zone)}</span>
        <span>${escapeHtml(mission.duration)}</span>
        <span>${escapeHtml(mission.difficulty)}</span>
      </div>
      <h3>${escapeHtml(mission.title)}</h3>
      <p>${escapeHtml(mission.summary)}</p>
      <div class="tag-cloud">${mission.signals.map(signal => `<span class="tag">${escapeHtml(signal)}</span>`).join("")}</div>
      <button class="primary" data-mission="${escapeHtml(mission.id)}">Complete Mission</button>
    `;
    grid.appendChild(card);
  });
}

function renderEvents() {
  const grid = $("#eventGrid");
  grid.innerHTML = "";
  state.events.forEach(event => {
    const card = document.createElement("article");
    card.className = "event-card";
    card.innerHTML = `
      <div class="card-meta">
        <span>${escapeHtml(event.date)}</span>
        <span>${escapeHtml(event.format)}</span>
      </div>
      <h3>${escapeHtml(event.title)}</h3>
      <p>${escapeHtml(event.description)}</p>
      <button class="secondary" data-event="${escapeHtml(event.id)}">Register Interest</button>
    `;
    grid.appendChild(card);
  });
}

function renderLeaderboard() {
  const box = $("#leaderboard");
  box.innerHTML = `
    <div class="leader-row table-head">
      <span>School</span><span>Quests</span><span>Events</span><span>Referrals</span>
    </div>
    ${state.leaderboard.map(row => `
      <div class="leader-row">
        <strong>${escapeHtml(row.school)}</strong>
        <span>${escapeHtml(row.questCompletions)}</span>
        <span>${escapeHtml(row.eventRegistrations)}</span>
        <span>${escapeHtml(row.referrals)}</span>
      </div>
    `).join("")}
  `;
}

async function renderPipeline() {
  const { candidates } = await api("/api/pipeline");
  $("#pipelineTable").innerHTML = `
    <div class="candidate-row table-head">
      <span>Name</span><span>School</span><span>Major</span><span>Graduation</span><span>Signals / next action</span>
    </div>
    ${candidates.map(candidate => `
      <div class="candidate-row">
        <strong>${escapeHtml(candidate.name)}</strong>
        <span>${escapeHtml(candidate.school)}</span>
        <span>${escapeHtml(candidate.major)}</span>
        <span>${escapeHtml(candidate.graduation)}</span>
        <span>${candidate.signals.map(signal => `<span class="tag">${escapeHtml(signal)}</span>`).join(" ")}<br>${escapeHtml(candidate.nextAction)}</span>
      </div>
    `).join("")}
  `;
}

async function init() {
  const [missions, events, leaderboard] = await Promise.all([
    api("/api/missions"),
    api("/api/events"),
    api("/api/leaderboard")
  ]);
  state.missions = missions.missions;
  state.events = events.events;
  state.leaderboard = leaderboard.leaderboard;
  renderMissions();
  renderEvents();
  renderLeaderboard();
  await renderPipeline();
  renderTags("#badgeList", [], "badge", "No badges yet.");
  renderTags("#signalList", [], "tag", "Complete missions to create consent-based signals.");
}

$("#profileForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  payload.consentAccepted = form.get("consentAccepted") === "true";
  const { user } = await api("/api/register", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  updatePassport(user);
  await renderPipeline();
});

$("#missionGrid").addEventListener("click", async event => {
  const button = event.target.closest("[data-mission]");
  if (!button) return;
  try {
    const user = requireUser();
    const result = await api("/api/missions/complete", {
      method: "POST",
      body: JSON.stringify({ userId: user.id, missionId: button.dataset.mission })
    });
    updatePassport(result.user);
    button.textContent = "Completed";
    button.disabled = true;
    await renderPipeline();
  } catch (error) {
    alert(error.message);
  }
});

$("#eventGrid").addEventListener("click", async event => {
  const button = event.target.closest("[data-event]");
  if (!button) return;
  try {
    const user = requireUser();
    const result = await api("/api/events/register", {
      method: "POST",
      body: JSON.stringify({ userId: user.id, eventId: button.dataset.event })
    });
    updatePassport(result.user);
    button.textContent = "Interest Registered";
    button.disabled = true;
    await renderPipeline();
  } catch (error) {
    alert(error.message);
  }
});

$("#matchForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const user = requireUser();
    const answers = Object.fromEntries(new FormData(event.currentTarget).entries());
    const result = await api("/api/passport/match", {
      method: "POST",
      body: JSON.stringify({ userId: user.id, answers })
    });
    updatePassport(result.user);
    $("#recommendation").textContent = `Recommended path: ${result.recommendedRoles.join(" + ")}. Next step: register for Health Future Career Day.`;
    await renderPipeline();
  } catch (error) {
    alert(error.message);
  }
});

$("#referralForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const user = requireUser();
    const { code } = Object.fromEntries(new FormData(event.currentTarget).entries());
    const result = await api("/api/referrals/claim", {
      method: "POST",
      body: JSON.stringify({ userId: user.id, code })
    });
    updatePassport(result.user);
    await renderPipeline();
  } catch (error) {
    alert(error.message);
  }
});

$("#resetDemo").addEventListener("click", () => window.location.reload());

$("#themeToggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "" : "dark";
  document.documentElement.dataset.theme = next;
});

document.querySelectorAll("[data-scroll]").forEach(button => {
  button.addEventListener("click", () => $(button.dataset.scroll).scrollIntoView({ behavior: "smooth" }));
});

init().catch(error => {
  console.error(error);
  alert("Unable to load demo data.");
});
