import assert from 'node:assert/strict'
import {load} from '@bloodstride-labs/sheetstride'
const api=await load()
assert.equal(api.write('SKU\tQty\n001\t2')[0],80)
import {run} from '@bloodstride-labs/sheetstride/workflow'
assert.equal(typeof run,'function')
