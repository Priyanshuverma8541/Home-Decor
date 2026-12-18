const DevelopmentTask = require("../models/DevelopmentTask");
const seeds = require("./developmentDeskSeeds");

let seedPromise;

async function seed() {
  const ops = seeds.map((item) => ({ updateOne: { filter: { seedKey: item.seedKey }, update: { $setOnInsert: { ...item, dependencies: [], taskId: `DD-${item.seedKey.toUpperCase()}`, status: "Planned", activity: [{ actorName: "Savitri Livings", action: "seeded", field: "", from: "", to: "Planned", note: "Initial Development Desk roadmap" }] } }, upsert: true } }));
  try { await DevelopmentTask.bulkWrite(ops, { ordered: false }); }
  catch (error) { if (error.code !== 11000 && !error.writeErrors?.every((item) => item.code === 11000)) throw error; }
  const seededTasks = await DevelopmentTask.find({ seedKey: { $in: seeds.map((item) => item.seedKey) } }).select("_id seedKey").lean();
  const idByKey = new Map(seededTasks.map((item) => [item.seedKey, item._id]));
  const deps = seeds.filter((item) => item.dependencies.length).map((item) => ({ updateOne: { filter: { seedKey: item.seedKey }, update: { $set: { dependencies: item.dependencies.map((key) => idByKey.get(key)).filter(Boolean) } } } }));
  if (deps.length) await DevelopmentTask.bulkWrite(deps, { ordered: false });
}

function ensureSeeded() {
  if (!seedPromise) seedPromise = seed().catch((error) => { seedPromise = null; throw error; });
  return seedPromise;
}

module.exports = { ensureSeeded };
