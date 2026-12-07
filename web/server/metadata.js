import { readBaseRows } from './baseSchedule.js';
import { readResponseRows } from './responses.js';
import { readTopics } from './topics.js';
import { addDaysYMD, todayYMD } from './time.js';

/** Catalog metadata (guides/schools/topics) + the two date windows. */
export async function buildMetadata() {
  const [base, resp] = await Promise.all([readBaseRows(), readResponseRows()]);
  const guideSet = new Set();
  const schoolSet = new Set();
  const schoolMeta = {};
  const classMeta = {};

  base.forEach((r) => {
    if (r.guide) guideSet.add(r.guide);
    if (!r.school) return;

    schoolSet.add(r.school);
    if (!schoolMeta[r.school] && (r.symbol || r.contact)) {
      schoolMeta[r.school] = { symbol: r.symbol, contact: r.contact };
    }
    const k = `${r.school}||${r.cls}`;
    if (!classMeta[k] && (r.students || r.special || r.symbol || r.contact)) {
      classMeta[k] = { students: r.students, special: r.special, symbol: r.symbol, contact: r.contact };
    }
  });

  const today = todayYMD();
  return {
    guides: [...guideSet].sort(),
    schools: [...schoolSet].sort(),
    schoolMeta,
    classMeta,
    topics: await readTopics(resp),
    limits: { min: addDaysYMD(today, -30), max: today, today },
    adminLimits: { min: '', max: today, today },
  };
}
