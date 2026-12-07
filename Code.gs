/**
 * יומן דיווח פעילות מדריכים — Backend (Google Apps Script)
 * Spec v2.1 | Standalone script; base-data spreadsheet is resolved via
 * Config.gs (Script Property SPREADSHEET_ID — never hardcoded here).
 */

var SHEET_BASE_CANDIDATES = ['Base_Schedule', 'מערכת שעות בסיס', 'בסיס', 'Schedule', 'מערכת שעות'];
var SHEET_RESP_CANDIDATES = ['Responses', 'יומן ביצוע ותשובות', 'יומן ביצוע', 'תשובות', 'דיווחים'];
var SHEET_TOPICS_CANDIDATES = ['Topics_Catalog', 'נושאים', 'Topics', 'קטלוג נושאים'];

var HEB_DAY_CHARS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש']; // JS getDay(): 0=Sunday
var HEB_DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

var RESP_HEADERS = [
  'מזהה דיווח', 'חותמת זמן', 'תאריך ביצוע', 'שם המדריך', 'התקיים בפועל',
  'נושא הפעילות', 'סוג פעילות',
  'בית ספר מקורי', 'כיתה מקורית', 'שעת התחלה מקורית', 'שעת סיום מקורית',
  'בית ספר בפועל', 'כיתה בפועל', 'שעת התחלה בפועל', 'שעת סיום בפועל',
  'סמל מוסד', 'איש קשר', 'מספר תלמידים', 'חינוך מיוחד',
  'מדריך בפועל'
];

/* ---------------- Spreadsheet access ---------------- */

function getSpreadsheet_() {
  // Single source of truth: the base-data spreadsheet (PRD §2).
  // ID comes from Config.gs (Script Property); falls back to the
  // container spreadsheet when bound to one.
  try {
    return SpreadsheetApp.openById(getSpreadsheetId_());
  } catch (e) {
    return SpreadsheetApp.getActiveSpreadsheet();
  }
}

function getSheetByCandidates_(candidates) {
  var ss = getSpreadsheet_();
  for (var i = 0; i < candidates.length; i++) {
    var sh = ss.getSheetByName(candidates[i]);
    if (sh) return sh;
  }
  return null;
}

function getBaseSheet_() {
  var sh = getSheetByCandidates_(SHEET_BASE_CANDIDATES);
  if (sh) return sh;
  // Fallback: first sheet is assumed to be the base schedule (gid=0 in the source file)
  return getSpreadsheet_().getSheets()[0];
}

function ensureResponsesSheet_() {
  var sh = getSheetByCandidates_(SHEET_RESP_CANDIDATES);
  if (!sh) {
    sh = getSpreadsheet_().insertSheet('Responses');
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, RESP_HEADERS.length).setValues([RESP_HEADERS]);
    sh.setFrozenRows(1);
  } else {
    // Ensure header width (future-proof if columns were added later)
    var width = sh.getLastColumn();
    if (width < RESP_HEADERS.length) {
      var existing = sh.getRange(1, 1, 1, width).getDisplayValues()[0];
      var needWrite = false;
      for (var i = 0; i < RESP_HEADERS.length; i++) {
        if ((existing[i] || '') === '' && RESP_HEADERS[i]) { needWrite = true; }
      }
      if (needWrite) sh.getRange(1, 1, 1, RESP_HEADERS.length).setValues([RESP_HEADERS]);
    }
  }
  return sh;
}

/* ---------------- Web entry ---------------- */

