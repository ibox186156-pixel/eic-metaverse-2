const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "127.0.0.1";
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const RUNTIME_PATH = process.env.RUNTIME_PATH || path.join(ROOT, "data", "runtime-state.json");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const seed = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "seed.json"), "utf8"));

const state = {
  users: new Map(),
  activity: []
};

const allowedRoles = new Set(seed.roles.map(role => role.id));
const allowedGraduations = new Set(["2026", "2027", "2028", "2029", "2030"]);
const allowedInterests = new Set(["medtech", "medicine", "supply", "finance", "technology"]);

function loadState() {
  if (!fs.existsSync(RUNTIME_PATH)) return;
  try {
    const stored = JSON.parse(fs.readFileSync(RUNTIME_PATH, "utf8"));
    state.users = new Map((stored.users || []).map(user => [user.id, user]));
    state.activity = stored.activity || [];
  } catch (error) {
    console.warn(`Unable to load runtime state: ${error.message}`);
  }
}

function saveState() {
  const payload = {
    users: [...state.users.values()],
    activity: state.activity.slice(-1000)
  };
  fs.writeFileSync(RUNTIME_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

function json(res, statusCode, body) {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload)
  });
  res.end(payload);
}

function badRequest(res, message) {
  json(res, 400, { error: message });
}

function forbidden(res, message = "Forbidden.") {
  json(res, 403, { error: message });
}

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body is too large."));
      }
    });
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function cleanText(value, fallback, maxLength = 80) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return fallback;
  return text.slice(0, maxLength);
}

function validateProfile(profile) {
  const role = allowedRoles.has(profile.role) ? profile.role : "student";
  const graduation = allowedGraduations.has(String(profile.graduation)) ? String(profile.graduation) : "2027";
  const consentAccepted = profile.consentAccepted === true || profile.consentAccepted === "true" || profile.consentAccepted === "on";

  if (!consentAccepted) {
    return { error: "Consent is required before creating a Career Passport." };
  }

  return {
    value: {
      name: cleanText(profile.name, "Future Talent"),
      school: cleanText(profile.school, "Demo University"),
      major: cleanText(profile.major, "Undeclared"),
      graduation,
      role,
      referralCode: cleanReferralCode(profile.referralCode),
      consentAccepted
    }
  };
}

function cleanReferralCode(value) {
  const code = String(value || "").trim().toUpperCase();
  return /^[A-Z0-9-]{3,32}$/.test(code) ? code : "";
}

function serveStatic(req, res) {
  const requested = req.url === "/" ? "/index.html" : decodeURIComponent(req.url.split("?")[0]);
  const filePath = path.normalize(path.join(PUBLIC_DIR, requested));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, file) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".svg": "image/svg+xml"
    }[ext] || "application/octet-stream";

    res.writeHead(200, { "Content-Type": type });
    res.end(file);
  });
}

function createUser(profile) {
  const validated = validateProfile(profile);
  if (validated.error) {
    return { error: validated.error };
  }
  const safeProfile = validated.value;
  const id = crypto.randomUUID();
  const user = {
    id,
    name: safeProfile.name,
    school: safeProfile.school,
    major: safeProfile.major,
    graduation: safeProfile.graduation,
    role: safeProfile.role,
    referralCode: safeProfile.referralCode,
    consentAccepted: safeProfile.consentAccepted,
    badges: [],
    completedMissions: [],
    events: [],
    signals: [],
    recommendedRoles: [],
    createdAt: new Date().toISOString()
  };
  state.users.set(id, user);
  state.activity.push({ type: "register", userId: id, at: user.createdAt });
  saveState();
  return user;
}

function unique(items) {
  return [...new Set(items)];
}

function getUser(userId) {
  if (!userId || !state.users.has(userId)) return null;
  return state.users.get(userId);
}

function buildPipeline() {
  const users = [...state.users.values()];
  const demoRows = [
    {
      name: "Demo Candidate A",
      school: "Fudan University",
      major: "Biomedical Engineering",
      graduation: "2027",
      signals: ["MedTech Interest", "Clinical Communication", "Event Attendance"],
      nextAction: "Invite to MedTech office hour"
    },
    {
      name: "Demo Candidate B",
      school: "Shanghai Jiao Tong University",
      major: "Computer Science",
      graduation: "2026",
      signals: ["Technology Interest", "AI Literacy", "Human-Centered Design"],
      nextAction: "Recommend TLDP application"
    },
    {
      name: "Demo Candidate C",
      school: "Zhejiang University",
      major: "Supply Chain Management",
      graduation: "2027",
      signals: ["Supply Chain Interest", "Operational Judgment", "Quality Mindset"],
      nextAction: "Invite to resume lab"
    }
  ];

  return [
    ...users.map(user => ({
      name: user.name,
      school: user.school,
      major: user.major,
      graduation: user.graduation,
      signals: user.signals,
      nextAction: user.events.length ? "Follow up after event" : "Recommend next mission"
    })),
    ...demoRows
  ];
}

function isAdminRequest(req) {
  if (!ADMIN_TOKEN) return false;
  return req.headers.authorization === `Bearer ${ADMIN_TOKEN}` || req.headers["x-admin-token"] === ADMIN_TOKEN;
}

function redactCandidate(candidate) {
  return {
    ...candidate,
    name: candidate.name.replace(/^(.).*/, "$1***")
  };
}

