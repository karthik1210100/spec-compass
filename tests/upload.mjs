import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
try {
  const page=await browser.newPage({viewport:{width:375,height:800}})
  await page.goto('http://127.0.0.1:4180')
  await page.setInputFiles('#upload',{name:'returns.md',mimeType:'text/markdown',buffer:Buffer.from('# Returns\nReturns expire after 30 days. <img src=x>')})
  await page.getByText('▤  returns.md').waitFor()
  await page.fill('#query','Returns')
  await page.click('.primary')
  assert.match(await page.innerText('#answer'),/30 days/)
  assert.equal(await page.locator('img').count(),0)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.route('**/generate',route=>route.fulfill({json:{answer:'30 days [1]'}}))
  await page.click('#model')
  await page.getByText('30 days [1]',{exact:true}).waitFor()
  const pending=page.waitForEvent('download')
  await page.click('#save')
  const result=JSON.parse(await readFile(await (await pending).path(),'utf8'))
  assert.equal(result.sources[0].file,'returns.md')
  assert.equal(result.answer,'30 days [1]')
  console.log('PASS mobile upload, text rendering, simulated model and export')
}finally{await browser.close()}