function doGet(e) {
  var params = (e && e.parameter) || {};
  var initGuide = '';
  var initDate = '';

  if (params.g) {
    try {
      // g is Base64 (UTF-8) of guide name; tolerate raw text too
      var decoded = Utilities.newBlob(Utilities.base64Decode(params.g)).getDataAsString('UTF-8');
      initGuide = decoded;
    } catch (err) {
      try { initGuide = decodeURIComponent(escape(params.g)); } catch (e2) { initGuide = params.g; }
    }
  }
  if (params.d && /^\d{4}-\d{2}-\d{2}$/.test(params.d)) {
    initDate = params.d;
  }

  var t = HtmlService.createTemplateFromFile('Index');
  t.INIT_GUIDE = initGuide;
  t.INIT_DATE = initDate;
  /* Admin gate password lives in Script Properties (never in the repo).
     Injected as a JSON literal; a missing property only locks the admin
     gate — guide links keep working. */
  try {
    t.GATE_PASSWORD = JSON.stringify(getGatePassword_());
    t.GATE_CONFIGURED = 'true';
  } catch (err) {
    t.GATE_PASSWORD = '""';
    t.GATE_CONFIGURED = 'false';
  }
  return t.evaluate()
    .setTitle('יומן דיווח פעילות מדריכים')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------------- Helpers ---------------- */

function norm_(v) {
  if (v === null || v === undefined) return '';
  return String(v).trim().replace(/\s+/g, ' ');
}

function todayYMD_() {
  var now = new Date();
  return Utilities.formatDate(now, Session.getScriptTimeZone() || 'Asia/Jerusalem', 'yyyy-MM-dd');
}

function addDaysYMD_(ymd, days) {
  var p = ymd.split('-');
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  d.setDate(d.getDate() + days);
  return Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Jerusalem', 'yyyy-MM-dd');
}

function hebrewDayChar_(dateStr) {
  var p = dateStr.split('-');
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  return HEB_DAY_CHARS[d.getDay()];
}

function hebrewDayName_(dateStr) {
  var p = dateStr.split('-');
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  return HEB_DAY_NAMES[d.getDay()];
}

function isHeaderRow_(row) {
  var joined = row.join('|');
  return (joined.indexOf('יום') !== -1 && joined.indexOf('מדריך') !== -1) ||
         (joined.join ? false : false);
}

function buildKey_(dateStr, guide, school, cls, start) {
  return [norm_(dateStr), norm_(guide), norm_(school), norm_(cls), norm_(start)].join('||');
}

function newUuid_() {
  // Utilities.getUuid() is available in V8 runtime
  try { return Utilities.getUuid(); } catch (e) {
    return 'id-' + Date.now() + '-' + Math.floor(Math.random() * 1e9);
  }
}

function nowStamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jerusalem', 'yyyy-MM-dd HH:mm:ss');
}

/**
 * Reads the whole Base_Schedule as display values, returns { rows, startRow }.
 * rows: array of objects with normalized fields + _sheetRow (1-based).
 */
function readBaseRows_() {
  var sh = getBaseSheet_();
  var lastRow = sh.getLastRow();
  var lastCol = Math.max(sh.getLastColumn(), 10);
  if (lastRow < 1) return { rows: [], startRow: 1 };
  var values = sh.getRange(1, 1, lastRow, lastCol).getDisplayValues();
  var startIdx = 0;
  if (values.length > 0) {
    var h = values[0].join('|');
    if (h.indexOf('יום') !== -1 || h.toLowerCase().indexOf('day') !== -1 || h.indexOf('מדריך') !== -1) startIdx = 1;
  }
  var rows = [];
  for (var r = startIdx; r < values.length; r++) {
    var v = values[r];
    var guide = norm_(v[7]);
    if (!guide && !norm_(v[3]) && !norm_(v[0])) continue; // skip empty rows
    rows.push({
      day: norm_(v[0]).charAt(0),
      start: norm_(v[1]).substring(0, 5),
      end: norm_(v[2]).substring(0, 5),
      school: norm_(v[3]),
      cls: norm_(v[4]),
      students: norm_(v[5]),
      special: norm_(v[6]),
      guide: guide,
      symbol: norm_(v[8]),
      contact: norm_(v[9]),
      _sheetRow: r + 1
    });
  }
  return { rows: rows, startRow: startIdx + 1 };
}

/**
 * Reads Responses as display values. Returns { rows, sheet }.
 * Each row: { raw: [...19], rowNumber, date, guide, held, topic, type,
 *             orig:{...}, actual:{...} }
 */
