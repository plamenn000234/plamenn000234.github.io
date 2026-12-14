"""Free kitchen templates for toquebook.app/templates/ (PR plan 14.12.2026, item 3).

Writes Excel (openpyxl) and PDF (reportlab) files plus templates.json into tools/site-data/templates/.
The files are committed; the site build only copies them. Run again after changing this script:
    python3 tools/make_templates.py
"""
import json, os, re
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site-data", "templates")
ALLERGENS = ["Gluten", "Crustaceans", "Eggs", "Fish", "Peanuts", "Soy", "Milk", "Nuts", "Celery", "Mustard", "Sesame", "Sulphites", "Lupin", "Molluscs"]
FOOT = "Free template from toquebook.app · 8,700+ tech cards in grams and a free kitchen app"
INK, LINE, HEAD = "1F2328", "B8BEC6", "E9ECEF"
thin = Side(style="thin", color=LINE)
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
HFILL = PatternFill("solid", fgColor=HEAD)
B = Font(bold=True, color=INK)


def sheet_head(ws, title, sub, width):
    ws["A1"] = title; ws["A1"].font = Font(bold=True, size=16, color=INK)
    ws["A2"] = sub; ws["A2"].font = Font(italic=True, size=9, color="57606A")
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=width)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=width)
    ws.sheet_view.showGridLines = False


def table(ws, row, headers, n, widths):
    for i, h in enumerate(headers, 1):
        c = ws.cell(row=row, column=i, value=h); c.font = B; c.fill = HFILL; c.border = BOX
        c.alignment = Alignment(wrap_text=True, vertical="center", horizontal="center")
        ws.column_dimensions[get_column_letter(i)].width = widths[i - 1]
    for r in range(row + 1, row + 1 + n):
        for i in range(1, len(headers) + 1): ws.cell(row=r, column=i).border = BOX
    ws.row_dimensions[row].height = 30


def foot(ws, row, width):
    ws.cell(row=row, column=1, value=FOOT).font = Font(size=8, color="57606A")
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=width)


def xl_tech_card():
    wb = Workbook(); ws = wb.active; ws.title = "Tech card"
    sheet_head(ws, "Tech card", "Fill the blue cells. Set 'Portions needed' and the last column scales every ingredient.", 7)
    fields = [("Dish", ""), ("Section / station", ""), ("Recipe yields (portions)", 10), ("Portion weight (g)", ""), ("Portions needed", 10)]
    blue = PatternFill("solid", fgColor="DDF4FF")
    for i, (k, v) in enumerate(fields):
        ws.cell(row=4 + i, column=1, value=k).font = B
        c = ws.cell(row=4 + i, column=2, value=v); c.fill = blue; c.border = BOX
        ws.merge_cells(start_row=4 + i, start_column=2, end_row=4 + i, end_column=4)
    ws.cell(row=8, column=6, value="Scale factor").font = B
    ws["G8"] = "=IFERROR(B8/B6,1)"; ws["G8"].number_format = "0.00"; ws["G8"].border = BOX
    r0 = 10
    table(ws, r0, ["Ingredient", "Gross (as bought) g", "Net g", "Yield %", "Allergens", "Notes", "Scaled net g"], 20, [34, 14, 12, 10, 16, 22, 14])
    for r in range(r0 + 1, r0 + 21):
        ws.cell(row=r, column=4, value=f'=IFERROR(C{r}/B{r},"")').number_format = "0%"
        ws.cell(row=r, column=7, value=f'=IF(C{r}="","",ROUND(C{r}*$G$8,0))')
    t = r0 + 21
    ws.cell(row=t, column=1, value="Total").font = B
    ws.cell(row=t, column=2, value=f"=SUM(B{r0 + 1}:B{t - 1})"); ws.cell(row=t, column=3, value=f"=SUM(C{r0 + 1}:C{t - 1})"); ws.cell(row=t, column=7, value=f"=SUM(G{r0 + 1}:G{t - 1})")
    m = t + 2
    ws.cell(row=m, column=1, value="Method (numbered steps with temperatures and times)").font = B
    table(ws, m + 1, ["Step", "What to do", "", "", "Temperature °C", "Time", "Check"], 10, [34, 14, 12, 10, 16, 22, 14])
    for i in range(10):
        ws.cell(row=m + 2 + i, column=1, value=i + 1)
        ws.merge_cells(start_row=m + 2 + i, start_column=2, end_row=m + 2 + i, end_column=4)
    s = m + 13
    for i, k in enumerate(["Critical control point (core temperature, cooling)", "Storage (temperature and shelf life)", "Plating / to serve", "Allergens (of the 14 EU)"]):
        ws.cell(row=s + i, column=1, value=k).font = B
        ws.merge_cells(start_row=s + i, start_column=2, end_row=s + i, end_column=7)
        for c in range(2, 8): ws.cell(row=s + i, column=c).border = BOX
    foot(ws, s + 6, 7)
    ws.page_setup.orientation = "portrait"; ws.page_setup.fitToWidth = 1; ws.sheet_properties.pageSetUpPr.fitToPage = True
    wb.save(os.path.join(OUT, "toquebook-tech-card-template.xlsx"))


