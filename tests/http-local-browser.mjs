// Actual production entry + downloaded Python server + real browser HTTP evidence.
// Run after npm run build: CHROMIUM=/usr/bin/chromium node tests/http-local-browser.mjs
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const work = await mkdtemp(join(tmpdir(), 'cyberrank-http-browser-'));
const screenshots = process.env.HTTP_BROWSER_OUT || join(work, 'screens');
await mkdir(screenshots, {recursive:true});
const children=[];
function launch(command,args,pattern){
  return new Promise((ok,fail)=>{
    const child=spawn(command,args,{stdio:['ignore','pipe','pipe']});children.push(child);let output='';
    const timer=setTimeout(()=>{child.kill();fail(Error('No startup address: '+output));},10000);
    child.stdout.on('data',data=>{output+=data.toString();const m=output.match(pattern);if(m){clearTimeout(timer);ok({child,address:m[1]});}});
    child.stderr.on('data',data=>{output+=data.toString();});child.once('error',e=>{clearTimeout(timer);fail(e)});child.once('exit',code=>{clearTimeout(timer);fail(Error('Server exited '+code+': '+output))});
  });
}
const python=process.env.PYTHON || 'python3';
const staticServer=await launch(python,['-u','-m','http.server','0','--bind','127.0.0.1','--directory',resolve('dist')],/Serving HTTP on 127\.0\.0\.1 port (\d+)/);
const base='http://127.0.0.1:'+staticServer.address;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
async function overflow(page,width){assert(await page.evaluate(()=>document.documentElement.scrollWidth)<=width,'horizontal overflow '+width);}
async function observe(page){
  const [accepted]=await Promise.all([page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/jobs'),{timeout:15000}),page.locator('#submit-job').click()]);console.log('POST',accepted.status());
  assert.equal(accepted.status(),202);const a=await accepted.json(),loc=await accepted.headerValue('location'),post=await accepted.headerValue('x-request-id');assert.equal(a.state,'QUEUED');assert(loc?.endsWith('/'+a.job));
  const [busy]=await Promise.all([page.waitForResponse(r=>r.request().method()==='GET'&&new URL(r.url()).pathname===loc,{timeout:15000}),page.locator('#read-job').click()]);console.log('first GET',busy.status());assert.equal(busy.status(),503);
  const [result]=await Promise.all([page.waitForResponse(r=>r.request().method()==='GET'&&new URL(r.url()).pathname===loc,{timeout:15000}),page.locator('#read-job').click()]);console.log('second GET',result.status());assert.equal(result.status(),200);const body=await result.json();assert.equal(body.job,a.job);
  const ids=[post,await busy.headerValue('x-request-id'),await result.headerValue('x-request-id')];assert.equal(new Set(ids).size,3);
  return {post_status:String(accepted.status()),post_id:ids[0],location:loc,busy_status:String(busy.status()),busy_id:ids[1],retry:await busy.headerValue('retry-after'),result_status:String(result.status()),result_id:ids[2],state:body.state,accepted_meaning:'accepted',busy_meaning:'unknown',outcome:body.state==='PRINTED'?'done':'not_done'};
}
async function submit(page,answers,expected){
  for(const [name,value] of Object.entries(answers)){
    const field=page.locator(`#evidence [name="${name}"]`);if(await field.evaluate(e=>e.tagName)==='SELECT')await field.selectOption(value);else await field.fill(value);
  }
  const [reply]=await Promise.all([page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/check')),page.locator('#evidence button').click()]);assert.equal(reply.status(),expected);const body=await reply.json();assert.equal(body.ok,expected===200);await page.locator('#feedback').getByText(expected===200?'Доказательства совпали.':'Есть расхождения:',{exact:false}).waitFor();return body;
}
try{
 for(const width of [1366,390]){
  const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true});const page=await context.newPage();const errors=[];const outside=[];page.setDefaultTimeout(15000);
  page.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).hostname!=='127.0.0.1')outside.push(r.url())});
  await page.goto(base+'/#studio/requests');await page.getByRole('heading',{name:'Что увидел браузер'}).waitFor();await page.locator('.rx-browser button').waitFor();await page.getByRole('complementary',{name:'Реальная HTTP-практика'}).waitFor();await overflow(page,width);await page.screenshot({path:join(screenshots,`room-${width}.png`),fullPage:true});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});await context.setOffline(true);await page.reload();await page.getByRole('heading',{name:'Что увидел браузер'}).waitFor();await page.locator('.rx-browser button').waitFor();const cached=await page.evaluate(async()=>{const r=await fetch('./labs/http_lab.py');return r.ok&&(await r.text()).includes('def evidence_issues')});assert(cached,'offline precache missing local lab');await overflow(page,width);await context.setOffline(false);
  const link=page.getByRole('link',{name:'Скачать http_lab.py'});const [download]=await Promise.all([page.waitForEvent('download'),link.click()]);const file=join(work,`http_lab-${width}.py`);await download.saveAs(file);assert.deepEqual(await readFile(file),await readFile('public/labs/http_lab.py'),'actual download bytes differ from source');assert.equal(await page.getByRole('link',{name:'Открыть свой локальный стенд'}).getAttribute('href'),'http://127.0.0.1:8765/training');
  const server=await launch(python,[file,'--port','0'],/(http:\/\/127\.0\.0\.1:\d+\/training)/);await page.goto(server.address);await page.getByRole('heading',{name:'Что на самом деле произошло с заявкой?'}).waitFor();await overflow(page,width);await page.screenshot({path:join(screenshots,`local-${width}.png`),fullPage:true});
  console.log('local loaded',width,await page.locator('#curl-post').textContent());const first=await observe(page);console.log('observed',width,first.state);await submit(page,{...first,busy_id:first.post_id,outcome:first.outcome==='done'?'not_done':'done'},422);await submit(page,first,200);await page.screenshot({path:join(screenshots,`checked-${width}.png`),fullPage:true});
  await page.getByRole('link',{name:'контрольную попытку с другим результатом'}).click();await page.waitForURL(/\/training\?from=/);assert.equal(await page.locator('section details').first().getAttribute('open'),null);const second=await observe(page);assert.notEqual(first.state,second.state);assert.notEqual(first.retry,second.retry);assert.notEqual(first.post_id,second.post_id);assert.notEqual(first.location,second.location);await submit(page,first,422);await submit(page,second,200);await overflow(page,width);assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);await context.close();server.child.kill();console.log(JSON.stringify({width,downloadExact:true,offlineWarmupAndCachedLab:true,actualStatuses:[202,503,200],negativeRejected:true,controlOldRejected:true,oldState:first.state,newState:second.state,errors,outside}));
 }
}finally{await browser.close();for(const child of children)child.kill();}
