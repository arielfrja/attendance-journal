#!/usr/bin/env python3
"""Regenerate ExportTemplate.gs from ImportExample.xlsx.

Only the import template is embedded: the first sheet's name and its
9-column header row. The repo template intentionally contains no
reference data and no personal names.

Usage:  python tools/gen_export_template.py
"""
import json
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "ImportExample.xlsx"
OUT = ROOT / "ExportTemplate.gs"


def main() -> None:
    wb = openpyxl.load_workbook(SRC, read_only=True)
    sheet_name = wb.sheetnames[0]
    ws = wb[sheet_name]
    headers = [ws.cell(row=1, column=c).value or "" for c in range(1, 10)]
    wb.close()

    js = []
    js.append("/**\n")
    js.append(" * ExportTemplate.gs - GENERATED from ImportExample.xlsx. Do not edit by hand.\n")
    js.append(" * Update path: edit ImportExample.xlsx, then run:  python tools/gen_export_template.py\n")
    js.append(" *\n")
    js.append(" * Only the import-format header row is embedded - no reference data or names.\n")
    js.append(" */\n\n")
    js.append("var EXPORT_SHEET1_NAME = %s;\n" % json.dumps(sheet_name, ensure_ascii=False))
    js.append("\n/* Verbatim header row of the export sheet (9 columns) */\n")
    js.append("var EXPORT_HEADERS = %s;\n" % json.dumps(headers, ensure_ascii=False))

    OUT.write_text("".join(js), encoding="utf-8")
    print("Wrote %s (%d bytes)" % (OUT.name, OUT.stat().st_size))


if __name__ == "__main__":
    main()
