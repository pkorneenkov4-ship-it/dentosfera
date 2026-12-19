import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const out = dirname(fileURLToPath(import.meta.url));
const root = resolve(out,'..');
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--remote-debugging-pipe',`--user-data-dir=${resolve(root,'.qa-pipe-final')}`], {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
let buffer='', id=0;
const pending=new Map();
browser.stdio[4].on('data', data => {
  buffer+=data.toString();
  let end;
  while((end=buffer.indexOf('\0'))>=0) {
    const message=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
    if(message.id) { const call=pending.get(message.id);pending.delete(message.id);message.error?call.reject(message.error):call.resolve(message.result); }
  }
});
const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
  const requestId=++id;pending.set(requestId,{resolve,reject});browser.stdio[3].write(JSON.stringify({id:requestId,method,params,...(sessionId?{sessionId}:{})})+'\0');
});
try {
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const command=(method,params)=>send(method,params,sessionId);
  const evaluate=async expression=>{
    const response=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(response.exceptionDetails)throw new Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  };
  await command('Page.enable');
  await command('Network.enable');
  // External services are unavailable in this sandbox. Check the real iframe
  // configuration without letting an external response block local layout QA.
  await command('Network.setBlockedURLs',{urls:['https://*']});
  const checks=[];
  const harness=(await readFile(resolve(out,'browser-harness.js'),'utf8')).replace("window.addEventListener('load', () => {",'(() => {').replace(/\}\);\s*$/,'})();');
  for(const [width,height] of [[1440,900],[1024,900],[820,1180],[768,1024],[390,844],[320,740]]) {
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await command('Page.navigate',{url:pathToFileURL(resolve(root,'index.html')).href});
    // Wait for this navigation's document and all lazy-loaded assets.
    await new Promise(r=>setTimeout(r,250));
    await evaluate(`new Promise(resolve=>{if(document.readyState==='complete')resolve();else addEventListener('load',resolve,{once:true});})`);
    await evaluate(`Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});} ))`);
    await evaluate(`new Promise(resolve=>setTimeout(resolve,450))`);
    const layout=await command('Page.getLayoutMetrics');
    const image=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:layout.cssContentSize.height,scale:1}});
    await writeFile(resolve(out,`viewport-${width}.png`),Buffer.from(image.data,'base64'));
    await evaluate(harness);
    const result=await evaluate(`JSON.parse(document.querySelector('#qa-results').textContent)`);
    if(width===390) {
      await evaluate(`document.querySelector('[data-video]').click()`);
      await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      result.checks.escapeClosesDialog=await evaluate(`!document.querySelector('dialog').open`);
      await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      result.checks.reducedMotion=await evaluate(`getComputedStyle(document.documentElement).scrollBehavior==='auto'&&getComputedStyle(document.querySelector('.hero-copy')).animationName==='none'`);
      await evaluate(`document.querySelector('.reading-toggle').click();document.querySelector('select[data-reading-size]').value='24';document.querySelector('select[data-reading-size]').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('select[data-reading-palette]').value='dark';document.querySelector('select[data-reading-palette]').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('input[data-reading-images]').checked=true;document.querySelector('input[data-reading-images]').dispatchEvent(new Event('change',{bubbles:true}));`);
      result.checks.readingModeNoOverflow=await evaluate(`document.documentElement.scrollWidth<=innerWidth`);
      result.checks.readingModeHidesImages=await evaluate(`getComputedStyle(document.querySelector('.hero-image')).display==='none'`);
      result.checks.readingModeTextSize=await evaluate(`getComputedStyle(document.documentElement).fontSize==='24px'`);
      result.readingDebug=await evaluate(`({data:{...document.documentElement.dataset},width:innerWidth,scrollWidth:document.documentElement.scrollWidth,imageDisplay:getComputedStyle(document.querySelector('.hero-image')).display,overflows:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right])})`);
      await evaluate(`document.querySelector('.reading-toggle').click();document.querySelector('select[data-reading-size]').value='20';document.querySelector('select[data-reading-palette]').value='default';document.querySelector('input[data-reading-images]').checked=false;document.querySelector('input[data-reading-images]').dispatchEvent(new Event('change',{bubbles:true}));`);
    }
    checks.push(result);
  }
  const pages=[];
  for(const path of ['services/lechenie-zubov.html','services/implantaciya.html','services/koronki-i-protezy.html','services/gigiena.html','services/udalenie-zubov.html','services/diagnostika.html','patients.html','search.html']) {
    await command('Page.navigate',{url:pathToFileURL(resolve(root,path)).href});
    await new Promise(r=>setTimeout(r,150));
    await evaluate(`Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});} ))`);
    const result=await evaluate(`({h1:document.querySelectorAll('h1').length, overflow:document.documentElement.scrollWidth>innerWidth,images:[...document.images].every(i=>i.naturalWidth>0),menu:!!document.querySelector('.menu-toggle')})`);
    if(path==='search.html') result.search=await evaluate(`(()=>{const q=document.querySelector('#site-query');q.value='имплантация';q.dispatchEvent(new Event('input'));return document.querySelectorAll('#search-results li').length===1&&document.querySelector('#search-results a').href.includes('implantaciya');})()`);
    pages.push({path,...result});
    if(path==='services/implantaciya.html'||path==='patients.html') {
      const layout=await command('Page.getLayoutMetrics');
      const shot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:320,height:layout.cssContentSize.height,scale:1}});
      await writeFile(resolve(out,path==='patients.html'?'patients-mobile.png':'service-mobile.png'),Buffer.from(shot.data,'base64'));
    }
  }
  const report={passed:checks.every(r=>Object.values(r.checks).every(v=>v===true))&&pages.every(p=>p.h1===1&&!p.overflow&&p.images&&p.menu&&p.search!==false),externalServices:'Blocked during offline QA; live Yandex/provider rendering not verified',viewports:checks,pages};
  await writeFile(resolve(out,'browser-checks.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  await send('Browser.close');
} finally { browser.kill(); }
