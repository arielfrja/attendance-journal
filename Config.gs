/**
 * Configuration — this file contains NO secrets and is safe to commit.
 *
 * Required setup (once per Apps Script project):
 *   1. Open the script at https://script.google.com → Project Settings (gear icon).
 *   2. Under "Script properties" click "Add script property".
 *   3. Property:  SPREADSHEET_ID
 *      Value:     the ID of your base-data spreadsheet
 *                 (the long string between /d/ and /edit in the sheet URL).
 *   4. Property:  GATE_PASSWORD
 *      Value:     the admin gate password (what the admin types to enter
 *                 without a personal link). Anything you choose.
 *   5. Save. Done — the code below reads them at runtime.
 *
 * Nothing else in this repo needs per-environment editing, and no secret
 * is stored in code.
 */

function getSpreadsheetId_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) {
    throw new Error(
      'Missing Script Property SPREADSHEET_ID. ' +
      'Open Project Settings → Script properties and add SPREADSHEET_ID ' +
      'with your base-data spreadsheet ID. See README.md.'
    );
  }
  return id;
}

/* Admin gate password — configured per environment, never committed. */
function getGatePassword_() {
  var pw = String(PropertiesService.getScriptProperties()
    .getProperty('GATE_PASSWORD') || '').trim();
  if (!pw) {
    throw new Error(
      'Missing Script Property GATE_PASSWORD. ' +
      'Open Project Settings → Script properties and add GATE_PASSWORD ' +
      'with your admin gate password. See README.md.'
    );
  }
  return pw;
}
