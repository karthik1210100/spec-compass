import {parse,ask,generate} from './rag.mjs'
const $=id=>document.getElementById(id)
const samples=[
 ['checkout.md','# Refund timing\nApproved refunds reach the original payment method within 5–7 business days. Start the clock when approval is recorded.\n# Cancellation\nUnpaid orders can be cancelled before dispatch.'],
 ['accounts.md','# Login attempts\nAfter five failed login attempts in ten minutes, lock the account for fifteen minutes.'],
 ['reports.md','# CSV export\nOnly administrators can export a CSV. Each file supports up to 10,000 rows.']
]
const local=['localhost','127.0.0.1'].includes(location.hostname)
let docs,report,example
function element(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
function load(files,isExample){
  docs=files.flatMap(([name,text])=>parse(text,name))
  example=isExample
  $('files').replaceChildren(...files.map(([name])=>element('div','▤  '+name)))
  $('count').textContent=files.length+' documents · '+docs.length+' passages'
  $('samples').style.display=example?'':'none'
  $('query').value=example?'How long does a refund take?':''
  search()
}
function search(){
  const question=$('query').value.trim()
  report={question,...ask(docs,question)}
  $('answer').textContent=question?report.answer:'Ask a question about your documents.'
  $('mode').textContent='SOURCE EXCERPTS'
  $('error').textContent=''
  $('model').hidden=!local||!report.sources.length
  $('model').disabled=false
  $('save').disabled=!question
  $('evidence').replaceChildren(...report.sources.map((s,i)=>{
    const box=element('details','')
    box.append(element('summary','['+(i+1)+']  '+s.file+'  /  '+s.heading),element('p',s.text))
    return box
  }))
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();search()}
document.querySelectorAll('#samples button').forEach(b=>b.onclick=()=>{$('query').value=b.textContent;search()})
$('reset').onclick=()=>{load(samples,true);$('notice').textContent='Sample library restored.'}
$('add').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
  const files=[...e.target.files]
  e.target.value=''
  if(!files.length)return
  if(files.length>30||files.reduce((n,f)=>n+f.size,0)>1000000)return $('notice').textContent='Limit 30 files and 1 MB total.'
  const content=await Promise.all(files.map(async f=>[f.name,await f.text()]))
  load(content,false)
  $('notice').textContent='Selection replaced library. Reload to clear.'
}
$('model').onclick=async()=>{
  const current=report
  $('model').disabled=true
  $('error').textContent='Generating locally…'
  try{
    const answer=await generate(current.question,current.sources)
    if(report!==current)return
    current.answer=answer
    $('answer').textContent=answer
    $('mode').textContent='LOCAL MODEL · CHECK CITATIONS'
    $('error').textContent=''
  }catch(e){if(report===current)$('error').textContent=e.message}
  finally{if(report===current)$('model').disabled=false}
}
$('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  a.download='evidence.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
load(samples,true)
