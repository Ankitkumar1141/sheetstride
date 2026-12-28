import {readFile,writeFile,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createSheetstride} from '../web/sheetstride.mjs'
const api=await createSheetstride(await readFile(new URL('../web/sheetstride.wasm',import.meta.url)))

export function run(input){
  const rows=Array.isArray(input)?input:input?.groups
  const record=r=>r!==null&&typeof r==='object'&&!Array.isArray(r)
  if(!Array.isArray(rows)||!rows.length||!record(rows[0])||rows.length>10000)
    throw TypeError('Expected 1 to 10000 records or a grouped report')
  const keys=Object.keys(rows[0])
  if(keys.length<1||keys.length>26)throw RangeError('Expected 1 to 26 columns')
  function cell(x,row){
    if(x===null)return ''
    if(!['string','number','boolean'].includes(typeof x)||!String(x).isWellFormed()||
      (typeof x==='number'&&(!Number.isFinite(x)||(Number.isInteger(x)&&!Number.isSafeInteger(x))))||
      /[\u0000-\u001f]/.test(String(x)))throw TypeError('Invalid cell in row '+row)
    return String(x)
  }
  if(keys.some(k=>!k.trim()||k!==k.trimEnd()||k!==k.trimStart()))throw Error('Use nonempty trimmed column names')
  const header=keys.map(k=>cell(k,0))
  const data=rows.map((row,i)=>{
    if(!record(row)||Object.keys(row).length!==keys.length||!keys.every(k=>Object.hasOwn(row,k)))
      throw Error('Columns differ in row '+(i+1))
    return keys.map(k=>cell(row[k],i+1))
  })
  return api.write([header,...data].map(row=>row.join('\t')).join('\n'))
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [source,...options]=process.argv.slice(2)
    if(!source)throw Error('Usage: node tools/report.mjs INPUT report.xlsx')
    const info=await stat(source)
    if(!info.isFile()||info.size>8*1024*1024)throw Error('Expected a regular file within the size limit')
    const raw=await readFile(source)
    if(raw.length>8*1024*1024)throw Error('File grew beyond the size limit')
    const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw))
    if(options.length!==1)throw Error('Supply one new output filename')
    await writeFile(options[0],run(input),{flag:'wx'})
  }catch(error){
    console.error(error.message)
    process.exitCode=1
  }
}
