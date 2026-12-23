import { montarRegistro } from "@/restaurante/registro";
import { mesasAtuais, periodosDoMes } from "@/restaurante/salao";
import { restauranteAtual } from "@/restaurante/sessao";

export async function GET() {
  const restaurante = await restauranteAtual();
  const [mesas, periodos] = await Promise.all([mesasAtuais(), periodosDoMes()]);
  return new Response(
    montarRegistro(restaurante, mesas, periodos, new Date()),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="registro-do-restaurante.csv"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}
