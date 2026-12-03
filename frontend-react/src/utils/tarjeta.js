/**
 * Validaciones de tarjeta (solo en el navegador, sin cobro real).
 * Los datos de la tarjeta NUNCA se guardan: se usan para validar y se descartan.
 */
export const soloDigitos = (t) => String(t ?? "").replace(/\D/g, "");

export function marcaTarjeta(numero) {
  const n = soloDigitos(numero);
  if (/^4/.test(n)) return "Visa";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(n)) return "Mastercard";
  if (/^3[47]/.test(n)) return "American Express";
  return "";
}

const largoNumero = (marca) => (marca === "American Express" ? 15 : 16);
const largoCvv = (marca) => (marca === "American Express" ? 4 : 3);
export { largoCvv };

/** Algoritmo de Luhn: detecta números de tarjeta mal escritos. */
export function luhn(numero) {
  const n = soloDigitos(numero);
  let suma = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    suma += d;
  }
  return n.length > 0 && suma % 10 === 0;
}

/** "4111111111111111" -> "4111 1111 1111 1111" (Amex: 4-6-5). */
export function formatearNumero(valor) {
  const marca = marcaTarjeta(valor);
  const n = soloDigitos(valor).slice(0, largoNumero(marca));
  if (marca === "American Express") {
    return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)].filter(Boolean).join(" ");
  }
  return n.replace(/(.{4})/g, "$1 ").trim();
}

/** "1228" -> "12/28" */
export function formatearVencimiento(valor) {
  const n = soloDigitos(valor).slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
}

export function validarNumero(valor) {
  const n = soloDigitos(valor);
  if (!n) return "Escribe el número de tu tarjeta.";
  const marca = marcaTarjeta(n);
  if (!marca) return "Aceptamos Visa, Mastercard y American Express.";
  if (n.length !== largoNumero(marca) || !luhn(n)) return "El número de la tarjeta no es válido.";
  return "";
}

export function validarTitular(valor) {
  const t = String(valor ?? "").trim().replace(/\s+/g, " ");
  if (t.length < 3 || !/^[\p{L}][\p{L}\s.'-]*$/u.test(t)) {
    return "Escribe el nombre como aparece en la tarjeta.";
  }
  return "";
}

export function validarVencimiento(valor, ahora = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(String(valor ?? ""));
  if (!m) return "Usa el formato MM/AA.";
  const mes = Number(m[1]);
  const anio = 2000 + Number(m[2]);
  if (mes < 1 || mes > 12) return "El mes debe estar entre 01 y 12.";
  // Una tarjeta vence el último día del mes indicado.
  if (anio < ahora.getFullYear() || (anio === ahora.getFullYear() && mes < ahora.getMonth() + 1)) {
    return "La tarjeta ya venció.";
  }
  if (anio > ahora.getFullYear() + 20) return "Revisa el año de vencimiento.";
  return "";
}

export function validarCvv(valor, marca) {
  const n = soloDigitos(valor);
  const largo = largoCvv(marca);
  return n.length === largo && n === String(valor) ? "" : `El código tiene ${largo} dígitos.`;
}