function readResponseRows_() {
  var sh = ensureResponsesSheet_();
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return { rows: [], sheet: sh };
  var lastCol = Math.max(sh.getLastColumn(), RESP_HEADERS.length);
  var values = sh.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    var v = values[i];
    if (!norm_(v[2]) && !norm_(v[3])) continue;
    rows.push({
      raw: v.slice(0, RESP_HEADERS.length),
      rowNumber: i + 2,
      id: norm_(v[0]),
      stamp: norm_(v[1]),
      date: norm_(v[2]).substring(0, 10),
      guide: norm_(v[3]),
      held: norm_(v[4]),
      topic: norm_(v[5]),
      type: norm_(v[6]) || 'מתוכנן',
      orig: { school: norm_(v[7]), cls: norm_(v[8]), start: norm_(v[9]).substring(0, 5), end: norm_(v[10]).substring(0, 5) },
      actual: { school: norm_(v[11]), cls: norm_(v[12]), start: norm_(v[13]).substring(0, 5), end: norm_(v[14]).substring(0, 5) },
      symbol: norm_(v[15]),
      contact: norm_(v[16]),
      students: norm_(v[17]),
      special: norm_(v[18]),
      actualGuide: norm_(v[19])
    });
  }
  return { rows: rows, sheet: sh };
}

function readTopics_() {
  var sh = getSheetByCandidates_(SHEET_TOPICS_CANDIDATES);
  if (!sh || sh.getLastRow() < 2) return [];
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(sh.getLastColumn(), 4)).getDisplayValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var name = norm_(values[i][1] !== undefined ? values[i][1] : values[i][0]);
    if (!name) continue;
    var active = norm_(values[i][3] !== undefined ? values[i][3] : 'כן');
    if (active && active !== 'כן' && active.toLowerCase() !== 'yes' && active !== 'TRUE') continue;
    out.push({ code: norm_(values[i][0]), name: name, grade: norm_(values[i][2]) });
  }
  return out;
}

/* ---------------- Public API ---------------- */

/**
 * Metadata for bootstrapping the client: guides, schools, lookups, date limits, topics.
 */
function getInitialMetadata() {
  var base = readBaseRows_().rows;
  var guideSet = {};
  var schoolSet = {};
  var schoolMeta = {};   // school -> { symbol, contact }
  var classMeta = {};    // school||class -> { students, special, symbol, contact }
  base.forEach(function (r) {
    if (r.guide) guideSet[r.guide] = true;
    if (r.school) {
      schoolSet[r.school] = true;
      if (!schoolMeta[r.school] && (r.symbol || r.contact)) {
        schoolMeta[r.school] = { symbol: r.symbol, contact: r.contact };
      }
      var k = r.school + '||' + r.cls;
      if (!classMeta[k]) {
        classMeta[k] = { students: r.students, special: r.special, symbol: r.symbol, contact: r.contact };
      }
    }
  });
  var today = todayYMD_();
  var execUrl = '';
  try { execUrl = ScriptApp.getService().getUrl() || ''; } catch (e) { execUrl = ''; }
  return {
    guides: Object.keys(guideSet).sort(),
    schools: Object.keys(schoolSet).sort(),
    schoolMeta: schoolMeta,
    classMeta: classMeta,
    topics: readTopics_().length ? readTopics_() : distinctPastTopics_(),
    limits: { min: addDaysYMD_(today, -30), max: today, today: today },
    /* Admin: unlimited back, never the future (empty min = no floor) */
    adminLimits: { min: '', max: today, today: today },
    execUrl: execUrl
  };
}

/**
 * Reconciliation engine: merge Base_Schedule slots with existing Responses.
 * @param {string} guideName
 * @param {string} dateStr YYYY-MM-DD
 * @return {object} { date, dayChar, dayName, guide, activities: [...] }
 */
