import { fecharSessao } from "@/restaurante/sessao";

export async function POST() {
  await fecharSessao();
  return new Response(null, { status: 303, headers: { Location: "/entrar" } });
}
