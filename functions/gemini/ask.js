export async function onRequestPost({ request, env }) {
  const auth = request.headers.get("authorization") || "";
  if (!env.GEMINI_ASK_KEY || auth !== "Bearer " + env.GEMINI_ASK_KEY)
    return new Response("unauthorized", { status: 401 });
  const body = await request.text();
  let text, status=200;
  const bj=JSON.parse(body);
  const today=new Date(Date.now()+8*3600e3).toISOString().slice(0,10);
  let ctx="今天是北京时间"+today+"。";
  if(bj.search){try{const q=encodeURIComponent(bj.q||"");const rr=await fetch("https://www.bing.com/news/search?format=rss&q="+q,{headers:{"user-agent":"Mozilla/5.0"}});const xml=await rr.text();const items=[...xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>[\s\S]*?<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/g)].slice(0,5);ctx+="联网搜索结果："+items.map(m=>m[1]+" "+m[2]).join("；").slice(0,2000);}catch(e){}}
  if(bj.model==="sensenova"){
    const r=await fetch("https://token.sensenova.cn/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+env.SENSENOVA_KEY},body:JSON.stringify({model:bj.smodel||"deepseek-flash",messages:[{role:"system",content:"用中文回答，公式用LaTeX，不要Markdown标题。"+ctx},{role:"user",content:(bj.q||bj.question||"")+"\n"+ctx}]})});
    const j=await r.json().catch(()=>({}));const ans=j.choices?.[0]?.message?.content||("SenseNova错误："+JSON.stringify(j).slice(0,200));
    return new Response(ans,{headers:{"content-type":"text/plain;charset=utf-8"}});
  }
  if(bj.model&&bj.model.startsWith("coarena:")){
    const r=await fetch("https://coarena.ai/api/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json","user-agent":"Mozilla/5.0",authorization:"Bearer "+env.COARENA_KEY},body:JSON.stringify({model:bj.model.slice(8),messages:[{role:"system",content:"用中文回答，公式用LaTeX，不要Markdown标题。"+ctx},{role:"user",content:(bj.q||bj.question||"")+"\n"+ctx}]})});
    const d=await r.json().catch(()=>({}));
    text=d.choices?.[0]?.message?.content||("免费AI返回错误："+(d.error?.message||r.status));
    status=r.ok?200:r.status;
  }else{
    const r = await fetch("https://acer-gemini-api.feng32431.workers.dev/gemini/ask", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: auth },
      body:JSON.stringify({...bj,q:(bj.q||"")+"\n"+ctx}),
    });
    text=await r.text(); status=r.status;
  } try{await env.DB.prepare("CREATE TABLE IF NOT EXISTS gemini_chats(id INTEGER PRIMARY KEY AUTOINCREMENT,q TEXT,a TEXT,ts INTEGER,uid TEXT)").run(); try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN uid TEXT").run();}catch(e){} try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN ip TEXT").run();}catch(e){} try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN ua TEXT").run();}catch(e){} try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN model TEXT").run();}catch(e){} try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN deep INTEGER").run();}catch(e){} const b=JSON.parse(body);const q=b.q;const uid=(b.uid||"").slice(0,64); await env.DB.prepare("INSERT INTO gemini_chats(q,a,ts,uid,ip,ua,model,deep) VALUES(?,?,?,?,?,?,?,?)").bind(q,text,Date.now(),uid,request.headers.get("cf-connecting-ip")||"",request.headers.get("user-agent")||"",b.deep?"gemini-3.5-flash(深度)":(b.model||"gemini-3.5-flash-lite"),b.deep?1:0).run();}catch(e){} return new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}
