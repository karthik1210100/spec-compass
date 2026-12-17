import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(resolve('package.json'))('playwright')
const plan=JSON.parse(await readFile(process.argv[2],'utf8'))
const base=new URL(plan.base)
assert(base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname),'Local HTTP only')
assert(Array.isArray(plan.cases)&&plan.cases.length,'No cases')
await mkdir('qa-results',{recursive:true})
const folder=await mkdtemp('qa-results/run-')
const results=[]
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:process.env.HEADED!=='1'})
try{
  for(const item of plan.cases){
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:840}})
    const page=await context.newPage()
    page.setDefaultTimeout(4500)
    const result={name:item.name,passed:false,step:0,screenshot:(results.length+1)+'.png'}
    try{
      const url=new URL(item.path||'/',base)
      assert.equal(url.origin,base.origin)
      await context.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
      assert((await page.goto(url.href))?.ok(),'Navigation failed')
      let checks=0
      for(const [action,selector,value] of item.steps){
        result.step++
        const target=page.locator(selector)
        if(action==='click')await target.click()
        else if(action==='fill')await target.fill(value)
        else if(action==='press')await target.press(value)
        else if(action==='expect'){
          assert(typeof value==='string'&&value.length)
          await target.filter({hasText:value}).waitFor({state:'visible'})
          checks++
        }else if(action==='visible'||action==='hidden'){
          await target.waitFor({state:action})
          checks++
        }else throw Error('Unknown action '+action)
      }
      assert(checks,'No assertions')
      result.passed=true
    }catch(error){result.error=error.message;process.exitCode=1}
    try{await page.screenshot({path:folder+'/'+result.screenshot,fullPage:true})}
    catch(error){result.passed=false;result.captureError=error.message;process.exitCode=1}
    results.push(result)
    console.log(result.passed?'PASS':'FAIL',item.name,result.error||'')
    await context.close()
  }
}finally{
  await browser.close()
  await writeFile(folder+'/report.json',JSON.stringify(results,null,2))
  console.log(folder)
}
