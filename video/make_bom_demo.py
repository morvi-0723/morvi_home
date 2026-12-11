"""Builds the AutoCAD + Excel BOM demo inputs (English).

office_shell.dxf : empty office floor (walls, doors, zone outlines + labels)
office_bom.xlsx  : furniture BOM the agent reads while drawing

Usage: python make_bom_demo.py [out_dir]
"""
import sys
from pathlib import Path

import ezdxf
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\jhlee\Videos\morvi_video\scenario")
OUT.mkdir(parents=True, exist_ok=True)

W, H, T = 18000, 12000, 200  # outer size and wall thickness (mm)

# zone name -> (x0, y0, x1, y1) inside the shell
ZONES = {
    "OPEN OFFICE": (200, 200, 11000, 7400),
    "MEETING ROOM": (11200, 6200, 17800, 11800),
    "LOUNGE": (200, 7600, 7200, 11800),
    "STORAGE / PRINT": (11200, 200, 17800, 6000),
    "CORRIDOR": (7400, 7600, 11000, 11800),
}

BOM = [
    # tag, item, W, D, qty, zone, notes
    ("D1", "Work desk", 1600, 800, 8, "OPEN OFFICE", "2 rows of 4, facing pairs"),
    ("C1", "Task chair", 600, 600, 8, "OPEN OFFICE", "1 per desk"),
    ("S1", "Storage cabinet", 900, 450, 4, "OPEN OFFICE", "Along south wall"),
    ("T1", "Meeting table", 2400, 1200, 1, "MEETING ROOM", "Centered"),
    ("C2", "Meeting chair", 550, 550, 8, "MEETING ROOM", "4 per long side"),
    ("TV1", "Display panel", 1500, 100, 1, "MEETING ROOM", "On east wall"),
    ("SF1", "3-seat sofa", 2100, 900, 2, "LOUNGE", "Facing each other"),
    ("CT1", "Coffee table", 1200, 600, 1, "LOUNGE", "Between sofas"),
    ("P1", "Printer / MFP", 1100, 700, 1, "STORAGE / PRINT", "Near door"),
    ("SH1", "Shelving unit", 1800, 450, 3, "STORAGE / PRINT", "Along north wall"),
]


def make_dxf():
    doc = ezdxf.new("R2018", setup=True)
    doc.units = ezdxf.units.MM
    for name, color in [("A-WALL", 7), ("A-DOOR", 3), ("A-ZONE", 8), ("A-ANNO", 2)]:
        doc.layers.add(name, color=color)
    msp = doc.modelspace()

    # outer walls: outer + inner outline
    msp.add_lwpolyline([(0, 0), (W, 0), (W, H), (0, H)], close=True, dxfattribs={"layer": "A-WALL"})
    msp.add_lwpolyline([(T, T), (W - T, T), (W - T, H - T), (T, H - T)], close=True, dxfattribs={"layer": "A-WALL"})

    # interior partitions as thin double lines (200 mm)
    def wall(x0, y0, x1, y1):
        msp.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True, dxfattribs={"layer": "A-WALL"})

    wall(11000, 200, 11200, 11800)   # east block divider
    wall(11200, 6000, 17800, 6200)   # meeting / storage
    wall(200, 7400, 7400, 7600)      # lounge south
    wall(7200, 7600, 7400, 11800)    # lounge east

    # door swings (arcs + leaf)
    def door(cx, cy, r, start, end, leaf):
        msp.add_arc((cx, cy), r, start, end, dxfattribs={"layer": "A-DOOR"})
        msp.add_line((cx, cy), leaf, dxfattribs={"layer": "A-DOOR"})

    door(1000, 0, 1000, 0, 90, (1000, 1000))            # main entrance
    door(11200, 9000, 900, 0, 90, (11200, 9900))        # meeting
    door(11200, 3000, 900, 0, 90, (11200, 3900))        # storage
    door(7400, 9500, 900, 90, 180, (7400, 10400))       # lounge

    for name, (x0, y0, x1, y1) in ZONES.items():
        msp.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True,
                           dxfattribs={"layer": "A-ZONE", "linetype": "DASHED"})
        msp.add_text(name, height=300, dxfattribs={"layer": "A-ANNO"}).set_placement(
            (x0 + 300, y1 - 600))

    msp.add_text("OFFICE FIT-OUT  -  LEVEL 3  (furniture per BOM)", height=400,
                 dxfattribs={"layer": "A-ANNO"}).set_placement((0, -1200))
    doc.saveas(OUT / "office_shell.dxf")


