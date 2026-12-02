const CareerCompany = require("../models/CareerCompany");
const directory = require("../data/careerCompanySeed.json");

module.exports = async function ensureCareerDirectory() {
  const existing = await CareerCompany.countDocuments({ active: true });
  if (existing >= directory.length) return { inserted: 0, existing, total: directory.length };
  let inserted = 0;
  for (let offset = 0; offset < directory.length; offset += 500) {
    const batch = directory.slice(offset, offset + 500);
    const ops = batch.map((company) => ({
      updateOne: {
        filter: { name: company.name },
        update: { $setOnInsert: company },
        upsert: true,
      },
    }));
    const result = await CareerCompany.bulkWrite(ops, { ordered: false });
    inserted += result.upsertedCount || 0;
  }
  return { inserted, total: directory.length };
};