function getDayActivities(guideName, dateStr) {
  guideName = norm_(guideName);
  dateStr = norm_(dateStr).substring(0, 10);
  if (!guideName) throw new Error('חסר שם מדריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error('תאריך לא תקין');

  var dayChar = hebrewDayChar_(dateStr);
  var base = readBaseRows_().rows;
  var resp = readResponseRows_().rows;

  // Index responses for this guide+date
  var byKey = {};
  var adhoc = [];
  var covers = []; // rows owned by another guide but delivered by this one
  resp.forEach(function (r) {
    if (r.date !== dateStr) return;
    if (r.guide === guideName) {
      if (!r.orig.school && !r.orig.start) {
        adhoc.push(r);
      } else {
        byKey[buildKey_(r.date, r.guide, r.orig.school, r.orig.cls, r.orig.start)] = r;
      }
    } else if (r.actualGuide === guideName) {
      covers.push(r);
    }
  });

  var baseSlots = base.filter(function (r) {
    return r.guide === guideName && r.day === dayChar;
  });

  // Stable sort by start time
  baseSlots.sort(function (a, b) { return (a.start < b.start ? -1 : a.start > b.start ? 1 : 0); });

  var activities = [];
  baseSlots.forEach(function (s, idx) {
    var key = buildKey_(dateStr, guideName, s.school, s.cls, s.start);
    var match = byKey[key];
    if (match) {
      var edited = (match.actual.school && match.actual.school !== match.orig.school) ||
                   (match.actual.cls && match.actual.cls !== match.orig.cls) ||
                   (match.actual.start && match.actual.start !== match.orig.start) ||
                   (match.actual.end && match.actual.end !== match.orig.end);
      var substituted = !!(match.actualGuide && match.actualGuide !== guideName);
      activities.push({
        key: key,
        status: 'locked',
        tag: substituted ? 'דווח ע״י מחליף' : (match.type === 'נערך ידנית' || edited ? 'נערך ידנית' : 'דווח ✓'),
        owner: guideName,
        base: { school: s.school, cls: s.cls, start: s.start, end: s.end, students: s.students, special: s.special, symbol: s.symbol, contact: s.contact },
        actual: {
          school: match.actual.school || match.orig.school,
          cls: match.actual.cls || match.orig.cls,
          start: match.actual.start || match.orig.start,
          end: match.actual.end || match.orig.end
        },
        report: { held: match.held, topic: match.topic, type: match.type, rowNumber: match.rowNumber, actualGuide: match.actualGuide }
      });
      delete byKey[key];
    } else {
      activities.push({
        key: key,
        status: 'open',
        tag: 'מתוכננת',
        owner: guideName,
        base: { school: s.school, cls: s.cls, start: s.start, end: s.end, students: s.students, special: s.special, symbol: s.symbol, contact: s.contact },
        actual: { school: s.school, cls: s.cls, start: s.start, end: s.end },
        report: { held: '', topic: '', type: 'מתוכננת', rowNumber: 0, actualGuide: '' }
      });
    }
  });

  // Planned slots reported under a *different* orig key (e.g. guide edited orig fields)
  // are treated as ad-hoc locked cards — already in `adhoc` only if orig empty.
  // Any leftover byKey entries (orig key changed after edit) -> surface as locked too.
  Object.keys(byKey).forEach(function (k) {
    var m = byKey[k];
    activities.push({
      key: k,
      status: 'locked',
      tag: m.type || 'דווח ✓',
      owner: guideName,
      base: { school: m.orig.school, cls: m.orig.cls, start: m.orig.start, end: m.orig.end, students: m.students, special: m.special, symbol: m.symbol, contact: m.contact },
      actual: { school: m.actual.school || m.orig.school, cls: m.actual.cls || m.orig.cls, start: m.actual.start || m.orig.start, end: m.actual.end || m.orig.end },
      report: { held: m.held, topic: m.topic, type: m.type, rowNumber: m.rowNumber, actualGuide: m.actualGuide }
    });
  });

  adhoc.forEach(function (m) {
    activities.push({
      key: 'adhoc-' + m.rowNumber,
      status: 'locked',
      tag: 'לא מתוכנן',
      isAdhoc: true,
      owner: guideName,
      base: { school: '', cls: '', start: '', end: '', students: m.students, special: m.special, symbol: m.symbol, contact: m.contact },
      actual: { school: m.actual.school, cls: m.actual.cls, start: m.actual.start, end: m.actual.end },
      report: { held: m.held, topic: m.topic, type: 'לא מתוכנן', rowNumber: m.rowNumber, actualGuide: m.actualGuide }
    });
  });

  // Substitute coverage: rows owned by another guide but delivered by this one — read-only card
  covers.forEach(function (m) {
    activities.push({
      key: 'cover-' + m.rowNumber,
      status: 'locked',
      tag: 'מילוי מקום',
      isCover: true,
      owner: m.guide,
      base: { school: m.orig.school, cls: m.orig.cls, start: m.orig.start, end: m.orig.end, students: m.students, special: m.special, symbol: m.symbol, contact: m.contact },
      actual: { school: m.actual.school || m.orig.school, cls: m.actual.cls || m.orig.cls, start: m.actual.start || m.orig.start, end: m.actual.end || m.orig.end },
      report: { held: m.held, topic: m.topic, type: 'מילוי מקום', rowNumber: m.rowNumber, actualGuide: m.actualGuide }
    });
  });

  // Sort: base slots by time first, then ad-hoc/leftovers at the end (already appended)
  return {
    date: dateStr,
    dayChar: dayChar,
    dayName: hebrewDayName_(dateStr),
    guide: guideName,
    activities: activities
  };
}

/**
 * Single-click save of the whole day (upsert by key).
 * payload: { guide, date, admin?: bool, items: [ { orig:{school,cls,start,end}, actual:{...}, held:'כן'|'לא', topic, actualGuide } ] }
 * Admin mode (password entry, no ?g= param) may set actualGuide (existing or
 * one-time substitute). Substitute rows keep the ORIGINAL guide in col D;
 * the substitute name lands in col T — never written to Base_Schedule.
 */
function saveAllReports(payload) {
  payload = payload || {};
  var guide = norm_(payload.guide);
  var dateStr = norm_(payload.date).substring(0, 10);
  var items = payload.items || [];
  var isAdmin = !!payload.admin;
  if (!guide) throw new Error('חסר שם מדריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error('תאריך לא תקין');
  if (!items.length) throw new Error('אין פעילויות לשמירה');

  // Validate completeness (no partial-day saves)
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (it.held !== 'כן' && it.held !== 'לא') throw new Error('יש משבצות שלא מולאו (שורה ' + (i + 1) + ')');
    if (it.held === 'כן' && !norm_(it.topic)) throw new Error('חסר נושא פעילות בשורה ' + (i + 1));
    if (!norm_(it.actual.school) || !norm_(it.actual.start)) throw new Error('חסרים פרטי שיבוץ בשורה ' + (i + 1));
    if (!isAdmin && norm_(it.actualGuide) && norm_(it.actualGuide) !== guide) {
      throw new Error('הגדרת מחליף מותרת במסך המנהל בלבד');
    }
  }

  var base = readBaseRows_().rows;
  var lookup = {}; // school||class -> meta
  base.forEach(function (r) {
    var k = r.school + '||' + r.cls;
    if (!lookup[k]) lookup[k] = { students: r.students, special: r.special, symbol: r.symbol, contact: r.contact };
    var ks = r.school + '||';
    if (!lookup[ks]) lookup[ks] = { students: '', special: '', symbol: r.symbol, contact: r.contact };
  });

  var rr = readResponseRows_();
  var sh = rr.sheet;
  var index = {}; // key -> rowNumber
  rr.rows.forEach(function (r) {
    if (r.guide !== guide || r.date !== dateStr) return;
    if (r.orig.school || r.orig.start) {
      index[buildKey_(r.date, r.guide, r.orig.school, r.orig.cls, r.orig.start)] = r.rowNumber;
    }
  });
  // Ad-hoc rows are matched by rowNumber passed from client
  var adhocByRow = {};
  rr.rows.forEach(function (r) { adhocByRow[r.rowNumber] = r; });

  var updated = 0, added = 0;
  var stamp = nowStamp_();

  items.forEach(function (it) {
    var orig = it.orig || {};
    var actual = it.actual || {};
    var hasOrig = !!(norm_(orig.school) || norm_(orig.start) || norm_(orig.cls));
    var type = 'מתוכנן';
    if (!hasOrig) {
      type = 'לא מתוכנן';
    } else if (norm_(actual.school) !== norm_(orig.school) ||
               norm_(actual.cls) !== norm_(orig.cls) ||
               norm_(actual.start) !== norm_(orig.start) ||
               norm_(actual.end) !== norm_(orig.end)) {
      type = 'נערך ידנית';
    }
    var meta = lookup[norm_(actual.school) + '||' + norm_(actual.cls)] ||
               lookup[norm_(actual.school) + '||'] ||
               { students: '', special: '', symbol: '', contact: '' };

    var row = [
      '', // A: id (filled for inserts)
      stamp,
      dateStr,
      guide,
      it.held,
      it.held === 'כן' ? norm_(it.topic) : '',
      type,
      norm_(orig.school), norm_(orig.cls), norm_(orig.start).substring(0, 5), norm_(orig.end).substring(0, 5),
      norm_(actual.school), norm_(actual.cls), norm_(actual.start).substring(0, 5), norm_(actual.end).substring(0, 5),
      meta.symbol || '', meta.contact || '', meta.students || '', meta.special || '',
      // T: actual performing guide — empty = the planned guide themselves
      isAdmin ? norm_(it.actualGuide) : ''
    ];

    var targetRow = 0;
    if (hasOrig) {
      targetRow = index[buildKey_(dateStr, guide, orig.school, orig.cls, orig.start)] || 0;
    } else if (it.rowNumber && adhocByRow[it.rowNumber] &&
               adhocByRow[it.rowNumber].guide === guide && adhocByRow[it.rowNumber].date === dateStr) {
      targetRow = it.rowNumber;
    }

    if (targetRow) {
      // Preserve original UUID
      var prevId = sh.getRange(targetRow, 1).getDisplayValue();
      row[0] = prevId || newUuid_();
      sh.getRange(targetRow, 1, 1, RESP_HEADERS.length).setValues([row]);
      updated++;
    } else {
      row[0] = newUuid_();
      sh.appendRow(row);
      added++;
    }
  });

  SpreadsheetApp.flush();
  return { ok: true, saved: items.length, updated: updated, added: added };
}

/** Distinct non-empty topics previously reported (fallback when no catalog sheet). */
function distinctPastTopics_() {
  var rr = readResponseRows_().rows;
  var set = {};
  rr.forEach(function (r) { if (r.topic) set[r.topic] = true; });
  return Object.keys(set).sort().map(function (n) { return { code: '', name: n, grade: '' }; });
}

/** Topics endpoint (future catalog; falls back to distinct past topics for the class). */
function getTopicsForClass(cls) {
  var catalog = readTopics_();
  if (catalog.length) {
    if (cls) return catalog.filter(function (t) { return !t.grade || norm_(cls).indexOf(norm_(t.grade)) !== -1 || norm_(t.grade).indexOf(norm_(cls)) !== -1; });
    return catalog;
  }
  return distinctPastTopics_();
}

/**
 * Delete a single report row from Responses.
 * Verifies the row still exists and belongs to the given guide+date.
 * Admin mode bypasses the ownership check.
 */
function deleteReport(rowNumber, guide, dateStr, admin) {
  rowNumber = Number(rowNumber) || 0;
  guide = norm_(guide);
  dateStr = norm_(dateStr).substring(0, 10);
  if (!rowNumber || rowNumber < 2) throw new Error('שורת דיווח לא תקינה');
  if (!guide) throw new Error('חסר שם מדריך');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error('תאריך לא תקין');
  var rr = readResponseRows_();
  var sh = rr.sheet;
  if (rowNumber > sh.getLastRow()) throw new Error('הדיווח כבר נמחק');
  var found = null;
  for (var i = 0; i < rr.rows.length; i++) {
    if (rr.rows[i].rowNumber === rowNumber) { found = rr.rows[i]; break; }
  }
  if (!found) throw new Error('הדיווח כבר נמחק');
  if (!admin && (found.guide !== guide || found.date !== dateStr)) throw new Error('הדיווח אינו שייך למדריך/תאריך הנוכחי');
  sh.deleteRow(rowNumber);
  SpreadsheetApp.flush();
  return { ok: true, deleted: rowNumber };
}

/* ================= Monthly export (admin) ================= */
/* Builds a per-month tab in the spreadsheet and an XLSX that mirrors
   ImportExample.xlsx exactly (sheet name + 9-column header row). */

var HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];