SPEC = {
    # tag: (manufacturer, model, finish, unit price, lead time wk, status)
    "D1": ("Northline", "Arc Desk 1600", "White oak / white", 420, 4, "Approved"),
    "C1": ("Ergoform", "Pivot Task Chair", "Graphite", 260, 6, "Approved"),
    "S1": ("Fileworks", "LateralFile 3-dr", "Traffic white", 310, 3, "Approved"),
    "T1": ("Holm & Co.", "Board Table 2400", "Natural oak", 1350, 8, "Pending"),
    "C2": ("Holm & Co.", "Meet Side Chair", "Dark grey mesh", 180, 8, "Pending"),
    "TV1": ("Vistra AV", "65\" UHD Panel", "Black", 1900, 2, "Approved"),
    "SF1": ("Lounge Lab", "Outline 3-seat", "Fiord blue", 1450, 10, "In review"),
    "CT1": ("Lounge Lab", "Slab Table XL", "Black", 380, 5, "Approved"),
    "P1": ("Printwell", "MF-C3900", "White", 2600, 3, "Approved"),
    "SH1": ("Northline", "Rack Shelf 1800", "Ash / white", 240, 4, "Approved"),
}

NAVY, INK, MUTED, LINE = "16263D", "1F2937", "6B7280", "D5DAE1"