def xl_food_cost():
    wb = Workbook(); ws = wb.active; ws.title = "Food cost"
    sheet_head(ws, "Food cost calculator", "Fill ingredients, quantities and prices. The sheet gives the cost per portion and the menu price for your target food cost.", 6)
    blue = PatternFill("solid", fgColor="DDF4FF")
    for i, (k, v) in enumerate([("Dish", ""), ("Portions the recipe makes", 10), ("Target food cost %", 0.3), ("VAT %", 0.2)]):
        ws.cell(row=4 + i, column=1, value=k).font = B
        c = ws.cell(row=4 + i, column=2, value=v); c.fill = blue; c.border = BOX
        if isinstance(v, float): c.number_format = "0%"
    r0 = 9
    table(ws, r0, ["Ingredient", "Quantity (g or ml)", "Price per kg or L", "Yield %", "Cost", "Notes"], 20, [32, 16, 16, 10, 12, 24])
    for r in range(r0 + 1, r0 + 21):
        ws.cell(row=r, column=4, value=1).number_format = "0%"
        ws.cell(row=r, column=5, value=f'=IF(B{r}="","",B{r}/1000*C{r}/IF(D{r}>0,D{r},1))').number_format = "0.00"
    t = r0 + 22
    rows = [("Recipe cost", f"=SUM(E{r0 + 1}:E{r0 + 20})"), ("Cost per portion", f"=IFERROR(B{t}/B5,0)"), ("Menu price without VAT", f"=IFERROR(B{t + 1}/B6,0)"), ("Menu price with VAT", f"=B{t + 2}*(1+B7)"), ("Gross profit per portion", f"=B{t + 2}-B{t + 1}")]
    for i, (k, f) in enumerate(rows):
        ws.cell(row=t + i, column=1, value=k).font = B
        c = ws.cell(row=t + i, column=2, value=f); c.number_format = "0.00"; c.border = BOX; c.font = B
    ws.cell(row=t + 6, column=1, value="Yield %: use it for ingredients you buy whole and trim (e.g. carrots 85 %, whole salmon to skinless fillet 60 %).").font = Font(size=9, color="57606A")
    foot(ws, t + 8, 6)
    wb.save(os.path.join(OUT, "toquebook-food-cost-calculator.xlsx"))


def xl_log(fname, title, sub, headers, widths, n, landscape_=True):
    wb = Workbook(); ws = wb.active; ws.title = re.sub(r"[:\\/?*\[\]]", "", title)[:30]
    sheet_head(ws, title, sub, len(headers))
    table(ws, 4, headers, n, widths)
    foot(ws, 4 + n + 2, len(headers))
    ws.page_setup.orientation = "landscape" if landscape_ else "portrait"; ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.page_setup.fitToWidth = 1
    return wb, ws


