import { getStore } from "@netlify/blobs";
export const config = { path: "/api" };
const ok = (x) => Response.json(x);
const erro = (s) => new Response("erro", { status: s });
export default async (req) => {
  const db = getStore({ name: "guia", consistency: "strong" });
  if (req.method === "GET") {
    const { blobs } = await db.list({ prefix: "v/" });
    const notas = {};
    await Promise.all(blobs.map(async (b) => { notas[b.key.slice(2)] = await db.get(b.key, { type: "json" }); }));
    return ok({ dados: await db.get("dados", { type: "json" }), notas });
  }
  if (req.method !== "POST") return erro(405);
  let c;
  try { c = await req.json(); } catch { return erro(400); }
  if (c.acao === "nota") {
    if (!/^[a-z0-9]{8,40}$/.test(c.uid) || !/^a\d{1,20}$/.test(c.id) || ![1,2,3,4,5].includes(c.n)) return erro(400);
    const v = (await db.get("v/" + c.uid, { type: "json" })) || {};
    v[c.id] = c.n;
    await db.setJSON("v/" + c.uid, v);
    return ok({});
  }
  const senha = process.env.ADMIN_SENHA;
  if (!senha || c.senha !== senha) {
    await new Promise((r) => setTimeout(r, 1500));
    return erro(401);
  }
  if (c.acao === "salvar") {
    if (!Array.isArray(c.dados?.estabelecimentos)) return erro(400);
    await db.setJSON("dados", c.dados);
  }
  return ok({});
};
