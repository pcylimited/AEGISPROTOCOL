'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),S=require('./sim.js');
const root=__dirname,store=process.env.ARENA_STORE||path.join(os.homedir(),'Documents','CircuitArena','brains');
const staticFiles={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/exchange.js':'exchange.js','/style.css':'style.css','/sim.js':'sim.js','/view.js':'view.js','/flow.js':'flow.js','/locale.js':'locale.js','/program.js':'program.js','/vendor/three.min.js':'vendor/three.min.js'};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'};
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
async function body(req){let parts=[],len=0;for await(const part of req){len+=part.length;if(len>10000)throw Error('Body too large');parts.push(part)}return JSON.parse(Buffer.concat(parts).toString())}
function entries(){if(!fs.existsSync(store))return [];return fs.readdirSync(store).filter(f=>/^[a-f0-9-]{36}\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(store,f),'utf8'))).sort((a,b)=>b.created-a.created)}
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost').pathname;
 if(req.method==='GET'&&Object.hasOwn(staticFiles,url)){const f=path.join(root,staticFiles[url]);res.writeHead(200,{'Content-Type':mime[path.extname(f)]});fs.createReadStream(f).pipe(res);return}
 if(req.method==='GET'&&url==='/api/status')return json(res,200,{version:1});
 if(req.method==='GET'&&url==='/api/brains')return json(res,200,entries().map(({name,id,rules})=>({name,id,chips:S.cost(rules)})));
 if(req.method==='POST'&&(url==='/api/brains'||url==='/api/challenge')){
 if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return json(res,403,{error:'Different origin'});
 const v=await body(req);if(!S.valid(v.rules))return json(res,400,{error:'Invalid brain'});
 if(url==='/api/brains'){if(typeof v.name!=='string'||!v.name.trim()||v.name.length>40)return json(res,400,{error:'Invalid name'});
 const entry={id:crypto.randomUUID(),created:Date.now(),name:v.name.trim(),rules:S.isFlow(v.rules)?v.rules:v.rules.map(({c,m,s,op,value})=>Object.hasOwn(S.resources,c)?{c,m,s,op,value}:{c,m,s})};
 fs.mkdirSync(store,{recursive:true});const file=path.join(store,entry.id+'.json');fs.writeFileSync(file+'.tmp',JSON.stringify(entry));fs.renameSync(file+'.tmp',file);return json(res,201,{id:entry.id})}
 if(!Number.isInteger(v.seed)||v.seed<0||v.seed>999999||typeof v.id!=='string'||!/^[a-f0-9-]{36}$/.test(v.id))return json(res,400,{error:'Invalid match'});
 const matchFile=path.join(store,v.id+'.json');if(!fs.existsSync(matchFile))return json(res,404,{error:'Unknown brain'});const rival=JSON.parse(fs.readFileSync(matchFile));const g=S.create(v.rules,rival.rules,v.seed);while(!g.done)S.step(g);return json(res,200,{rules:rival.rules,result:g.result,tick:g.tick,seed:g.seed})}
 json(res,404,{error:'Not found'})}catch(e){json(res,400,{error:'Unable to process request'})}});
const port=Number(process.env.PORT||4173),host=process.env.ARENA_HOST||'0.0.0.0';
server.listen(port,host,()=>{
 const bound=server.address(),urls=new Set();
 if(bound.address==='0.0.0.0'){
  urls.add('127.0.0.1');
  for(const addresses of Object.values(os.networkInterfaces())){
   for(const address of addresses||[]){
    if(address.family==='IPv4'&&!address.internal)urls.add(address.address);
   }
  }
 }else urls.add(bound.address.includes(':')?'['+bound.address+']':bound.address);
 for(const address of urls)console.log('AEGIS PROTOCOL: http://'+address+':'+bound.port);
});