function pad2_(n) { return (n < 10 ? '0' : '') + n; }

function monthTabName_(month, year) {
  month = Number(month); year = Number(year);
  if (!(month >= 1 && month <= 12)) throw new Error('חודש לא תקין');
  if (!(year >= 2000 && year <= 2100)) throw new Error('שנה לא תקינה');
  /* No future months — the month isn't over yet */
  var t = todayYMD_();
  var cy = Number(t.substring(0, 4)), cm = Number(t.substring(5, 7));
  if (year > cy || (year === cy && month > cm)) throw new Error('לא ניתן לייצא חודש עתידי');
  return HEB_MONTHS[month - 1] + ' ' + year;
}

/**
 * Collect actual-delivered rows for a month, mapped to the 9 export columns:
 * [day, HH:mm, symbol, contact, guide(actual), class(actual), participants, special-ed, topic]
 * Only rows with התקיים בפועל = כן. Sorted by date, time, guide.
 */
function collectMonthRows_(month, year) {
  var prefix = Number(year) + '-' + pad2_(Number(month));
  var out = [];
  readResponseRows_().rows.forEach(function (r) {
    if (r.held !== 'כן') return;
    if (String(r.date).indexOf(prefix) !== 0) return;
    var day = Number(String(r.date).substring(8, 10));
    var time = (r.actual.start || r.orig.start || '').substring(0, 5);
    var guide = r.actualGuide || r.guide || '';
    /* Export classes carry no digit suffix: ד1/ד2 -> ד (א..יב list) */
    var cls = (r.actual.cls || r.orig.cls || '').replace(/[0-9]/g, '').trim();
    /* Participants is a numeric range (1-41) in the import template */
    var students = r.students || '';
    if (/^\d+$/.test(students)) students = Number(students);
    out.push([
      day, time,
      r.symbol || '', r.contact || '',
      guide, cls,
      students, r.special || '',
      r.topic || ''
    ]);
  });
  out.sort(function (a, b) {
    if (a[0] !== b[0]) return a[0] - b[0];
    if (a[1] < b[1]) return -1;
    if (a[1] > b[1]) return 1;
    if (a[4] < b[4]) return -1;
    if (a[4] > b[4]) return 1;
    return 0;
  });
  return out;
}

