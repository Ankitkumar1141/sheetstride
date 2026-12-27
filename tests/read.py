import sys
from openpyxl import load_workbook
sheet = load_workbook(sys.argv[1]).active
assert sheet.tables['DataTable'].ref == 'A1:C3'
assert sheet.tables['DataTable'].autoFilter.ref == 'A1:C3'
assert sheet.freeze_panes == 'A2'
assert sheet['A2'].value == 'Té & <x>' and sheet['B2'].value == -2.5
assert sheet['A3'].value == '=1+2' and sheet['A3'].data_type == 's'
assert sheet['C2'].value == '0012'
print("Independent reader passed")
