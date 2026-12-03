const formato = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export const dinero = (n) => formato.format(Number(n) || 0);

/** Parte un monto en pesos y centavos para mostrarlo al estilo tienda: $149 ⁹⁰ */
export function partirPrecio(n) {
  const centavos = Math.round((Number(n) || 0) * 100);
  const pesos = Math.floor(centavos / 100);
  return {
    pesos: new Intl.NumberFormat("es-MX").format(pesos),
    centavos: String(centavos % 100).padStart(2, "0")
  };
}
