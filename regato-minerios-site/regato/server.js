import http from 'node:http';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {timingSafeEqual,createHash} from 'node:crypto';
import nodemailer from 'nodemailer';

const E=process.env, ROOT=import.meta.dirname, PUB=ROOT+'/public', DATA=ROOT+'/data';
await mkdir(DATA+'/uploads',{recursive:true});
const DEF={whatsapp:'',ga4:'',pixel:'',texts:{},files:{},email:{
 fromName:'Site Regato Minérios',to:'regato.minerios@gmail.com',
 subject:'Novo fornecedor: {{nome}} {{sobrenome}} ({{tipo_material}})',
 title:'Novo cadastro de fornecedor',intro:'Um fornecedor preencheu o formulário do site.',
 body:'Nome: {{nome}} {{sobrenome}}\nTelefone: {{telefone}}\nE-mail: {{email}}\nMaterial: {{tipo_material}}\nQuantidade: {{quantidade}}\nDescrição: {{descricao}}',
 closing:'Entre em contato para dar sequência à negociação.',signature:'Regato Minérios',accent:'#237D37',dark:'#0F1A1D'}};
let cfg=structuredClone(DEF);
try{const s=JSON.parse(await readFile(DATA+'/config.json','utf8'));cfg={...DEF,...s,email:{...DEF.email,...s.email}}}catch(e){if(e.code!=='ENOENT')throw e}
const save=async()=>{await writeFile(DATA+'/config.tmp',JSON.stringify(cfg,null,1));await rename(DATA+'/config.tmp',DATA+'/config.json')};

const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const fill=(t,d)=>String(t).replace(/{{(\w+)}}/g,(_,k)=>d[k]||'não informado');
function render(m,d){
 const h=k=>esc(fill(m[k],d)).replace(/\n/g,'<br>');
 const color=k=>/^#[0-9a-f]{6}$/i.test(m[k])?m[k]:DEF.email[k];
 return {subject:fill(m.subject,d).replace(/[\r\n]+/g,' '),
  text:['title','intro','body','closing','signature'].map(k=>fill(m[k],d)).join('\n\n'),
  html:`<div style="max-width:600px;margin:auto;font-family:Arial,sans-serif;color:#17242a;line-height:1.6"><div style="background:${color('dark')};color:#fff;padding:24px;border-bottom:5px solid ${color('accent')}"><h1 style="margin:0;font-size:22px">${h('title')}</h1></div><div style="padding:24px"><p>${h('intro')}</p><p style="border-left:3px solid ${color('accent')};padding-left:16px">${h('body')}</p><p>${h('closing')}</p><p style="color:${color('accent')};font-weight:bold">${h('signature')}</p></div></div>`};
}

const DDD=new Set('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '));
function phoneOk(v){
 if(!/^\+?[\d\s()-]+$/.test(v))return false;
 let n=v.replace(/\D/g,'');
 if(v.startsWith('+')){if(!n.startsWith('55'))return n.length>=8&&n.length<=15;n=n.slice(2)}
 return DDD.has(n.slice(0,2))&&/^\d\d(9\d{8}|[2-5]\d{7})$/.test(n);
}
const TIPOS=['Catalisadores','Sucatas eletrônicas','Catalisadores e sucatas eletrônicas','Outros materiais'];
const hits=new Map(), sent=new Set();
const recent=(k,ms)=>(hits.get(k)||[]).filter(t=>Date.now()-t<ms);
const hit=(k,ms)=>{const a=[...recent(k,ms),Date.now()];hits.set(k,a);return a.length};
const sha=s=>createHash('sha256').update(s).digest('hex');
const authed=r=>(E.ADMIN_PASSWORD||'').length>=10&&timingSafeEqual(Buffer.from(sha(r.headers.authorization||'')),Buffer.from(sha('Basic '+Buffer.from((E.ADMIN_USER||'admin')+':'+E.ADMIN_PASSWORD).toString('base64'))));

