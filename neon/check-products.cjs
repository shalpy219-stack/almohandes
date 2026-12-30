
const fs=require('fs');const {Client}=require('pg');
const env={};for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);if(m)env[m[1]]=m[2].replace(/^"|"$/g,'');}
(async()=>{const c=new Client({connectionString:env.DATABASE_URL,ssl:{rejectUnauthorized:false}});await c.connect();
const r=await c.query("select slug,price,category,is_available,is_featured from products order by slug");for(const x of r.rows)console.log(x.slug,x.price,x.category,x.is_available,x.is_featured);
await c.end();})().catch(e=>console.log('ERR',e.message));
