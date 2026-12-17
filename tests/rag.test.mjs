import test from 'node:test'
import assert from 'node:assert/strict'
import {ask,parse} from '../site/rag.mjs'
const docs=parse('# Checkout\n## Refunds\nRefunds take seven days.\n## Export\nExport a CSV.')
test('grounds the answer with the correct section',()=>{
 const r=ask(docs,'How long do refunds take?')
 assert.equal(r.sources[0].heading,'Refunds')
 assert.match(r.answer,/seven days/)
})
test('abstains for missing evidence',()=>assert.deepEqual(ask(docs,'lunar orbit').sources,[]))
test('Markdown is treated as text',()=>assert.match(parse('# Test\n<script>hi</script>')[0].text,/script/))
import {generate} from '../site/rag.mjs'
test('generation only sends matched evidence and requires valid citations',async()=>{
 const {sources}=ask(docs,'refunds')
 const stub=answer=>async(_,options)=>{
   assert.doesNotMatch(options.body,/CSV/)
   return Response.json({answer})
 }
 assert.equal(await generate('refunds',sources,stub('One week [1]')),'One week [1]')
 await assert.rejects(generate('refunds',sources,stub('Two weeks [2]')),/citations/)
 await assert.rejects(generate('nothing',[],stub('')),/No evidence/)
})
