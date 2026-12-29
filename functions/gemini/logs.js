export async function onRequestGet({ request, env }) {
  const pw = new URL(request.url).searchParams.get("pw") || "";
  if (!env.ADMIN_PASSWORD || pw.trim() !== env.ADMIN_PASSWORD.trim()) return new Response("unauthorized",{status:401});
  try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN model TEXT").run()}catch(e){} try{await env.DB.prepare("ALTER TABLE gemini_chats ADD COLUMN deep INTEGER").run()}catch(e){} const { results } = await env.DB.prepare("SELECT q,a,ts,uid,ip,ua,model,deep FROM gemini_chats ORDER BY id DESC LIMIT 200").all();
  return Response.json(results);
}