/**
 * Create/replace the month tab (e.g. "אוקטובר 2026") in the spreadsheet.
 * force=false + existing tab -> returns { exists: true } so the client
 * can ask for confirmation before overwriting.
 */
function buildMonthExport(month, year, force) {
  var ss = getSpreadsheet_();
  var tabName = monthTabName_(month, year);
  var sh = ss.getSheetByName(tabName);
  if (sh && !force) return { exists: true, tabName: tabName };
  var data = collectMonthRows_(month, year);
  if (!sh) sh = ss.insertSheet(tabName);
  sh.clear();
  sh.setRightToLeft(true);
  var values = [EXPORT_HEADERS].concat(data);
  sh.getRange(1, 1, values.length, EXPORT_HEADERS.length).setValues(values);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, EXPORT_HEADERS.length).setFontWeight('bold');
  SpreadsheetApp.flush();
  return { ok: true, tabName: tabName, rows: data.length };
}

/* ---------- minimal XLSX builder (no extra OAuth scopes) ---------- */

var XLSX_CONTENT_TYPES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
  '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
  '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
  '</Types>';

var XLSX_RELS =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
  '</Relationships>';

/* Workbook XML is built by a FUNCTION (not a global var): top-level vars in
   Code.gs evaluate before ExportTemplate.gs (alphabetical load order),
   so a global would bake EMPTY sheet names into every file.
   Single sheet, named after the import template's first sheet. */