async function handleApi(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/api/config") {
    return json(res, 200, {
      productName: "EiC Metaverse 2.0",
      concept: "Health Future Quest Engine",
      roles: seed.roles,
      metrics: {
        targetRegistrationRate: "Pilot target: 35%",
        targetQuestCompletionRate: "Pilot target: 55%",
        targetEventConversionRate: "Pilot target: 25%",
        targetQualifiedTalentPool: "Pilot ambition: 2,000+"
      }
    });
  }

  if (req.method === "GET" && url.pathname === "/api/missions") {
    return json(res, 200, { missions: seed.missions });
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    return json(res, 200, { events: seed.events });
  }

  if (req.method === "GET" && url.pathname === "/api/leaderboard") {
    return json(res, 200, { leaderboard: seed.leaderboard });
  }

  if (req.method === "GET" && url.pathname === "/api/pipeline") {
    const candidates = buildPipeline();
    if (!ADMIN_TOKEN) {
      return json(res, 200, {
        candidates: candidates.map(redactCandidate),
        privacyMode: "redacted-demo"
      });
    }
    if (!isAdminRequest(req)) {
      return forbidden(res, "Recruiter pipeline requires admin authorization.");
    }
    return json(res, 200, { candidates, privacyMode: "authorized" });
  }

  if (req.method === "POST" && url.pathname === "/api/register") {
    const body = await readBody(req);
    const user = createUser(body);
    if (user.error) return badRequest(res, user.error);
    return json(res, 201, { user });
  }

  if (req.method === "POST" && url.pathname === "/api/passport/match") {
    const body = await readBody(req);
    const user = getUser(body.userId);
    if (!user) return badRequest(res, "Unknown user.");

    const answers = body.answers || {};
    const interest = allowedInterests.has(answers.interest) ? answers.interest : "technology";
    const mapping = {
      medtech: ["Medical Technology Sales Trainee", "MedTech Explorer Path"],
      medicine: ["Global Trial Associate", "Clinical Research Path"],
      supply: ["Supply Chain Management Trainee", "Quality Operations Path"],
      finance: ["Finance Summer Intern", "Commercial Strategy Path"],
      technology: ["Technology Leadership Development Program", "Digital Health Path"]
    };

    const recommendedRoles = mapping[interest] || mapping.technology;
    user.recommendedRoles = unique([...user.recommendedRoles, ...recommendedRoles]);
    user.signals = unique([...user.signals, `${recommendedRoles[1]} Signal`, "Role Fit Completed"]);
    saveState();

    return json(res, 200, { user, recommendedRoles });
  }

  if (req.method === "POST" && url.pathname === "/api/missions/complete") {
    const body = await readBody(req);
    const user = getUser(body.userId);
    const mission = seed.missions.find(item => item.id === body.missionId);
    if (!user) return badRequest(res, "Unknown user.");
    if (!mission) return badRequest(res, "Unknown mission.");

    user.completedMissions = unique([...user.completedMissions, mission.id]);
    user.badges = unique([...user.badges, mission.reward]);
    user.signals = unique([...user.signals, ...mission.signals]);
    user.recommendedRoles = unique([...user.recommendedRoles, mission.recommendedRole]);
    state.activity.push({ type: "mission_complete", userId: user.id, missionId: mission.id, at: new Date().toISOString() });
    saveState();

    return json(res, 200, { user, mission });
  }

  if (req.method === "POST" && url.pathname === "/api/events/register") {
    const body = await readBody(req);
    const user = getUser(body.userId);
    const event = seed.events.find(item => item.id === body.eventId);
    if (!user) return badRequest(res, "Unknown user.");
    if (!event) return badRequest(res, "Unknown event.");

    user.events = unique([...user.events, event.id]);
    user.signals = unique([...user.signals, "Event Attendance Intent"]);
    state.activity.push({ type: "event_register", userId: user.id, eventId: event.id, at: new Date().toISOString() });
    saveState();

    return json(res, 200, { user, event });
  }

  if (req.method === "POST" && url.pathname === "/api/referrals/claim") {
    const body = await readBody(req);
    const user = getUser(body.userId);
    if (!user) return badRequest(res, "Unknown user.");

    const code = cleanReferralCode(body.code);
    if (!code) return badRequest(res, "Referral code must be 3-32 characters and contain only letters, numbers, or hyphens.");
    user.referralCode = code || user.referralCode;
    user.signals = unique([...user.signals, "Referral Source", code.startsWith("CAMPUS") ? "Campus Influence" : "School Quest"]);
    state.activity.push({ type: "referral_claim", userId: user.id, code, at: new Date().toISOString() });
    saveState();

    return json(res, 200, { user });
  }

  json(res, 404, { error: "API route not found." });
}

const server = http.createServer(async (req, res) => {
  try {
    setSecurityHeaders(res);
    if (req.url.startsWith("/api/")) {
      await handleApi(req, res);
    } else {
      serveStatic(req, res);
    }
  } catch (error) {
    json(res, 500, { error: error.message });
  }
});

loadState();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`EiC Metaverse 2.0 running at http://${HOST}:${PORT}`);
  });
}

module.exports = {
  buildPipeline,
  cleanReferralCode,
  createUser,
  redactCandidate,
  validateProfile
};