def xl_temperature():
    heads = ["Day", "Fridge 1 AM °C", "Fridge 1 PM °C", "Fridge 2 AM °C", "Fridge 2 PM °C", "Freezer AM °C", "Freezer PM °C", "Initials", "Action if out of range"]
    wb, ws = xl_log("t", "Fridge and freezer temperature log", "Fridges 0 to 5 °C, freezers -18 °C or colder. Record twice a day. Out of range: move the food, call maintenance, write what you did.", heads, [7, 13, 13, 13, 13, 13, 13, 10, 34], 31)
    for d in range(31): ws.cell(row=5 + d, column=1, value=d + 1)
    wb.save(os.path.join(OUT, "toquebook-fridge-freezer-temperature-log.xlsx"))


def xl_cooling():
    heads = ["Date", "Food and batch", "Cooking end time", "Core °C at start", "Time in chiller", "Core °C at 90 min", "Below 10 °C? (Y/N)", "Into fridge at", "Initials", "Action"]
    wb, ws = xl_log("c", "Cooling log", "Cool cooked food below 10 °C within 90 minutes, then store at 0 to 5 °C. If it is not below 10 °C at 90 minutes, record the action.", heads, [10, 28, 12, 12, 12, 12, 12, 12, 10, 26], 25)
    dv = DataValidation(type="list", formula1='"Y,N"', allow_blank=True); ws.add_data_validation(dv); dv.add("G5:G29")
    wb.save(os.path.join(OUT, "toquebook-cooling-log.xlsx"))


def xl_allergens():
    heads = ["Dish"] + ALLERGENS + ["Checked by / date"]
    wb, ws = xl_log("a", "Allergen matrix: the 14 EU allergens", "Mark X where the dish contains the allergen. Check product labels whenever a supplier or recipe changes.", heads, [30] + [7] * 14 + [16], 30)
    for i in range(2, 16): ws.cell(row=4, column=i).alignment = Alignment(text_rotation=90, horizontal="center", vertical="bottom")
    ws.row_dimensions[4].height = 90
    dv = DataValidation(type="list", formula1='"X,May contain"', allow_blank=True); ws.add_data_validation(dv); dv.add("B5:O34")
    wb.save(os.path.join(OUT, "toquebook-allergen-matrix.xlsx"))


def xl_order():
    heads = ["Product", "Section", "Unit", "Par level", "On hand", "To order", "Supplier", "Price per unit", "Line total"]
    wb, ws = xl_log("o", "Order sheet", "Count what is on hand; 'To order' fills itself from the par level. Sections: meat, fish, dairy, vegetables, dry store, frozen.", heads, [30, 14, 8, 10, 10, 10, 18, 12, 12], 40, False)
    for r in range(5, 45):
        ws.cell(row=r, column=6, value=f'=IF(D{r}="","",MAX(0,D{r}-E{r}))')
        ws.cell(row=r, column=9, value=f'=IF(OR(F{r}="",H{r}=""),"",F{r}*H{r})').number_format = "0.00"
    ws.cell(row=45, column=8, value="Total").font = B
    ws.cell(row=45, column=9, value="=SUM(I5:I44)").number_format = "0.00"
    dv = DataValidation(type="list", formula1='"Meat,Fish,Dairy & eggs,Vegetables & fruit,Herbs,Dry store,Frozen,Drinks"', allow_blank=True); ws.add_data_validation(dv); dv.add("B5:B44")
    wb.save(os.path.join(OUT, "toquebook-order-sheet.xlsx"))


