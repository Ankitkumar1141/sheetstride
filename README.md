# Sheetstride

Turn tab-separated rows into an Excel workbook with filters, frozen headers and typed numbers. The core is written in Blood. The native C API and the browser module use the same implementation.

[Live demo](https://bloodstride-labs.vercel.app/sheetstride) · [C header](sheetstride.h) · [Contribute](CONTRIBUTING.md) · [Discussions](https://github.com/Bloodstride-Labs/sheetstride/discussions)

**Try it offline** · [Create a XLSX file in memory](examples/first-run.mjs) · [Find an open starter task](https://github.com/Bloodstride-Labs/sheetstride/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee+-linked%3Apr+label%3A%22good+first+issue%22)

Build an inventory sheet with quantities and zero-padded bin codes. Pass a new filename to save it. From this checkout with Node.js 22+, run `node examples/first-run.mjs`. Expect `XLSX ready`.

**[Open the workbench · Design an Excel export](https://sheetstride-eta.vercel.app/workbench/)**

Choose the columns and sort order for a filtered Excel table. Preview the data and keep a JSON copy of your selection. Use a JSON array with consistent fields. Select fields by name, one per line. Use up to 26 columns. Short decimals become numbers. Leading-zero IDs remain text.

For a local preview, run `python -m http.server 8000 --bind 127.0.0.1 --directory web` from this checkout and open [the local workbench](http://127.0.0.1:8000/workbench/). Run `node tests/workbench.mjs` to exercise the sample and error cases.

## Export JSON records as a filterable Excel workbook

Convert a JSON array or grouped Bloodframe output into an XLSX table. The first record defines column order. Later records are aligned by name even when their properties arrive in a different order.

~~~sh
node tools/report.mjs examples/input.json report.xlsx
~~~

Run from the repository root with Node.js 22 or newer. The output path must be new. Existing files are never overwritten. The command accepts regular files up to 8 MiB. Provide 1–26 columns with the same keys on every row. Null becomes blank. Nested values, unsafe integer numbers, tabs and line breaks are rejected. Pass large identifiers as strings. The writer’s existing 1 MiB limit applies.

Import the named function `run` from `./tools/report.mjs` for programmatic use. See [the workflow tests](tests/workflow.mjs) for input and output examples.

## Quickstart

Use Node.js 22+ and the bundled WebAssembly module. No compiler is required for this example.

```sh
git clone https://github.com/Bloodstride-Labs/sheetstride.git
cd sheetstride
node tests/check.mjs
```

Save this as `example.mjs` in the checkout root and run `node example.mjs` from that directory. The file writers overwrite the example filename.

```js
import {readFile, writeFile} from 'node:fs/promises'
import {createSheetstride} from './web/sheetstride.mjs'
const lib = await createSheetstride(await readFile('./web/sheetstride.wasm'))
const file = lib.write("Item\tUnits\tPrice\nTea\t12\t4.50\nCoffee\t8\t7.25\nCocoa\t5\t6")
await writeFile('example.xlsx', file)
```

To run the demo locally, serve the web directory with `python -m http.server 8000 --bind 127.0.0.1 --directory web` and open <http://127.0.0.1:8000/>.

### Keep a customer ID distinct from a quantity

The writer infers the cell type from each TSV field. Leading zeros keep
`0012` as text, while the short decimal `12` becomes a number. This writes
`orders.xlsx` without adding a quote to the ID.

Save this as `check-example.mjs` at the repository root and run
`node check-example.mjs`.

```js
import {readFile, writeFile} from 'node:fs/promises'
import {createSheetstride} from './web/sheetstride.mjs'
const lib = await createSheetstride(await readFile('./web/sheetstride.wasm'))
const rows = ['Customer ID\tQuantity', '0012\t12']
await writeFile('orders.xlsx', lib.write(rows.join('\n')))
```

Verify the generated output from that directory with Python:

```python
from openpyxl import load_workbook
sheet = load_workbook('orders.xlsx').active
assert (sheet['A2'].value, sheet['A2'].data_type) == ('0012', 's')
assert (sheet['B2'].value, sheet['B2'].data_type) == (12, 'n')
```

## Input contract

One sheet named Data. The first row supplies 1 to 26 unique headers. Avoid leading and trailing spaces. Use up to 10,000 equal-width data rows. A cell holds at most 32,767 UTF-8 bytes. Header names are limited to 255 bytes and checked for ASCII case collisions.

### What gets written

This is a writer for new documents. It cannot open, modify or preserve existing files. The input must be nonempty and at most 1 MiB. Use LF or CRLF line endings. Invalid input throws before a download starts. The JavaScript adapter returns an owned Uint8Array.

The native export `ss_write` takes an input byte slice and a non-overlapping output byte slice. Pass zero output capacity to query the exact length. Allocate that many bytes and call again. Positive results are byte lengths, −1 means invalid input and −2 means insufficient output capacity. No trailing null is written. See [the C example](examples/basic.c).

Use a tab between fields. This is literal TSV with no quote syntax or embedded line breaks. Short decimal values become numbers. Text with leading zeros, dates, scientific notation, long identifiers and formula-like strings stays literal. Use distinct, simple header names. There is no formula engine or legacy XLS reader.

## Native build

Use Blood 0.0.25 with Clang 16+ and wasm-ld on PATH. The compiler is pre-alpha. On Windows use the Visual Studio C++ tools, Windows SDK and lld-link. Run from the checkout root.

```sh
cd native
blood check
blood lint
blood test
blood build sheetstride --emit cdylib --opt 3 --emit-header ../sheetstride.h -o ../sheetstride.so
blood build sheetstride --emit cdylib --opt 3 --target wasm32-unknown-unknown -o ../web/sheetstride.wasm
cd ..
clang -I. examples/basic.c ./sheetstride.so -o basic
LD_LIBRARY_PATH="$PWD" ./basic
node tests/check.mjs
```

On Windows use a .dll output and compile with `clang -I. examples/basic.c sheetstride.lib -o basic.exe`. Run `.\basic.exe`. The [verification workflow](.github/workflows/verify.yml) checks both targets.

[MIT license](LICENSE) · [Bloodstride Labs](https://bloodstride-labs.vercel.app/)

## Install a local release candidate

Use Node.js 22+ and npm. From this checkout run `npm pack --ignore-scripts`. In a separate project install the resulting file with `npm install --offline --ignore-scripts /path/to/package.tgz`, replacing the path with the printed tarball name. The package is marked private to prevent accidental publication. No registry release is implied.

~~~js
import {load} from '@bloodstride-labs/sheetstride'
const api = await load()
console.log(Object.keys(api))
~~~

The workflow subpath exports run for the file workflow. Use `python tests/package_check.py` for a clean offline installation and consumer check.

## Control Excel column types

Save this as `records.json` and run `node tools/report.mjs records.json result.xlsx` with a fresh output path.

```json
{
  "types": {"account":"text", "units":"integer", "price":"decimal"},
  "groups": [{"account":"12345", "units":2, "price":"4.50"}]
}
```

Choose auto (default), text, integer or decimal per header. Numeric modes accept ordinary signed base-ten values up to 15 characters including the optional minus sign and decimal point. Use null for blanks. Leading zeros, exponents and fractional units in integer mode fail with the one-based record number and column name. Pass IDs as strings to preserve digits. Native `ss_typed` takes codes 0–3 respectively, in header order. The original `ss_write` still infers types.

## Bundle summary and detail sheets

Pass `{"sheets":[{"name":"Summary","groups":[{"count":1}]},{"name":"Detail","groups":[{"id":"001"}]}]}` to the report command. Each sheet has independent headers, types, frozen header and table. For an empty dataset pass `"groups":[]` and a columns array of header names. Sheet names must be unique ignoring ASCII case and use 1–31 printable ASCII characters without Excel’s reserved punctuation. The limit is 32 sheets and 1 MiB of packed input. For direct use call api.workbook with an array of name, tab-delimited text and optional type codes. Existing single-table calls still require a data row.

## Split an export into worksheets by field

Pass `{"partition":{"by":"team","rowsPerSheet":500},"types":{"id":"text"},"groups":[{"team":"A/B","id":"001"}]}` to the report command. Each nonempty string value creates one or more numbered worksheets. An Index sheet maps the original value to each generated name and row count. The first input row defines column order throughout. Groups retain first appearance order and rows retain source order within each group. The exporter rejects schema drift, more than 31 data sheets or over 1 MiB packed input. It does not truncate oversized reports.

## Select and rename fields before export

```json
{
  "fields": [
    {"key":"id", "label":"Order"},
    {"key":"qty", "label":"Units", "optional":true}
  ],
  "groups": [{"id":"001", "qty":0, "internal":"omit"}, {"id":"002"}]
}
```

Supply this object to the report command. Only the named fields reach the table in the given order. A missing required property stops export with its one-based record number. Optional missing values become blank cells. Use distinct labels that are not integer indexes. For multi-sheet input specify fields on individual sheets. Use the output labels for types and partition.by. With an explicit field list the limit is 10,000 input records per projection.

## Export date and boolean columns

Use `{"types":{"day":"date","paid":"boolean"},"groups":[{"day":"2024-02-29","paid":false}]}` with the report command. Dates must be real Gregorian calendar dates from 1900 through 9999 in YYYY-MM-DD form. Booleans must be JSON true or false. Nulls remain blank. The native writer validates dates again and emits OOXML date cells and boolean cells. The low-level codes are 4 for dates and 5 for flags encoded as 0 or 1. Use text for dates when targeting older readers that do not support ISO date cells.

## Build a summary and grouped detail report

```json
{
  "groupBy":"area",
  "sum":"units",
  "groups":[{"area":"East","units":5},{"area":"West","units":null},{"area":"East","units":-5}]
}
```

Supply the object to the report command. The summary links each first-seen group to a numbered part, row count, non-null count and exact sum. East has a valid total of zero. West has no readings and a blank total. Use integer minor units for currency. Accepted amounts are safe integers, canonical signed decimal integer strings up to 30 digits or null. The summary always includes the requested group values and totals, even when a detail projection omits those fields. Summary totals are stored as text to retain every digit. Group values never become worksheet names. Up to 31 detail sheets are supported. Set types for detail columns as usual.

## Export a cross-tab report

Pass a pivot specification to the existing report command as part of the input JSON.

~~~json
{"groups":[{"region":"West","type":"Online","units":2},{"region":"East","type":"Store","units":0}],
 "pivot":{"row":"region","column":"type","value":"units","mode":"sum"}}
~~~

The output has one row per region, one column per type and a total on each axis. Order follows first appearance. A blank sum means no observed value. Zero is a measurement. Use count mode to count non-null observations. The browser adapter also exposes <code>api.pivot(groups, spec)</code> to inspect the table before export.

Provide up to 100,000 signed int32 or null observations, 500 row labels and 14 column labels. Use distinct nonnumeric column labels. Group is reserved for the row header and Total for margins. Existing document width and text limits still apply. In C, ss_pivot takes interleaved dense row and column IDs, amounts and validity bytes. Allocate a separate int64 output of 2 × (rows + 1) × (columns + 1) slots. Each row-major cell stores sum then count, including margin cells. Invalid shapes or indices return −1 before writing. Success returns 1.
