const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

process.env.RUNTIME_PATH = path.join(os.tmpdir(), `eic-metaverse-test-${Date.now()}.json`);

const {
  cleanReferralCode,
  createUser,
  redactCandidate,
  validateProfile
} = require("../server/index");

test("career passport creation requires explicit consent", () => {
  const rejected = validateProfile({
    name: "Future Talent",
    school: "Fudan University",
    major: "Biomedical Engineering",
    graduation: "2027",
    role: "student"
  });

  assert.equal(rejected.error, "Consent is required before creating a Career Passport.");
});

test("profile validation sanitizes unsupported roles and graduation years", () => {
  const accepted = validateProfile({
    name: "  Future   Talent  ",
    school: "Fudan University",
    major: "Biomedical Engineering",
    graduation: "2040",
    role: "admin",
    consentAccepted: true
  });

  assert.equal(accepted.value.name, "Future Talent");
  assert.equal(accepted.value.graduation, "2027");
  assert.equal(accepted.value.role, "student");
});

test("createUser persists only after consent is accepted", () => {
  const user = createUser({
    name: "Future Talent",
    school: "Fudan University",
    major: "Biomedical Engineering",
    graduation: "2027",
    role: "student",
    consentAccepted: true
  });

  assert.equal(Boolean(user.id), true);
  assert.equal(user.consentAccepted, true);
});

test("referral codes are constrained to safe attribution tokens", () => {
  assert.equal(cleanReferralCode("campus-fdu-health"), "CAMPUS-FDU-HEALTH");
  assert.equal(cleanReferralCode("<script>alert(1)</script>"), "");
  assert.equal(cleanReferralCode("A"), "");
});

test("pipeline redaction hides names in demo mode", () => {
  const redacted = redactCandidate({
    name: "Future Talent",
    school: "Fudan University",
    major: "Biomedical Engineering",
    graduation: "2027",
    signals: ["MedTech Interest"],
    nextAction: "Recommend next mission"
  });

  assert.equal(redacted.name, "F***");
  assert.equal(redacted.school, "Fudan University");
});
