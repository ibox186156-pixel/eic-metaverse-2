const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "seed.json"), "utf8"));

test("missions contain conversion-ready talent signal metadata", () => {
  assert.equal(seed.missions.length >= 6, true);

  for (const mission of seed.missions) {
    assert.equal(typeof mission.id, "string");
    assert.equal(typeof mission.title, "string");
    assert.equal(Array.isArray(mission.signals), true);
    assert.equal(mission.signals.length >= 2, true);
    assert.equal(typeof mission.reward, "string");
    assert.equal(typeof mission.recommendedRole, "string");
  }
});

test("events are designed as live conversion touchpoints", () => {
  assert.equal(seed.events.length >= 3, true);

  for (const event of seed.events) {
    assert.match(event.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof event.format, "string");
    assert.equal(typeof event.description, "string");
  }
});

test("leaderboard supports campus growth attribution", () => {
  assert.equal(seed.leaderboard.length >= 3, true);

  for (const row of seed.leaderboard) {
    assert.equal(typeof row.school, "string");
    assert.equal(Number.isInteger(row.questCompletions), true);
    assert.equal(Number.isInteger(row.eventRegistrations), true);
    assert.equal(Number.isInteger(row.referrals), true);
  }
});
