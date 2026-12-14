// Cloudflare Pages Function: POST /api/log -> Discord. Runs on the server, so visitors never see the webhook.
// Optional: set a DISCORD_WEBHOOK variable in Cloudflare and delete the URL below.
const WEBHOOK = "https://discord.com/api/webhooks/1509287116444795110/q-UGMJ0C0gqrakethXUteZYIHw1Sfy6TK76rsHK5YM4V38-ulHi5asmWjPEOAbpoY7Nl";

export async function onRequestPost({ request, env }) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  let d;
  try {
    const t = await request.text();
    if (t.length > 8000) return new Response(null, { status: 413 });
    d = JSON.parse(t);
  } catch (e) { return new Response(null, { status: 400 }); }
  const clean = (v, n) => String(v || "").replace(/```/g, "'''").slice(0, n);
  const country = (request.cf && request.cf.country) || "??";
  const content = `**${clean(d.page, 150)}** | ${country} | visitor \`${clean(d.sid, 8)}\`\n${clean(d.ua, 200)} | ${clean(d.screen, 20)}\n\`\`\`\n${clean(d.lines, 1500)}\n\`\`\``;
  const r = await fetch(env.DISCORD_WEBHOOK || WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, allowed_mentions: { parse: [] } })
  });
  if (!r.ok) console.log("Discord refused the log:", r.status);
  return new Response(null, { status: r.ok ? 204 : 502 });
}
