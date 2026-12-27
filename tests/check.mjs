import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {createSheetstride} from '../web/sheetstride.mjs'
const lib=await createSheetstride(await readFile(new URL('../web/sheetstride.wasm',import.meta.url)))
const input="Name\tUnits\tCode\nT\u00e9 & <x>\t-2.5\t0012\n=1+2\t42\tA"
const file=lib.write(input)
assert.deepEqual(file,lib.write(input))
assert.equal(String.fromCharCode(...file.slice(0,2)),'PK')
for(const bad of ['',...["A\ta\n1\t2","X\tY\n1","a","\tx\n1\t2"]])assert.throws(()=>lib.write(bad))
if(process.argv[2])await writeFile(process.argv[2],file)
console.log('Determinism, signature and rejection tests passed',file.length)
