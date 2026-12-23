/** Campos de texto do formulário, sem os internos do React. */
export const textos = (form: FormData) =>
  Object.fromEntries(
    [...form].filter(
      (par): par is [string, string] =>
        typeof par[1] === "string" && !par[0].startsWith("$"),
    ),
  );
