import { useMemo, useState } from "react";

const normalizar = (t) =>
  String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Elige elementos de una lista (tiendas o productos) y marca si están disponibles.
 *   items: [{ id, nombre, detalle? }]      valor: [{ id, disponible }]
 */
function SelectorRelaciones({ idBase, titulo, ayuda, items, valor, onChange, vacio }) {
  const [filtro, setFiltro] = useState("");
  const elegidos = useMemo(() => new Map(valor.map((r) => [r.id, r])), [valor]);

  const buscado = normalizar(filtro);
  const visibles = items.filter((i) => normalizar(`${i.nombre} ${i.detalle ?? ""}`).includes(buscado));

  const alternar = (id) =>
    onChange(elegidos.has(id) ? valor.filter((r) => r.id !== id) : [...valor, { id, disponible: true }]);
  const poner = (id, disponible) => onChange(valor.map((r) => (r.id === id ? { ...r, disponible } : r)));

  return (
    <fieldset className="adm-selector">
      <legend>
        {titulo} <span className="adm-selector__n">({valor.length} elegidas)</span>
      </legend>
      {ayuda && <p className="campo__ayuda">{ayuda}</p>}

      {items.length === 0 ? (
        <p className="adm-vacio">{vacio}</p>
      ) : (
        <>
          <div className="campo">
            <label htmlFor={`${idBase}-filtro`} className="sr">
              Buscar en {titulo.toLowerCase()}
            </label>
            <input
              id={`${idBase}-filtro`}
              type="search"
              placeholder="Buscar…"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            />
          </div>

          <ul className="adm-selector__lista">
            {visibles.map((item) => {
              const rel = elegidos.get(item.id);
              return (
                <li key={item.id} className={rel ? "is-elegido" : undefined}>
                  <label className="adm-check">
                    <input type="checkbox" checked={Boolean(rel)} onChange={() => alternar(item.id)} />
                    <span>
                      {item.nombre}
                      {item.detalle && <small> · {item.detalle}</small>}
                    </span>
                  </label>
                  {rel && (
                    <label className="adm-check adm-check--sec">
                      <input
                        type="checkbox"
                        checked={rel.disponible}
                        onChange={(e) => poner(item.id, e.target.checked)}
                      />
                      <span>Disponible</span>
                    </label>
                  )}
                </li>
              );
            })}
            {visibles.length === 0 && <li className="adm-vacio">Sin resultados para “{filtro}”.</li>}
          </ul>
        </>
      )}
    </fieldset>
  );
}

export default SelectorRelaciones;
