import sys
from openpyxl import load_workbook
sheet=load_workbook(sys.argv[1]).active
assert sheet.tables['DataTable'].ref == 'A1:E3'
assert sheet.freeze_panes=='A2'
assert sheet['A2'].value=='East' and sheet['C3'].value==-3

from io import BytesIO
from pathlib import Path
import json
import subprocess

def render(payload):
    root = Path(__file__).resolve().parents[1]
    script = """
    import {run} from './tools/report.mjs'
    import {readFileSync} from 'node:fs'
    process.stdout.write(run(JSON.parse(readFileSync(0,'utf8'))))
    """
    return BytesIO(subprocess.check_output(['node', '--input-type=module', '-e', script],
                                            cwd=root, input=json.dumps(payload).encode()))


typed = load_workbook(render({
    'types': {'account': 'text', 'units': 'integer', 'price': 'decimal'},
    'groups': [{'account': '12345', 'units': 12, 'price': '3.25'},
               {'price': None, 'units': -1, 'account': '00123'}]
})).active
assert list(typed.values)[0] == ('account', 'units', 'price')
assert typed['A2'].value == '12345' and typed['A2'].data_type == 's'
assert typed['A3'].value == '00123' and typed['B3'].value == -1
assert typed['B2'].data_type == typed['C2'].data_type == 'n'
assert typed['C2'].value == 3.25 and typed['C3'].value in ('', None)
