const stop = new Set('the a an is of to and on in do does how when what which can i we my for are it long many'.split(' '))
const words = s => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w=>!stop.has(w))
export function parse(markdown, file='spec.md'){
  const sections=[]
  let heading=file, lines=[]
  function flush(){
    const body=lines.join('\n').trim()
    for(let i=0;i<body.length;i+=1200) sections.push({heading,file,text:body.slice(i,i+1200)})
    lines=[]
  }
  for(const line of markdown.split(/\r?\n/)){
    const h=line.match(/^#{1,6}\s+(.+)/)
    if(h){ flush(); heading=h[1] }
    else lines.push(line)
  }
  flush()
  return sections
}
export function ask(docs,question){
  const query=[...new Set(words(question))].slice(0,32)
  const tokens=docs.map(d=>words(d.heading+' '+d.heading+' '+d.text))
  const avg=tokens.reduce((n,t)=>n+t.length,0)/(docs.length||1)||1
  const weights=query.map(w=>Math.log((docs.length+1)/(tokens.filter(t=>t.includes(w)).length+0.5)))
  const sources=docs.map((doc,i)=>{
    const t=tokens[i]
    const score=query.reduce((s,w,j)=>{
      const f=t.filter(x=>x===w).length
      return s+weights[j]*f*2.2/(f+1.2*(0.25+0.75*t.length/avg))
    },0)
    return {...doc,score}
  }).filter(d=>d.score>0).sort((a,b)=>b.score-a.score).slice(0,3)
  const answer=sources.length?sources.map((s,i)=>s.text+' ['+(i+1)+']').join('\n\n'):'No matching evidence. Try another question or add a specification.'
  return {answer,sources}
}
export async function generate(question,sources,request=fetch){
  if(!sources.length) throw Error('No evidence')
  const response=await request('/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,sources})})
  if(!response.ok) throw Error('Local model unavailable. Check Ollama and the configured model.')
  const {answer}=await response.json()
  const refs=[...answer.matchAll(/\[(\d+)\]/g)]
  if(!refs.length||refs.some(m=>!sources[Number(m[1])-1])) throw Error('Missing or invalid citations. Showing source text.')
  return answer
}