# ---------- PDF: print and pin on the wall ----------
def pdf_grid(fname, title, sub, headers, widths, n, first_col=None, rot=False, size=landscape(A4)):
    W, H = size
    c = canvas.Canvas(os.path.join(OUT, fname), pagesize=size)
    c.setTitle(title); c.setAuthor("Toquebook"); c.setSubject(sub)
    x0, y = 12 * mm, H - 16 * mm
    c.setFont("Helvetica-Bold", 16); c.drawString(x0, y, title)
    c.setFont("Helvetica", 8.5); c.setFillColor(colors.HexColor("#57606A")); c.drawString(x0, y - 6 * mm, sub); c.setFillColor(colors.black)
    c.drawString(x0, y - 11 * mm, "Month: ____________    Kitchen / unit: ______________________")
    total = sum(widths); scale = (W - 24 * mm) / total
    ws_ = [w * scale for w in widths]
    hh = 26 * mm if rot else 10 * mm
    top = y - 15 * mm
    row_h = (top - hh - 14 * mm) / n
    c.setStrokeColor(colors.HexColor("#" + LINE)); c.setLineWidth(.6)
    x = x0
    for w, h in zip(ws_, headers):
        c.setFillColor(colors.HexColor("#" + HEAD)); c.rect(x, top - hh, w, hh, stroke=1, fill=1); c.setFillColor(colors.black)
        c.setFont("Helvetica-Bold", 7.5)
        if rot and h != headers[0] and h != headers[-1]:
            c.saveState(); c.translate(x + w / 2 + 2.5, top - hh + 2 * mm); c.rotate(90); c.drawString(0, 0, h); c.restoreState()
        else:
            words, line, ly = h.split(), "", top - 4 * mm
            for wd in words:
                if c.stringWidth(line + " " + wd, "Helvetica-Bold", 7.5) > w - 3 and line:
                    c.drawCentredString(x + w / 2, ly, line); ly -= 3.2 * mm; line = wd
                else: line = (line + " " + wd).strip()
            c.drawCentredString(x + w / 2, ly, line)
        x += w
    for i in range(n):
        x, yy = x0, top - hh - (i + 1) * row_h
        for j, w in enumerate(ws_):
            c.rect(x, yy, w, row_h, stroke=1, fill=0)
            if j == 0 and first_col: c.setFont("Helvetica", 8); c.drawCentredString(x + w / 2, yy + row_h / 2 - 1.2 * mm, str(first_col(i)))
            x += w
    c.setFont("Helvetica", 7.5); c.setFillColor(colors.HexColor("#57606A")); c.drawString(x0, 7 * mm, FOOT)
    c.save()


def pdf_tech_card():
    W, H = A4
    c = canvas.Canvas(os.path.join(OUT, "toquebook-tech-card-template.pdf"), pagesize=A4)
    c.setTitle("Tech card template"); c.setAuthor("Toquebook")
    x0, y = 14 * mm, H - 18 * mm
    c.setFont("Helvetica-Bold", 18); c.drawString(x0, y, "Tech card")
    c.setFont("Helvetica", 9)
    y -= 10 * mm
    for k in ("Dish", "Section / station", "Yield (portions)                    Portion weight (g)                    Date / version"):
        c.drawString(x0, y, k + ":"); c.line(x0 + c.stringWidth(k + ": ", "Helvetica", 9), y - 1, W - 14 * mm, y - 1); y -= 8 * mm
    cols = [("Ingredient", 70), ("Gross g", 22), ("Net g", 22), ("Yield %", 18), ("Allergens", 50)]
    y -= 2 * mm
    c.setStrokeColor(colors.HexColor("#" + LINE))
    def grid(y, cols, n, rh):
        x = x0
        for name, w in cols:
            c.setFillColor(colors.HexColor("#" + HEAD)); c.rect(x, y - 7 * mm, w * mm, 7 * mm, fill=1, stroke=1); c.setFillColor(colors.black)
            c.setFont("Helvetica-Bold", 8); c.drawCentredString(x + w * mm / 2, y - 4.8 * mm, name); x += w * mm
        for i in range(n):
            x = x0
            for name, w in cols: c.rect(x, y - 7 * mm - (i + 1) * rh, w * mm, rh, stroke=1, fill=0); x += w * mm
        return y - 7 * mm - n * rh
    y = grid(y, cols, 14, 7 * mm) - 6 * mm
    c.setFont("Helvetica-Bold", 10); c.drawString(x0, y, "Method"); y -= 2 * mm
    y = grid(y, [("#", 8), ("What to do", 112), ("°C", 20), ("Time", 22), ("Check", 20)], 9, 8 * mm) - 6 * mm
    c.setFont("Helvetica", 9)
    for k in ("Critical control point (core temperature, cooling)", "Storage (temperature, shelf life)", "Plating / to serve"):
        c.drawString(x0, y, k + ":"); c.line(x0, y - 6 * mm, W - 14 * mm, y - 6 * mm); y -= 12 * mm
    c.setFont("Helvetica", 7.5); c.setFillColor(colors.HexColor("#57606A")); c.drawString(x0, 8 * mm, FOOT)
    c.save()


