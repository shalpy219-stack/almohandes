
const fs=require('fs');const crypto=require('crypto');const {Client}=require('pg');
const env={};for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);if(m)env[m[1]]=m[2].replace(/^"|"$/g,'');}
function hash(pw){const salt=crypto.randomBytes(16).toString('hex');return 'scrypt:'+salt+':'+crypto.scryptSync(pw,salt,64).toString('hex');}
(async()=>{const c=new Client({connectionString:env.DATABASE_URL,ssl:{rejectUnauthorized:false}});await c.connect();
await c.query(`create table if not exists app_files (bucket text not null, path text not null, content_type text not null default 'application/octet-stream', data bytea not null, created_at timestamptz not null default now(), primary key (bucket, path))`);
console.log('app_files ready');
const email='shalpy219@gmail.com';
const ex=await c.query('select id from app_users where lower(email)=lower($1)',[email]);
if(ex.rows.length){await c.query("update app_users set role='admin' where id=$1",[ex.rows[0].id]);await c.query("update profiles set role='admin' where id=$1",[ex.rows[0].id]);console.log('admin existed, role ensured');}
else{
  const pw='Mohandes-'+crypto.randomBytes(9).toString('base64url')+'!';
  const ins=await c.query("insert into app_users (email,password_hash,full_name,role) values ($1,$2,$3,'admin') returning id",[email,hash(pw),'محمد الشلبي']);
  await c.query("update profiles set role='admin', full_name='محمد الشلبي', email=$2, contact_email=$2 where id=$1",[ins.rows[0].id,email]);
  const note='حساب أدمن موقع المهندس (Neon)\nالرابط: https://almohandes-rust.vercel.app/login\nالبريد: '+email+'\nكلمة السر المؤقتة: '+pw+'\nغيّر كلمة السر فورًا بعد أول دخول، ثم امسح هذا الملف.\n';
  fs.writeFileSync('..\\بيانات-دخول-الأدمن-مؤقتة.txt',note,'utf8');
  console.log('admin created, temp password written to local file next to project folder');
}
const chk=await c.query("select u.email,p.role from app_users u join profiles p on p.id=u.id where lower(u.email)=lower($1)",[email]);
console.log('admin check',JSON.stringify(chk.rows));
await c.end();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
