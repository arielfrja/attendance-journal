import express from 'express';
import cors from 'cors';
import { buildMetadata } from './metadata.js';
import { getDayActivities } from './reconciliation.js';
import { saveReports } from './saveResponses.js';
import { deleteReportRow } from './deleteResponse.js';
import { generateMonthlyXlsx, monthTabName } from './excelExport.js';
import { buildMonthSheet } from './monthSheet.js';
import { getComplianceRoster } from './compliance.js';
import { getGateConfigError, validateGatePassword } from './gate.js';
import { issueAdminToken, validateAdminToken } from './adminToken.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const fail = (res, err, status = 500) => res.status(status).json({ error: err.message });
const badRequest = (err) => err && /^(תאריך|חסר|אסור|ניתן|הגדרת|אין|יש|שורת|הדיווח)/.test(err?.message || '');

/** Admin-ness comes from the gate token (env password), never from client claims. */
const adminFrom = (req, claimed) => Boolean(claimed) && validateAdminToken(req.get('x-admin-token'));

app.get('/api/metadata', async (_req, res) => {
  try {
    res.json(await buildMetadata());
  } catch (err) {
    fail(res, err);
  }
});

app.post('/api/gate', (req, res) => {
  const configError = getGateConfigError();
  if (configError) return res.status(503).json({ error: configError });
  if (!validateGatePassword(req.body?.password)) {
    return res.status(401).json({ error: 'סיסמה שגויה, נסו שוב' });
  }
  res.json({ ok: true, token: issueAdminToken() });
});

app.get('/api/activities', async (req, res) => {
  const { guide, date } = req.query;
  try {
    res.json(await getDayActivities(String(guide || ''), String(date || '')));
  } catch (err) {
    fail(res, err, badRequest(err) ? 400 : 500);
  }
});

app.post('/api/reports', async (req, res) => {
  const { guide, date, items, admin } = req.body || {};
  try {
    res.json(await saveReports(String(guide || ''), String(date || ''), items, adminFrom(req, admin)));
  } catch (err) {
    fail(res, err, badRequest(err) ? 400 : 500);
  }
});

app.delete('/api/reports', async (req, res) => {
  const { rowNumber, guide, date, admin } = req.body || {};
  try {
    res.json(await deleteReportRow(Number(rowNumber), String(guide || ''), String(date || ''), adminFrom(req, admin)));
  } catch (err) {
    fail(res, err, badRequest(err) ? 400 : 500);
  }
});

app.get('/api/export', async (req, res) => {
  const month = Number(req.query.month);
  const year = Number(req.query.year);
  try {
    monthTabName(month, year);
    const { buffer, filename } = await generateMonthlyXlsx(month, year);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="export.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.send(buffer);
  } catch (err) {
    fail(res, err, 400);
  }
});

app.post('/api/export/sheet', async (req, res) => {
  const { month, year, force } = req.body || {};
  try {
    res.json(await buildMonthSheet(Number(month), Number(year), Boolean(force)));
  } catch (err) {
    fail(res, err, 400);
  }
});

app.get('/api/compliance', async (req, res) => {
  try {
    res.json(await getComplianceRoster(String(req.query.date || '')));
  } catch (err) {
    fail(res, err, badRequest(err) ? 400 : 500);
  }
});

/** Serverless (Vercel) imports the app as the request handler; only local runs listen. */
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
