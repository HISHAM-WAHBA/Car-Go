// CAR GO admin counter. Needs: D1 binding "DB" and secret "ADMIN_PASSWORD"
const H={'Access-Control-Allow-Origin':'*'};
const PAGE=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CAR GO Admin</title><style>body{background:#0f1a17;color:#eef5ea;font:18px sans-serif;padding:20px;max-width:420px;margin:auto}input,select,button{box-sizing:border-box;width:100%;padding:12px;margin:6px 0;border-radius:10px;border:0;font:inherit}button{background:#b7e43b}div div{background:#1a2b25;border-radius:12px;padding:14px;margin:8px 0}b{display:block;font-size:34px;color:#b7e43b}</style>
<h2>لوحة CAR GO</h2><input id="p" type="password" placeholder="كلمة السر"><button onclick="go()">عرض</button><div id="r"></div><section id="ed" hidden><h2>المحلات والمنتجات</h2><select id="k" onchange="fields()"><option value="shop">محل</option><option value="product">منتج</option></select><div id="f"></div><button onclick="add()">إضافة</button><div id="l"></div></section>
<script>
const F={shop:['اسم المحل','المحافظة','المركز','العنوان','الهاتف','خط العرض','خط الطول','العلامات (افصل بفاصلة)','حالة الاعتماد','إثبات الاعتماد (للمعتمد رسميا)','تاريخ المعاينة الميدانية','اسم المدقق الميداني','رقم العقد وتاريخه','تاريخ انتهاء العقد'],product:['اسم المنتج','العلامة التجارية','النوع','المميزات الفنية','الاستخدامات','مصدر المواصفات','اللزوجة','مواصفات API','مواصفات ACEA','موافقات OEM','سعات العبوات','رابط صورة العبوة (https) بإذن','السيارات المتوافقة']};
const O={'حالة الاعتماد':['قيد المراجعة','تم التحقق من مصدر التوريد','معتمد رسميا','غير معتمد'],'النوع':['زيت محرك','إضافة محرك','إضافة وقود']};
const $=i=>document.getElementById(i);
function fields(){$('f').replaceChildren(...F[$('k').value].map(n=>{const e=document.createElement(O[n]?'select':'input');e.placeholder=n;e.title=n;(O[n]||[]).forEach(v=>e.add(new Option(v)));return e}))}
async function api(path,body){const x=await fetch(path,{method:'POST',body:JSON.stringify({pass:$('p').value,...body})});if(!x.ok)throw x.status;return x.json()}
async function list(){const d=await (await fetch('/data')).json();$('l').replaceChildren(...d.map(i=>{const v=document.createElement('div');v.textContent=(i.kind=='shop'?'محل: ':'منتج: ')+i.v.join(' | ');const b=document.createElement('button');b.textContent='حذف';b.onclick=async()=>{if(confirm('حذف؟')){await api('/del',{id:i.id});list()}};v.append(b);return v}))}
async function add(){const k=$('k').value,v=[...$('f').children].map(e=>e.value.trim());if(!v[0])return alert('اكتب الاسم');if(k=='shop'&&v[8]=='معتمد رسميا'&&!v[9])return alert('اكتب إثبات الاعتماد أولا');
if(k=='shop'&&v[8]=='معتمد رسميا'&&(!v[10]||!v[12]||!v[13]))return alert('المعاينة الميدانية والعقد وتاريخ انتهائه مطلوبة للاعتماد');
try{await api('/add',{kind:k,v});fields();list()}catch(e){alert('لم يتم الحفظ')}}
async function go(){const r=document.getElementById('r');r.textContent='...';
try{const x=await fetch('/stats',{method:'POST',body:document.getElementById('p').value.trim()});
if(x.status==401){r.textContent='كلمة السر غلط';return}
$('ed').hidden=false;fields();list();
const d=await x.json();r.innerHTML=[['كل الأجهزة',d.devices],['أجهزة اليوم',d.today],['كل مرات الفتح',d.opens],['مرات الفتح اليوم',d.opensToday]].map(a=>'<div>'+a[0]+'<b>'+(+a[1]||0)+'</b></div>').join('')}
catch(e){r.textContent='حصلت مشكلة. راجع إعداد قاعدة البيانات.'}}
</script></html>`;
export default {async fetch(req,env){
  const path=new URL(req.url).pathname;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY, kind TEXT, v TEXT)').run();
  if(path==='/data'){const {results}=await env.DB.prepare('SELECT * FROM items').all();return Response.json(results.map(x=>({id:x.id,kind:x.kind,v:JSON.parse(x.v)})),{headers:H});}
  if(req.method==='GET')return new Response(PAGE,{headers:{'content-type':'text/html;charset=utf-8'}});
  if(req.method!=='POST')return new Response('no',{status:405,headers:H});
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS opens(device TEXT, day TEXT, n INTEGER, PRIMARY KEY(device,day))').run();
  const day=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
  const body=(await req.text()).slice(0,3000);
  if(path==='/add'||path==='/del'){
    let b;try{b=JSON.parse(body)}catch(e){return new Response('bad',{status:400})}
    if(!env.ADMIN_PASSWORD||b.pass!==env.ADMIN_PASSWORD)return new Response('no',{status:401});
    if(path==='/del')await env.DB.prepare('DELETE FROM items WHERE id=?').bind(b.id).run();
    else{if(b.kind==='shop'&&Array.isArray(b.v)&&(b.v[8]=='معتمد رسميا'||b.v[8]=='معتمد رسمياً')&&(!b.v[9]||!b.v[10]||!b.v[12]||!b.v[13]))return new Response('cert_fields_required',{status:400,headers:H});
    await env.DB.prepare('INSERT INTO items(kind,v) VALUES(?,?)').bind(b.kind==='shop'?'shop':'product',JSON.stringify(b.v)).run();}
    return Response.json({ok:true});
  }
  if(path==='/ping'){
    if(!/^[a-z0-9-]{8,64}$/i.test(body))return new Response('bad',{status:400,headers:H});
    await env.DB.prepare('INSERT INTO opens VALUES(?,?,1) ON CONFLICT(device,day) DO UPDATE SET n=n+1').bind(body,day).run();
    return new Response('ok',{headers:H});
  }
  if(path==='/stats'){
    if(!env.ADMIN_PASSWORD||body!==env.ADMIN_PASSWORD)return new Response('no',{status:401});
    const s=await env.DB.prepare('SELECT COUNT(DISTINCT device) devices, SUM(n) opens, SUM(day=?1) today, SUM(CASE WHEN day=?1 THEN n ELSE 0 END) opensToday FROM opens').bind(day).first();
    return Response.json(s);
  }
  return new Response('not found',{status:404,headers:H});
}};
