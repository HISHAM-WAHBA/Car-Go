// CAR GO smart oil assistant (Cloudflare Worker). Secret: ANTHROPIC_API_KEY
const SYS='أنت مساعد زيوت CAR GO في مصر. تجيب فقط عن زيت المحرك وإضافات المحرك والوقود. ابحث على الويب عن مواصفة الزيت لهذه السيارة، وفضّل دليل المالك وموقع الشركة المصنعة. إذا وجدت مصدرا موثوقا فاذكر اللزوجة والمواصفة (API/ACEA) والكمية إن وجدت، ثم شركات لديها منتج مطابق. إذا لم تجد فقل ذلك صراحة ولا تخمن. إذا نقصت الماركة أو الموديل أو السنة أو سعة المحرك فاسأل عنها. لا تشخص الأعطال ولا تذكر أسعارا. راع حالة المحرك وآخر زيت. أجب بلغة السؤال باختصار وبنص عادي دون تنسيق، وذكّر بأن دليل المالك هو المرجع.';
const H={'Access-Control-Allow-Origin':'*'};
export default {async fetch(req,env){
  if(req.method!=='POST')return new Response('CAR GO AI',{headers:H});
  try{const {q,car,state,last}=await req.json();
    const messages=[{role:'user',content:('السيارة: '+JSON.stringify(car)+'\nحالة المحرك: '+state+'\nآخر زيت: '+last+'\nالطلب: '+q).slice(0,900)}];
    let d;
    for(let i=0;i<3;i++){
      const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',
        headers:{'x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},
        body:JSON.stringify({model:'claude-sonnet-5-6',max_tokens:4000,system:SYS,messages,tools:[{type:'web_search_20250305',name:'web_search',max_uses:3}]})});
      if(!r.ok)throw 0;
      d=await r.json();
      if(d.stop_reason!=='pause_turn')break;
      messages.push({role:'assistant',content:d.content});
    }
    const text=d.content.filter(x=>x.type==='text');
    const answer=text.map(x=>x.text).join('').trim();
    const urls=[...new Set(text.flatMap(x=>(x.citations||[]).map(c=>c.url)).filter(Boolean))].slice(0,3);
    if(!answer)throw 0;
    return Response.json({answer:answer+(urls.length?'\n\nالمصادر:\n'+urls.join('\n'):'')},{headers:H});
  }catch(e){return new Response('error',{status:500,headers:H})}
}};
