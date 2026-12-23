import type { Metadata } from "next";
import { FormularioEntrar } from "@/restaurante/formularios";
import { Moldura } from "@/restaurante/moldura";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaEntrar() {
  return (
    <Moldura titulo="Entrar na área do restaurante">
      <FormularioEntrar />
    </Moldura>
  );
}
