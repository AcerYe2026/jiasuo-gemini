export async function onRequestGet({ request, env }) {
  const auth = request.headers.get("authorization") || "";
  if (!env.GEMINI_ASK_KEY || auth !== "Bearer " + env.GEMINI_ASK_KEY) return new Response("unauthorized",{status:401});
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS gemini_chats(id INTEGER PRIMARY KEY AUTOINCREMENT,q TEXT,a TEXT,ts INTEGER)").run();
  const { results } = await env.DB.prepare("SELECT q,a,ts FROM gemini_chats WHERE uid=? ORDER BY id DESC LIMIT 100").bind(new URL(request.url).searchParams.get("uid")||"").all();
  return Response.json(results.reverse());
}
