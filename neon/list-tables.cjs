
const fs=require('fs');const {Client}=require(process.env.USERPROFILE+'\\Desktop\\almohandes-node_modules_bak\\pg');
const env={};for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);if(m)env[m[1]]=m[2].replace(/^"|"$/g,'');}
(async()=>{const c=new Client({connectionString:env.DATABASE_URL,ssl:{rejectUnauthorized:false}});await c.connect();
const r=await c.query("select table_schema,table_name from information_schema.tables where table_schema not in ('pg_catalog','information_schema') order by 1,2");
for(const x of r.rows)console.log(x.table_schema+'.'+x.table_name);
await c.end();})().catch(e=>console.log('ERR',e.message));
