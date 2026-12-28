import sys
from openpyxl import load_workbook
sheet=load_workbook(sys.argv[1]).active
assert sheet.tables['DataTable'].ref == 'A1:E3'
assert sheet.freeze_panes=='A2'
assert sheet['A2'].value=='East' and sheet['C3'].value==-3
