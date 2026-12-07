const SOURCE_FEATURES = ["website", "whatsapp", "instagram", "referral", "event", "admin"];
const FEATURE_NAMES = ["intercept", ...SOURCE_FEATURES.map((source) => `source:${source}`), "hasEmail", "hasPhone", "hasBudget", "hasInterest", "hasCity", "hasTags"];

function leadFeatures(lead = {}) {
  return [1, ...SOURCE_FEATURES.map((source) => Number(lead.source === source)), Number(Boolean(lead.email)), Number(Boolean(lead.phone)), Number(Boolean(lead.budget)), Number(Boolean(lead.interestedIn?.length)), Number(Boolean(lead.city)), Number(Boolean(lead.tags?.length))];
}
const sigmoid = (value) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, value))));

function fitLogisticRegression(rows, { iterations = 700, learningRate = 0.08, regularization = 0.02 } = {}) {
  const positive = rows.filter((row) => row.label === 1).length, negative = rows.length - positive;
  if (positive < 8 || negative < 8) return { ready: false, reason: "At least 8 converted and 8 lost leads are needed to train a historical model.", sampleSize: rows.length, positives: positive, negatives: negative };
  const weights = Array(FEATURE_NAMES.length).fill(0);
  weights[0] = Math.log((positive + 1) / (negative + 1));
  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const gradient = Array(weights.length).fill(0);
    for (const row of rows) {
      const features = leadFeatures(row.lead), error = sigmoid(features.reduce((sum, value, index) => sum + value * weights[index], 0)) - row.label;
      for (let index = 0; index < weights.length; index += 1) gradient[index] += error * features[index];
    }
    for (let index = 0; index < weights.length; index += 1) weights[index] -= learningRate * (gradient[index] / rows.length + (index ? regularization * weights[index] : 0));
  }
  return { ready: true, weights, sampleSize: rows.length, positives: positive, negatives: negative, featureNames: FEATURE_NAMES };
}

function scoreLead(model, lead) {
  if (!model?.ready) return null;
  const features = leadFeatures(lead);
  const probability = sigmoid(features.reduce((sum, value, index) => sum + value * model.weights[index], 0));
  const drivers = features.map((value, index) => ({ feature: model.featureNames[index], contribution: value * model.weights[index] })).filter((item) => item.feature !== "intercept" && item.contribution !== 0).sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)).slice(0, 3).map((item) => ({ feature: item.feature, direction: item.contribution >= 0 ? "positive" : "negative" }));
  return { score: Math.round(probability * 100), drivers };
}

module.exports = { SOURCE_FEATURES, FEATURE_NAMES, leadFeatures, fitLogisticRegression, scoreLead };