async function body(req,max){
 if(!req.headers['content-type']?.startsWith('application/json'))throw {code:415};
 const c=[];let n=0;for await(const x of req){n+=x.length;if(n>max)throw {code:413};c.push(x)}
 try{return JSON.parse(Buffer.concat(c))??{}}catch{throw {code:400}}
}
const TYPES={html:'text/html; charset=utf-8',png:'image/png',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml'};
const send=(res,code,data,type='application/json',extra={})=>{res.writeHead(code,{'Content-Type':type,'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin',...extra});res.end(type==='application/json'?JSON.stringify(data):data)};

function kind(b){
 if(b.subarray(0,4).toString('hex')==='89504e47')return 'png';
 if(b.subarray(0,3).toString('hex')==='ffd8ff')return 'jpg';
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp';
 const s=b.toString('utf8');
 if(/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg/i.test(s)&&!/<script|<foreignObject|<!ENTITY|\son\w+\s*=|javascript:/i.test(s))return 'svg';
}

http.createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://x').pathname;
  const ip=(E.TRUST_PROXY==='1'&&req.headers['x-forwarded-for']?.split(',').pop().trim())||req.socket.remoteAddress;
  if(path==='/api/config'){const {email,...pub}=cfg;return send(res,200,pub)}
  if(path==='/api/lead'&&req.method==='POST'){
   const b=await body(req,2e4), d={};
   for(const k of ['nome','sobrenome','telefone','email','tipo_material','quantidade','descricao'])d[k]=String(b[k]??'').trim().slice(0,k==='descricao'?2000:120);
   if(b.website||!(b.elapsed>3000))return send(res,400,{error:'Não foi possível validar o envio. Aguarde alguns segundos e tente novamente.'});
   if(!d.nome||!d.sobrenome||!phoneOk(d.telefone)||!TIPOS.includes(d.tipo_material)||(d.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))||b.consent!==true)return send(res,400,{error:'Confira os campos obrigatórios.'});
   const id=sha(JSON.stringify(d));
   if(sent.has(id))return send(res,409,{error:'Este cadastro já foi enviado ou está em envio.'});
   if(hit('l'+ip,36e5)>5)return send(res,429,{error:'Muitos envios. Tente novamente mais tarde.'});
   if(!E.SMTP_USER||!E.SMTP_PASS)return send(res,503,{error:'O envio está indisponível no momento. Fale conosco em regato.minerios@gmail.com.'});
   sent.add(id);
   try{
    const port=Number(E.SMTP_PORT||465);
    await nodemailer.createTransport({host:E.SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:E.SMTP_USER,pass:E.SMTP_PASS}})
     .sendMail({from:{name:cfg.email.fromName,address:E.SMTP_USER},to:cfg.email.to,replyTo:d.email||undefined,...render(cfg.email,d)});
   }catch(e){sent.delete(id);console.error('SMTP',e.code);return send(res,502,{error:'Falha no envio. Seus dados continuam no formulário; tente novamente.'})}
   setTimeout(()=>sent.delete(id),6e5).unref();
   return send(res,200,{ok:true});
  }
  if(path.startsWith('/admin')){
   if(recent('a'+ip,9e5).length>=10)return send(res,429,{error:'Muitas tentativas'});
   if(!authed(req)){if(req.headers.authorization)hit('a'+ip,9e5);return send(res,401,{error:'Acesso restrito'},'application/json',{'WWW-Authenticate':'Basic realm="Regato"'})}
   if(path==='/admin')return send(res,302,'','text/plain',{Location:'/admin/'});
   if(path==='/admin/')return send(res,200,await readFile(ROOT+'/admin.html'),TYPES.html,{'Cache-Control':'no-store'});
   if(path==='/admin/api/config'&&req.method==='GET')return send(res,200,cfg);
   if(req.method!=='POST')return send(res,404,{error:'Não encontrado'});
   const b=await body(req,8e6);
   if(path==='/admin/api/preview')return send(res,200,render({...DEF.email,...b},{nome:'[nome]',sobrenome:'[sobrenome]',telefone:'[telefone]',email:'[email]',tipo_material:'[material]',quantidade:'[quantidade]',descricao:'[descrição]'}));
   if(path==='/admin/api/config'){
    for(const k of ['whatsapp','ga4','pixel'])cfg[k]=String(b[k]??'').replace(/[^\w-]/g,'').slice(0,30);
    for(const k in DEF.email)cfg.email[k]=String(b.email?.[k]||DEF.email[k]).slice(0,4000);
    cfg.texts={};for(const k of ['hero_titulo','hero_texto','sustentabilidade','rodape'])cfg.texts[k]=String(b.texts?.[k]??'').slice(0,1500);
    await save();return send(res,200,{ok:true});
   }
   if(path==='/admin/api/upload'){
    if(!['logo','hero','img1','img2','img3'].includes(b.slot))return send(res,400,{error:'Posição inválida'});
    if(!b.data){delete cfg.files[b.slot];await save();return send(res,200,{ok:true})}
    const buf=Buffer.from(String(b.data),'base64'), ext=kind(buf);
    if(!ext||buf.length>5e6||(b.slot==='logo'&&ext==='jpg')||(b.slot!=='logo'&&ext==='svg'))return send(res,400,{error:'Arquivo inválido (máx. 5 MB). Logo: PNG, SVG ou WebP. Fotos: JPG, PNG ou WebP.'});
    const name=`${b.slot}-${Date.now()}.${ext}`;await writeFile(`${DATA}/uploads/${name}`,buf);
    cfg.files[b.slot]=name;await save();return send(res,200,{ok:true});
   }
   return send(res,404,{error:'Não encontrado'});
  }
  const url=(E.SITE_URL||'').replace(/\/$/,'');
  if(path==='/robots.txt')return send(res,200,`User-agent: *\nDisallow: /admin\nSitemap: ${url}/sitemap.xml\n`,'text/plain');
  if(path==='/sitemap.xml')return send(res,200,`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(url)}/</loc></url></urlset>`,'application/xml');
  const p=path==='/'?'/index.html':path, m=p.match(/^\/(?:(u)\/|(img)\/)?([\w-]+\.(html|png|jpg|webp|svg))$/);
  if(!m)return send(res,404,'Página não encontrada','text/plain; charset=utf-8');
  let data=await readFile(m[1]?`${DATA}/uploads/${m[3]}`:PUB+p);
  if(m[4]==='html')data=data.toString().replaceAll('__URL__',esc(url));
  send(res,200,data,TYPES[m[4]],m[1]?{'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}:{});
 }catch(e){
  const code=e.code==='ENOENT'?404:Number.isInteger(e.code)?e.code:500;
  if(code===500)console.error(e);
  if(!res.headersSent)send(res,code,{error:'Não foi possível concluir a solicitação.'});
 }
}).listen(E.PORT||3000,()=>console.log('Regato no ar na porta',E.PORT||3000));
