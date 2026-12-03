#!/usr/bin/env python3
"""Buat ulang js/data.js dari file Excel.

Pemakaian:
    pip install openpyxl
    python tools/build_data.py "Dasboard_tiket_Lhokseumawe_Binjai.xlsx"

Nama sheet dan rentang baca di bawah sama dengan yang dipakai dashboard asli.
"""
import json, sys, pathlib
import openpyxl

# kunci data : (nama sheet, jumlah baris dibaca, jumlah kolom dibaca)
SOURCES = {
    "tiket_net":     ("TIKET NET", 400, 5),
    "tiket_itsd":    ("ITSD TIKET FIXED", 200, 5),
    "tiket_bestfix": ("BESTFIX", 100, 5),
    "reaktivasi":    ("REAKTIVASI PRE POST", 300, 2),
    "tiket_mobile":  ("TIKET MOBILE ", 60, 5),   # nama sheet memang diakhiri spasi
    "tiket_orbit":   ("TIKET ORBIT", 200, 6),
    "byu":           ("BYU", 200, 2),
    "master_kip":    ("MASTER KIP", 2000, 4),
}

def main(xlsx):
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    data = {}
    for key, (sheet, nrows, ncols) in SOURCES.items():
        ws = wb[sheet]
        data[key] = [
            ["" if (v := ws.cell(r, c).value) is None else str(v) for c in range(1, ncols + 1)]
            for r in range(1, nrows + 1)
        ]
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    out = pathlib.Path(__file__).resolve().parent.parent / "js" / "data.js"
    out.write_text(
        "/* Data tertanam dari workbook Dasboard_tiket_Lhokseumawe_Binjai.xlsx (8 sheet) */\n"
        "window.__DATA__=" + js + ";\n"
        "window.getDataBindingValue=function(k){return Promise.resolve(JSON.stringify(window.__DATA__[k]));};\n",
        encoding="utf-8",
    )
    print("Selesai:", out)

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
