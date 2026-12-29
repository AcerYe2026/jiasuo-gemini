export async function onRequestGet({ request, env }) {
  const auth = request.headers.get("authorization") || "";
  if (!env.GEMINI_ASK_KEY || auth !== "Bearer " + env.GEMINI_ASK_KEY) return new Response("unauthorized",{status:401});
  const uid = new URL(request.url).searchParams.get("uid") || "";
  const start = new Date(); start.setUTCHours(0,0,0,0);
  let used=0,mine=0;
  try{
    used=(await env.DB.prepare("SELECT COUNT(*) c FROM gemini_chats WHERE ts>=?").bind(start.getTime()).first()).c;
    mine=(await env.DB.prepare("SELECT COUNT(*) c FROM gemini_chats WHERE ts>=? AND uid=?").bind(start.getTime(),uid).first()).c;
  }catch(e){}
  return Response.json({used,mine,limit:500,remaining:Math.max(0,500-used)});
}
