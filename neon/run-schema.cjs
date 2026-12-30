
const fs=require('fs');const {Client}=require('pg');
const env={};for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);if(m)env[m[1]]=m[2].replace(/^"|"$/g,'');}
(async()=>{const c=new Client({connectionString:env.DATABASE_URL_UNPOOLED||env.DATABASE_URL,ssl:{rejectUnauthorized:false}});await c.connect();
const t=await c.query("select count(*)::int n from information_schema.tables where table_schema='public'");console.log('existing tables',t.rows[0].n);
for(const f of ['neon/schema.sql','neon/seed.sql']){try{await c.query(fs.readFileSync(f,'utf8'));console.log(f,'OK')}catch(e){console.log(f,'ERROR',e.code,e.message)}}
for(const q of ["select count(*)::int n from products","select count(*)::int n from categories","select count(*)::int n from site_settings","select count(*)::int n from store_settings","select count(*)::int n from site_benefits"]){try{const r=await c.query(q);console.log(q,r.rows[0].n)}catch(e){console.log(q,'ERR',e.message)}}
await c.end();})().catch(e=>{console.log('FATAL',e.message);process.exit(1)});
