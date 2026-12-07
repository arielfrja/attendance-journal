/* Disable Vercel Deployment Protection (Vercel Authentication) for the project —
 * the journal must be public: guides open personal ?g= links without a Vercel login. */
const fs = require('fs');
const os = require('os');
const path = require('path');

const authRaw = fs
  .readFileSync(path.join(os.homedir(), 'AppData', 'Roaming', 'com.vercel.cli', 'Data', 'auth.json'), 'utf8')
  .split('\n')
  .filter((l) => !l.trim().startsWith('//'))
  .join('\n');
const token = JSON.parse(authRaw).token;

const TEAM_SLUG = process.env.VERCEL_TEAM_SLUG;
const PROJECT = process.env.VERCEL_PROJECT;
if (!TEAM_SLUG || !PROJECT) { console.error('Set VERCEL_TEAM_SLUG and VERCEL_PROJECT'); process.exit(1); }
const api = 'https://api.vercel.com';

async function call(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(body).slice(0, 300)}`);
  return body;
}

async function main() {
  const teams = await call(`${api}/v2/teams?slug=${TEAM_SLUG}`);
  const teamId = teams.team?.id || teams.teams?.[0]?.id;
  console.log('teamId:', teamId);

  const proj = await call(`${api}/v9/projects/${PROJECT}?teamId=${teamId}`);
  console.log('current ssoProtection:', JSON.stringify(proj.ssoProtection));
  console.log('current passwordProtection:', JSON.stringify(proj.passwordProtection));
  console.log('current deploymentProtection?:', JSON.stringify(proj.deploymentProtection || proj.protection));

  const patched = await call(`${api}/v9/projects/${PROJECT}?teamId=${teamId}`, {
    method: 'PATCH',
    body: JSON.stringify({ ssoProtection: { deploymentType: 'none' } }),
  });
  console.log('after PATCH ssoProtection:', JSON.stringify(patched.ssoProtection));
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
