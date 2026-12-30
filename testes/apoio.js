// Imita o Supabase com um Postgres local e o SQL de verdade de banco/. Usado por real.js e larguras.js. Não toca no Supabase.
const{execFileSync}=require('child_process'),path=require('path'),fs=require('fs'),crypto=require('crypto');
const psql=(q,o=['-tAq'])=>execFileSync('psql',['-X','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose',...o],{input:q,stdio:['pipe','pipe','pipe']}).toString().trim();
for(const f of['testes/imita_supabase.sql','banco/001_inicial.sql','banco/002_pedidos_confiaveis.sql'])psql(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),['-q']);
const L=v=>v===null||v===undefined?'null':typeof v==='object'?`'${JSON.stringify(v).replace(/'/g,"''")}'::jsonb`:typeof v==='string'?`'${v.replace(/'/g,"''")}'`:String(v);
const como=(uid,q,ip='1.1.1.1')=>{try{return{d:JSON.parse(psql(`begin;select set_config('app.uid','${uid||''}',true),set_config('request.headers','{"cf-connecting-ip":"${ip}"}',true) \\g /dev/null\nset local role ${uid?'authenticated':'anon'};${q};reset role;commit;`)||'null')}}catch(e){const m=/ERROR:\s+(\w{5}): (.*)/.exec(e.stderr?.toString()||'')||[0,'XX000',String(e)];return{e:{code:m[1],message:m[2]}}}};
const rpc=(uid,f,a,ip)=>como(uid,`select coalesce(to_jsonb(${f}(${Object.entries(a).map(([k,v])=>`${k}=>${L(v)}`).join()})),'null')`,ip);
const U={},T={},FT={},CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
const sess=u=>{const t=crypto.randomUUID();T[t]=u;return{access_token:t,refresh_token:'r'+t,expires_in:3600,user:{id:u.id,email:u.email}}};
// REDE.modo: 'antes' derruba o envio antes de chegar ao banco; 'depois' grava e perde só a resposta. REDE.so limita a um endereço.
const REDE={modo:'',so:''};
const rota=async r=>{if(REDE.modo&&r.request().method()!=='OPTIONS'&&r.request().url().includes(REDE.so)){if(REDE.modo==='antes')return r.abort('internetdisconnected');r.fulfill=()=>r.abort('internetdisconnected')}
const q=r.request(),u=new URL(q.url()),m=q.method(),out=(s,d)=>r.fulfill({status:s,headers:CORS,contentType:'application/json',body:JSON.stringify(d??null)});if(m==='OPTIONS')return r.fulfill({status:204,headers:CORS});
const me=T[(q.headers().authorization||'').slice(7)],p=u.pathname,sql=x=>x.e?out(x.e.code==='42501'?403:400,x.e):out(200,x.d),j=()=>q.postDataJSON();
if(p==='/auth/v1/signup'){const{email,password}=j(),id=psql(`insert into auth.users(email) values(${L(email)}) returning id`);U[email]={id,email,password};return out(200,{id,email})}
if(p==='/auth/v1/token'){const b=j(),x=b.email?U[b.email]:T[b.refresh_token.slice(1)];return x&&(!b.email||x.password===b.password)?out(200,sess(x)):out(400,{error_code:'invalid_credentials'})}
if(p==='/auth/v1/recover')return out(200,{});if(p==='/auth/v1/logout')return r.fulfill({status:204,headers:CORS});
if(p==='/auth/v1/user'){if(!me)return out(401,{});if(m==='PUT')me.password=j().password;return out(200,{id:me.id,email:me.email})}
if(p.startsWith('/rest/v1/rpc/'))return sql(rpc(me?.id,p.slice(13),j()));
if(p.startsWith('/rest/v1/'))return sql(como(me?.id,`select coalesce(jsonb_agg(x),'[]') from (select ${u.searchParams.get('select')} from ${p.slice(9)} ) x`));
if(p.startsWith('/storage/v1/object/public/fotos/')){const f=FT[p.slice(32)];return f?r.fulfill({body:f,contentType:'image/jpeg'}):out(404,{})}
if(p.startsWith('/storage/v1/object/fotos/')){const n=p.slice(25),x=como(me?.id,`insert into storage.objects values('fotos',${L(n)});select 'true'`);if(!x.e)FT[n]=q.postDataBuffer();return sql(x)}
out(404,{})};

/* casa pronta, com dono confirmado; devolve a sessão no formato que o navegador guarda */
const casa=(nome,email,menu)=>{const id=psql(`insert into auth.users(email) values(${L(email)}) returning id`),conv=psql('select novo_convite()');U[email]={id,email,password:'senha-de-teste-1'};rpc(id,'cria_casa',{p_nome:nome,p_convite:conv});if(menu)psql(`update casas set menu=jsonb_set(menu||${L(menu)},'{shop}',(menu->'shop')||${L(menu.shop||{})}),v=2 where dono='${id}'`);const s=sess(U[email]);return{id,email,slug:psql(`select slug from casas where dono='${id}'`),ses:{at:s.access_token,rt:s.refresh_token,exp:Date.now()+36e5,id,email}}};
module.exports={psql,L,como,rpc,U,rota,REDE,casa};
