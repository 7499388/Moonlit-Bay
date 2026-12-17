const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 let f=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3});const p=await ctx.newPage();p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack)});
  p.on('console',m=>{if(m.type()==='error')console.log('Console',m.text().slice(0,160))});
  await p.goto(url);await p.waitForFunction(()=>document.getElementById('loading').hidden);
  console.log('Island ready');
  await p.getByRole('button',{name:'离线游玩',exact:true}).click();await p.getByRole('button',{name:'下载到主屏幕',exact:true}).click();
  await p.locator('#status').filter({hasText:'已可离线游玩'}).waitFor();await ctx.setOffline(true);
  await p.goto(url);await p.locator('#writeNow').tap();await p.locator('#words').fill('离线测试');await p.locator('#compose button').tap();await p.locator('#readCard article').filter({hasText:'离线测试'}).waitFor();console.log('Letter ready');
  await p.goto(url+'bay.html');await p.getByRole('button',{name:'登船',exact:true}).tap();await p.getByText('驶向灯塔',{exact:true}).first().waitFor();console.log('Boat ready');
  await p.goto(url+'cabin.html');await p.getByText('出门回岛',{exact:true}).first().waitFor();await p.waitForTimeout(3500);console.log('Cabin ready');
  await p.goto(url);await p.locator('#photosNow').tap();await p.locator('.photo-room[open] input[type=file]:enabled').setInputFiles('old-oak.webp');await p.locator('.photo-thumb').waitFor();await p.getByRole('button',{name:'挂墙',exact:true}).click();await p.getByRole('button',{name:'取下墙照',exact:true}).waitFor();console.log('Photo ready');
  if(errors.length)throw Error(errors.join(' / '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