function xlsxWorkbookXml_() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets>' +
    '<sheet name="' + escXml_(EXPORT_SHEET1_NAME) + '" sheetId="1" r:id="rId1"/>' +
    '</sheets></workbook>';
}

var XLSX_WORKBOOK_RELS =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
  '</Relationships>';

var XLSX_STYLES =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="2">' +
  '<font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
  '</fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

/* XML entities built by concatenation so the literal tokens survive tooling */
var XML_AMP_ = '&' + 'amp;';
var XML_LT_ = '&' + 'lt;';
var XML_GT_ = '&' + 'gt;';
var XML_QUOT_ = '&' + 'quot;';
var XML_APOS_ = '&' + 'apos;';

function escXml_(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, XML_AMP_).replace(/</g, XML_LT_).replace(/>/g, XML_GT_)
    .replace(/"/g, XML_QUOT_).replace(/'/g, XML_APOS_);
}

function colName_(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function cellXml_(col, row, v, bold) {
  if (v === '' || v == null) return '';
  var ref = colName_(col) + row;
  var s = bold ? ' s="1"' : '';
  if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>';
  return '<c r="' + ref + '" t="inlineStr"' + s + '><is><t xml:space="preserve">' + escXml_(v) + '</t></is></c>';
}

function sheetXml_(rows, cols, boldHeader) {
  var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>' +
    '<sheetData>';
  for (var r = 0; r < rows.length; r++) {
    xml += '<row r="' + (r + 1) + '">';
    var row = rows[r];
    for (var c = 0; c < cols && c < row.length; c++) {
      xml += cellXml_(c + 1, r + 1, row[c], boldHeader && r === 0);
    }
    xml += '</row>';
  }
  return xml + '</sheetData></worksheet>';
}

/**
 * Build the XLSX (mirroring ImportExample.xlsx) for a month and return it
 * as base64 for an immediate client-side download.
 */
function exportMonthXlsx(month, year) {
  var tabName = monthTabName_(month, year);
  var data = collectMonthRows_(month, year);
  var sheet1 = [EXPORT_HEADERS].concat(data);
  /* Single sheet only — "קליטת פעילויות" (reference lists are not exported) */
  var zipBlob = Utilities.zip([
    Utilities.newBlob(XLSX_CONTENT_TYPES, 'application/xml', '[Content_Types].xml'),
    Utilities.newBlob(XLSX_RELS, 'application/xml', '_rels/.rels'),
    Utilities.newBlob(xlsxWorkbookXml_(), 'application/xml', 'xl/workbook.xml'),
    Utilities.newBlob(XLSX_WORKBOOK_RELS, 'application/xml', 'xl/_rels/workbook.xml.rels'),
    Utilities.newBlob(XLSX_STYLES, 'application/xml', 'xl/styles.xml'),
    Utilities.newBlob(sheetXml_(sheet1, 9, true), 'application/xml', 'xl/worksheets/sheet1.xml')
  ]);
  zipBlob.setName(EXPORT_SHEET1_NAME + ' - ' + tabName + '.xlsx');
  return {
    filename: EXPORT_SHEET1_NAME + ' - ' + tabName + '.xlsx',
    rows: data.length,
    base64: Utilities.base64Encode(zipBlob.getBytes())
  };
}