TEMPLATES = [
    dict(slug="tech-card-template", h1="Tech card template (Excel and PDF)", files=["toquebook-tech-card-template.xlsx", "toquebook-tech-card-template.pdf"],
         title="Free tech card template: Excel with scaling, printable PDF | Toquebook",
         desc="A free professional tech card (technical recipe card) template: ingredients in gross and net grams, yield %, scaling to any number of portions, method with temperatures, CCP, storage and allergens.",
         lead="The kitchen standard for one dish: gross and net grams, yield, a scale factor that recalculates every ingredient, numbered method with temperatures, critical control point, storage and allergens.",
         inside=["Ingredient table with gross (as bought) and net grams, yield % and allergens", "Portions needed → every ingredient scales by itself", "Ten numbered method steps with temperature, time and a check column", "Critical control point, storage, plating and the 14 allergens"],
         columns=["Ingredient", "Gross g", "Net g", "Yield %", "Allergens", "Notes", "Scaled net g"],
         app_h="8,700+ tech cards already written", app_p="The free Toquebook app has 8,700+ cards written to this standard, and scales them for you."),
    dict(slug="food-cost-calculator", h1="Food cost calculator (Excel)", files=["toquebook-food-cost-calculator.xlsx"],
         title="Free food cost calculator for restaurants (Excel template) | Toquebook",
         desc="Free Excel food cost calculator: ingredient costs with yield, cost per portion, menu price from your target food cost % and VAT, gross profit per portion.",
         lead="Enter ingredients, quantities and prices: the sheet gives the cost per portion, the menu price for your target food cost percentage with and without VAT, and the gross profit.",
         inside=["20 ingredient lines with price per kg or litre and yield %", "Cost per portion from the number of portions", "Menu price from a target food cost % (default 30 %)", "Price with VAT and gross profit per portion"],
         columns=["Ingredient", "Quantity g/ml", "Price per kg/L", "Yield %", "Cost", "Notes"],
         app_h="Food cost on your phone", app_p="The free app has a food cost and menu price calculator next to every tech card."),
    dict(slug="fridge-freezer-temperature-log", h1="Fridge and freezer temperature log (PDF and Excel)", files=["toquebook-fridge-freezer-temperature-log.pdf", "toquebook-fridge-freezer-temperature-log.xlsx"],
         title="Free fridge and freezer temperature log sheet (PDF, Excel) | Toquebook",
         desc="Free printable HACCP temperature log for kitchen fridges and freezers: 31 days, AM and PM checks, initials and corrective action. Fridges 0 to 5 °C, freezers -18 °C.",
         lead="One sheet a month for two fridges and a freezer: morning and afternoon readings, initials and the action taken when a reading is out of range.",
         inside=["31 days, AM and PM readings", "Two fridges (0 to 5 °C) and one freezer (-18 °C or colder)", "Initials and corrective action columns", "Prints on one A4 page, landscape"],
         columns=["Day", "Fridge 1 AM", "Fridge 1 PM", "Fridge 2 AM", "Fridge 2 PM", "Freezer AM", "Freezer PM", "Initials", "Action"],
         app_h="Temperature logs without paper", app_p="The free app keeps temperature, cooling and delivery logs and prints a monthly PDF."),
    dict(slug="cooling-log", h1="Cooling log (PDF and Excel)", files=["toquebook-cooling-log.pdf", "toquebook-cooling-log.xlsx"],
         title="Free cooling log for cooked food (HACCP, PDF and Excel) | Toquebook",
         desc="Free printable cooling log: record cooked food cooling below 10 °C within 90 minutes, core temperatures, times, initials and corrective actions.",
         lead="Record every batch you cool: end of cooking, core temperature at the start and at 90 minutes, when it went into the fridge, and what you did if it was too slow.",
         inside=["Food and batch, cooking end time", "Core temperature at start and at 90 minutes", "Below 10 °C? Yes or no, time into the fridge", "Initials and corrective action"],
         columns=["Date", "Food and batch", "End time", "Core °C start", "In chiller", "Core °C 90 min", "Below 10 °C?", "Into fridge", "Initials", "Action"],
         app_h="Cooling checks with timers", app_p="In the free app every card's cooling step has a timer and the log fills itself."),
    dict(slug="allergen-matrix", h1="Allergen matrix: 14 EU allergens (Excel and PDF)", files=["toquebook-allergen-matrix.xlsx", "toquebook-allergen-matrix.pdf"],
         title="Free allergen matrix template: the 14 EU allergens (Excel, PDF) | Toquebook",
         desc="Free allergen matrix for restaurants and caterers: 30 dishes against the 14 EU allergens, with a drop-down for 'contains' and 'may contain'. Excel and printable PDF.",
         lead="Your whole menu against the 14 allergens the EU and UK require you to declare, on one sheet for the pass and front of house.",
         inside=["30 dish rows × 14 allergens", "Drop-down: X or May contain", "Checked by and date", "Prints on one A4 page, landscape"],
         columns=["Dish"] + ALLERGENS,
         app_h="Allergens on every card", app_p="Every Toquebook card lists its allergens, and the free app makes an allergen matrix with a QR code for guests."),
    dict(slug="order-sheet", h1="Kitchen order sheet with par levels (Excel)", files=["toquebook-order-sheet.xlsx"],
         title="Free kitchen order sheet with par levels (Excel template) | Toquebook",
         desc="Free Excel order sheet for kitchens: products by section, par level, on hand, quantity to order calculated automatically, supplier and totals.",
         lead="Count the stock, and the sheet tells you what to order up to your par levels, by section and supplier, with the order total.",
         inside=["40 product lines with a section drop-down", "Par level − on hand = to order, automatically", "Supplier, price per unit and line totals", "Order total"],
         columns=["Product", "Section", "Unit", "Par", "On hand", "To order", "Supplier", "Price", "Total"],
         app_h="Order lists from your menu", app_p="The free app builds the order list for a whole menu and guest count, with trim losses, by section."),
]


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    xl_tech_card(); xl_food_cost(); xl_temperature(); xl_cooling(); xl_allergens(); xl_order()
    pdf_tech_card()
    pdf_grid("toquebook-fridge-freezer-temperature-log.pdf", "Fridge and freezer temperature log", "Fridges 0 to 5 °C, freezers -18 °C or colder. Record twice a day; out of range: move the food, call maintenance, write the action.",
             ["Day", "Fridge 1 AM °C", "Fridge 1 PM °C", "Fridge 2 AM °C", "Fridge 2 PM °C", "Freezer AM °C", "Freezer PM °C", "Initials", "Action if out of range"], [8, 14, 14, 14, 14, 14, 14, 11, 50], 31, lambda i: i + 1)
    pdf_grid("toquebook-cooling-log.pdf", "Cooling log", "Cool cooked food below 10 °C within 90 minutes, then store at 0 to 5 °C.",
             ["Date", "Food and batch", "Cooking end time", "Core °C at start", "Time into chiller", "Core °C at 90 min", "Below 10 °C? Y/N", "Into fridge at", "Initials", "Action"], [14, 44, 16, 15, 16, 15, 14, 15, 12, 36], 20)
    pdf_grid("toquebook-allergen-matrix.pdf", "Allergen matrix: the 14 EU allergens", "Mark X where the dish contains the allergen. Check labels whenever a supplier or recipe changes.",
             ["Dish"] + ALLERGENS + ["Checked / date"], [52] + [9] * 14 + [24], 24, rot=True)
    json.dump([{k: v for k, v in T.items()} for T in TEMPLATES], open(os.path.join(OUT, "templates.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("templates:", sorted(os.listdir(OUT)))