def make_xlsx():
    from openpyxl.chart import BarChart, Reference
    from openpyxl.formatting.rule import CellIsRule, DataBarRule
    from openpyxl.worksheet.table import Table, TableStyleInfo

    wb = Workbook()
    ws = wb.active
    ws.title = "Furniture BOM"
    ws.sheet_view.showGridLines = False
    ws.sheet_properties.tabColor = NAVY
    thin = Side(style="thin", color=LINE)
    box = Border(top=thin, bottom=thin, left=thin, right=thin)
    label = Font(size=9, color=MUTED)
    value = Font(size=10, bold=True, color=INK)

    # banner
    ws.merge_cells("A1:N1")
    ws.row_dimensions[1].height = 34
    ws["A1"] = "  NORTHWIND PROPERTIES  ·  Office Fit-out, Level 3  ·  Furniture & Equipment Schedule (BOM)"
    ws["A1"].font = Font(bold=True, size=15, color="FFFFFF")
    ws["A1"].fill = PatternFill("solid", fgColor=NAVY)
    ws["A1"].alignment = Alignment(vertical="center")
    ws.merge_cells("A2:N2")
    ws["A2"] = "  Issued for layout  ·  All dimensions in millimetres  ·  Place items on the layer listed, inside the zone listed"
    ws["A2"].font = Font(italic=True, size=9, color="FFFFFF")
    ws["A2"].fill = PatternFill("solid", fgColor="2E4A6E")

    # project info block
    info = [("Project", "NW-2026-031"), ("Client", "Northwind Properties"), ("Drawing", "A-301 Furniture Plan"),
            ("Revision", "B · 2026-12-10"), ("Prepared by", "Interiors team"), ("Floor area", "216 m²")]
    for k, (lab, val) in enumerate(info):
        col = 1 + (k % 3) * 4
        row = 4 + k // 3 * 2
        ws.cell(row, col, lab.upper()).font = label
        ws.cell(row + 1, col, val).font = value

    # KPI tiles (filled after the table rows are known)
    r0 = 9
    cols = ["Tag", "Item", "Manufacturer", "Model", "Finish", "Width\n(mm)", "Depth\n(mm)", "Qty",
            "Zone", "Layer", "Unit price\n($)", "Line total\n($)", "Lead time\n(wk)", "Status"]
    last = r0 + len(BOM)
    for i, (tag, item, w, d, q, zone, _note) in enumerate(BOM):
        r = r0 + 1 + i
        mfr, model, finish, price, lead, status = SPEC[tag]
        layer = "F-EQPM" if tag in ("TV1", "P1") else "F-FURN"
        row = [tag, item, mfr, model, finish, w, d, q, zone, layer, price, f"=H{r}*K{r}", lead, status]
        for c, v in enumerate(row, 1):
            cell = ws.cell(r, c, v)
            cell.border = box
            cell.font = Font(size=10, color=INK, bold=(c == 1))
            cell.alignment = Alignment(vertical="center", horizontal="center" if c in (1, 6, 7, 8, 10, 13, 14) else None)
            if c in (11, 12):
                cell.number_format = '"$"#,##0'
            if c in (6, 7):
                cell.number_format = "#,##0"
        ws.row_dimensions[r].height = 20
    for c, name in enumerate(cols, 1):
        cell = ws.cell(r0, c, name)
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[r0].height = 32
    tab = Table(displayName="BOM", ref=f"A{r0}:N{last}")
    tab.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
    ws.add_table(tab)

    # totals row
    t = last + 1
    ws.cell(t, 7, "TOTAL").font = Font(bold=True, color=NAVY)
    for c, f in ((8, f"=SUM(H{r0+1}:H{last})"), (12, f"=SUM(L{r0+1}:L{last})")):
        cell = ws.cell(t, c, f)
        cell.font = Font(bold=True, color=NAVY)
        cell.number_format = '"$"#,##0' if c == 12 else "0"
    for c in range(1, 15):
        ws.cell(t, c).border = Border(top=Side(style="medium", color=NAVY), bottom=Side(style="double", color=NAVY))

    # conditional formats: status chips, lead-time data bars
    rng = f"N{r0+1}:N{last}"
    for txt, bg, fg in (("Approved", "DCFCE7", "166534"), ("Pending", "FEF3C7", "92400E"), ("In review", "DBEAFE", "1E40AF")):
        ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=[f'"{txt}"'],
                                                      fill=PatternFill("solid", fgColor=bg), font=Font(color=fg, bold=True)))
    ws.conditional_formatting.add(f"M{r0+1}:M{last}", DataBarRule(start_type="num", start_value=0, end_type="max",
                                                                  color="F59E0B", showValue=True))
    ws.conditional_formatting.add(f"L{r0+1}:L{last}", DataBarRule(start_type="num", start_value=0, end_type="max",
                                                                  color="60A5FA", showValue=True))

    # KPI tiles at the right of the info block
    kpis = [("LINE ITEMS", f"=COUNTA(A{r0+1}:A{last})", "0"), ("PIECES", f"=H{t}", "0"),
            ("BUDGET", f"=L{t}", '"$"#,##0'), ("MAX LEAD", f"=MAX(M{r0+1}:M{last})&\" wk\"", "@")]
    for k, (lab, f, fmt) in enumerate(kpis):
        col = 11 + (k % 2) * 2
        row = 4 + (k // 2) * 2
        a = ws.cell(row, col, lab)
        a.font = Font(size=8, bold=True, color="FFFFFF")
        b = ws.cell(row + 1, col, f)
        b.font = Font(size=13, bold=True, color="FFFFFF")
        b.number_format = fmt
        for cc in (a, b):
            cc.fill = PatternFill("solid", fgColor="2563EB" if k % 2 == 0 else NAVY)
            cc.alignment = Alignment(horizontal="center", vertical="center")
        ws.merge_cells(start_row=row, start_column=col, end_row=row, end_column=col + 1)
        ws.merge_cells(start_row=row + 1, start_column=col, end_row=row + 1, end_column=col + 1)

    for c, wdt in enumerate([6, 17, 14, 20, 17, 8, 8, 6, 17, 9, 11, 12, 10, 11], 1):
        ws.column_dimensions[get_column_letter(c)].width = wdt
    ws.freeze_panes = f"C{r0+1}"
    ws.cell(t + 2, 1, "Notes: dimensions are overall W × D in plan. Chairs are drawn at seat footprint. "
                      "Equipment (TV1, P1) goes on F-EQPM.").font = Font(italic=True, size=9, color=MUTED)

    # zone summary + chart
    s = wb.create_sheet("Summary by Zone")
    s.sheet_view.showGridLines = False
    s.sheet_properties.tabColor = "2563EB"
    s["A1"] = "Budget and pieces by zone"
    s["A1"].font = Font(bold=True, size=14, color=NAVY)
    s.append([])
    s.append(["Zone", "Line items", "Pieces", "Budget ($)", "Area (m²)"])
    for zone, (x0, y0, x1, y1) in ZONES.items():
        if zone == "CORRIDOR":
            continue
        rows = [b for b in BOM if b[5] == zone]
        s.append([zone, len(rows), sum(b[4] for b in rows),
                  sum(b[4] * SPEC[b[0]][3] for b in rows), round((x1 - x0) * (y1 - y0) / 1e6, 1)])
    n = s.max_row
    for c in range(1, 6):
        s.cell(3, c).font = Font(bold=True, color="FFFFFF")
        s.cell(3, c).fill = PatternFill("solid", fgColor=NAVY)
        s.column_dimensions[get_column_letter(c)].width = 18
        for r in range(4, n + 1):
            s.cell(r, c).border = box
            if c == 4:
                s.cell(r, c).number_format = '"$"#,##0'
    ch = BarChart()
    ch.type = "bar"
    ch.style = 10
    ch.title = "Budget by zone"
    ch.y_axis.title = "$"
    ch.add_data(Reference(s, min_col=4, min_row=3, max_row=n), titles_from_data=True)
    ch.set_categories(Reference(s, min_col=1, min_row=4, max_row=n))
    ch.height, ch.width = 7.5, 16
    ch.legend = None
    s.add_chart(ch, "A10")

    z = wb.create_sheet("Zones")
    z.sheet_properties.tabColor = "64748B"
    z.append(["Zone", "X min", "Y min", "X max", "Y max"])
    for name, b in ZONES.items():
        z.append([name, *b])
    for c in "ABCDE":
        z.column_dimensions[c].width = 16
        z[f"{c}1"].font = Font(bold=True)

    rv = wb.create_sheet("Revisions")
    rv.sheet_properties.tabColor = "94A3B8"
    for row in (["Rev", "Date", "Description", "By"],
                ["A", "2026-11-28", "First issue for client review", "JL"],
                ["B", "2026-12-10", "Meeting chairs 6 → 8, sofa finish changed", "JL"]):
        rv.append(row)
    for c, wdt in zip("ABCD", (6, 12, 44, 6)):
        rv.column_dimensions[c].width = wdt
        rv[f"{c}1"].font = Font(bold=True)

    wb.active = 0
    wb.save(OUT / "office_bom.xlsx")


if __name__ == "__main__":
    make_dxf()
    make_xlsx()
    print("wrote", OUT / "office_shell.dxf", OUT / "office_bom.xlsx")
