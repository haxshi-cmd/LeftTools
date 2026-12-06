import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useSearchParams } from "react-router-dom";
import { obtenerProductosConAgotados } from "../services/productosService";
import { agruparPorCategoria } from "../utils/categorias";
import {
  ORDENES, escribirFiltros, hayFiltrosActivos, leerFiltros, limitesPrecio
} from "../utils/filtrosProductos";
import "../styles/filtros.css";

// En pantallas anchas el panel cabe en el espacio vacío a un lado del catálogo;
// en las demás se superpone como cajón.
const CONSULTA_ANCHA = "(min-width: 1680px)";

function suscribirAncho(avisar) {
  const consulta = window.matchMedia(CONSULTA_ANCHA);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}
const leerAncho = () => window.matchMedia(CONSULTA_ANCHA).matches;

// Deja el rango de precio dentro de los límites y con "desde" no mayor que "hasta".
function valoresPrecio(borrador, limites) {
  const limitar = (texto, defecto) => {
    const numero = Number(texto);
    if (texto.trim() === "" || !Number.isFinite(numero)) return defecto;
    return Math.min(Math.max(numero, limites.min), limites.max);
  };
  let desde = limitar(borrador.desde, limites.min);
  let hasta = limitar(borrador.hasta, limites.max);
  if (desde > hasta) [desde, hasta] = [hasta, desde];
  return { desde, hasta };
}

function borradorDesde(params) {
  const filtros = leerFiltros(params);
  return {
    existencia: filtros.existencia,
    desde: filtros.min == null ? "" : String(filtros.min),
    hasta: filtros.max == null ? "" : String(filtros.max),
    categorias: filtros.categorias,
    orden: filtros.orden
  };
}

/**
 * Selector de orden (HU02.3): un rectángulo que muestra el criterio actual y,
 * al pulsarlo, despliega la lista encima del panel (no mueve nada de lo de abajo).
 */
function SelectorOrden({ valor, onCambiar }) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const botonRef = useRef(null);
  const listaRef = useRef(null);
  const actual = ORDENES.find((o) => o.valor === valor) ?? ORDENES[0];

  useEffect(() => {
    if (abierto) listaRef.current?.querySelector('[aria-selected="true"]')?.focus();
  }, [abierto]);

  function elegir(nuevo) {
    onCambiar(nuevo);
    setAbierto(false);
    botonRef.current?.focus();
  }

  function alTeclearOpcion(evento, indice) {
    const opciones = [...listaRef.current.children];
    const ir = (i) => {
      evento.preventDefault();
      opciones[(i + opciones.length) % opciones.length].focus();
    };
    if (evento.key === "ArrowDown") ir(indice + 1);
    else if (evento.key === "ArrowUp") ir(indice - 1);
    else if (evento.key === "Home") ir(0);
    else if (evento.key === "End") ir(opciones.length - 1);
    else if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      elegir(ORDENES[indice].valor);
    } else if (evento.key === "Escape") {
      evento.stopPropagation(); // cierra la lista, no el panel
      setAbierto(false);
      botonRef.current?.focus();
    }
  }

  return (
    <div
      className="filtros__selector"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
    >
      <span id={`${id}-etiqueta`} className="filtros__etiqueta">Ordenar por</span>
      <button
        ref={botonRef}
        id={`${id}-boton`}
        type="button"
        className="filtros__combo"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-labelledby={`${id}-etiqueta ${id}-boton`}
        onClick={() => setAbierto((a) => !a)}
      >
        <span>{actual.etiqueta}</span>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {abierto && (
        <ul ref={listaRef} className="filtros__lista" role="listbox" aria-labelledby={`${id}-etiqueta`}>
          {ORDENES.map((opcion, indice) => (
            <li
              key={opcion.etiqueta}
              role="option"
              tabIndex={-1}
              aria-selected={opcion.valor === valor}
              onClick={() => elegir(opcion.valor)}
              onKeyDown={(e) => alTeclearOpcion(e, indice)}
            >
              {opcion.etiqueta}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Contenido del panel: Estatus, Precio y Categoría, con "Aplicar" y "Limpiar" al final. */
function ContenidoFiltros({ id, modo, onCerrar }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tituloRef = useRef(null);
  const panelRef = useRef(null);
  const [estado, setEstado] = useState({ cargando: true, productos: [], error: false });
  // Lo que se elige aquí no cambia nada hasta pulsar "Aplicar".
  const [borrador, setBorrador] = useState(() => borradorDesde(params));

  useEffect(() => {
    let activo = true;
    obtenerProductosConAgotados()
      .then((productos) => activo && setEstado({ cargando: false, productos, error: false }))
      .catch(() => activo && setEstado({ cargando: false, productos: [], error: true }));
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    tituloRef.current?.focus();
    panelRef.current?.scrollIntoView({ block: "nearest" }); // que se vea completo (incluidos los botones)
  }, []);

  const { cargando, productos, error } = estado;
  const limites = limitesPrecio(productos);
  const categorias = agruparPorCategoria(productos)
    .map((grupo) => grupo.nombre)
    .sort((a, b) => a.localeCompare(b, "es"));
  const { desde, hasta } = valoresPrecio(borrador, limites);
  const sinRango = limites.max <= limites.min;
  const ancho = Math.max(limites.max - limites.min, 1);
  const inicio = ((desde - limites.min) / ancho) * 100;
  const fin = ((hasta - limites.min) / ancho) * 100;

  function cambiarBarra(lado, evento) {
    const valor = Number(evento.target.value);
    setBorrador((actual) => ({
      ...actual,
      ...(lado === "desde"
        ? { desde: String(Math.min(valor, hasta)) }
        : { hasta: String(Math.max(valor, desde)) })
    }));
  }

  function escribirPrecio(lado, evento) {
    setBorrador((actual) => ({ ...actual, [lado]: evento.target.value }));
  }

  // Al salir de un cuadro se corrige lo escrito (fuera de rango o invertido).
  function corregirPrecio() {
    setBorrador((actual) => {
      const valores = valoresPrecio(actual, limites);
      return {
        ...actual,
        desde: actual.desde.trim() === "" ? "" : String(valores.desde),
        hasta: actual.hasta.trim() === "" ? "" : String(valores.hasta)
      };
    });
  }

  function alternarCategoria(nombre) {
    setBorrador((actual) => ({
      ...actual,
      categorias: actual.categorias.includes(nombre)
        ? actual.categorias.filter((c) => c !== nombre)
        : [...actual.categorias, nombre]
    }));
  }

  function limpiar() {
    setBorrador({ existencia: true, desde: "", hasta: "", categorias: [], orden: "" });
  }

  function aplicar(evento) {
    evento.preventDefault();
    const filtros = {
      existencia: borrador.existencia,
      min: desde > limites.min ? desde : null,
      max: hasta < limites.max ? hasta : null,
      categorias: borrador.categorias,
      orden: borrador.orden
    };
    navigate(`/buscar?${escribirFiltros(params, filtros).toString()}`);
    onCerrar();
  }

  return (
    <aside
      ref={panelRef}
      id={id}
      className={`filtros__panel filtros__panel--${modo}`}
      aria-labelledby={`${id}-titulo`}
      {...(modo === "cajon" ? { role: "dialog", "aria-modal": "true" } : {})}
    >
      <form className="filtros__form" onSubmit={aplicar}>
        <div className="filtros__cabeza">
          <h2 id={`${id}-titulo`} ref={tituloRef} tabIndex={-1}>Filtros</h2>
          <button type="button" className="filtros__cerrar" onClick={onCerrar} aria-label="Cerrar filtros">
            ✕
          </button>
        </div>

        <div className="filtros__orden">
          <SelectorOrden
            valor={borrador.orden}
            onCambiar={(orden) => setBorrador((actual) => ({ ...actual, orden }))}
          />
        </div>

        <div className="filtros__cuerpo">
          <fieldset className="filtros__seccion">
            <legend>Estatus</legend>
            <label className="filtros__opcion">
              <input
                type="checkbox"
                checked={borrador.existencia}
                onChange={(e) => setBorrador((actual) => ({ ...actual, existencia: e.target.checked }))}
              />
              <span>En existencia</span>
            </label>
          </fieldset>

          <fieldset className="filtros__seccion">
            <legend>Precio</legend>
            {cargando && <p className="filtros__nota">Cargando…</p>}
            {error && <p className="filtros__nota" role="alert">No se pudieron cargar los precios.</p>}
            {!cargando && !error && (
              <>
                <div
                  className="filtros__rango"
                  style={{ "--inicio": `${inicio}%`, "--fin": `${fin}%` }}
                >
                  <div className="filtros__pista"><span className="filtros__relleno" /></div>
                  <input
                    type="range"
                    aria-label="Precio mínimo"
                    min={limites.min}
                    max={limites.max}
                    value={desde}
                    disabled={sinRango}
                    onChange={(e) => cambiarBarra("desde", e)}
                    style={{ zIndex: desde > (limites.min + limites.max) / 2 ? 3 : 1 }}
                  />
                  <input
                    type="range"
                    aria-label="Precio máximo"
                    min={limites.min}
                    max={limites.max}
                    value={hasta}
                    disabled={sinRango}
                    onChange={(e) => cambiarBarra("hasta", e)}
                    style={{ zIndex: 2 }}
                  />
                </div>

                <div className="filtros__precios">
                  <label>
                    <span>Desde</span>
                    <span className="filtros__dinero">
                      <b aria-hidden="true">$</b>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={limites.min}
                        max={limites.max}
                        placeholder={String(limites.min)}
                        value={borrador.desde}
                        onChange={(e) => escribirPrecio("desde", e)}
                        onBlur={corregirPrecio}
                      />
                    </span>
                  </label>
                  <label>
                    <span>Hasta</span>
                    <span className="filtros__dinero">
                      <b aria-hidden="true">$</b>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={limites.min}
                        max={limites.max}
                        placeholder={String(limites.max)}
                        value={borrador.hasta}
                        onChange={(e) => escribirPrecio("hasta", e)}
                        onBlur={corregirPrecio}
                      />
                    </span>
                  </label>
                </div>
              </>
            )}
          </fieldset>

          <fieldset className="filtros__seccion">
            <legend>Categoría</legend>
            {cargando && <p className="filtros__nota">Cargando…</p>}
            {error && <p className="filtros__nota" role="alert">No se pudieron cargar las categorías.</p>}
            {categorias.map((nombre) => (
              <label key={nombre} className="filtros__opcion">
                <input
                  type="checkbox"
                  checked={borrador.categorias.includes(nombre)}
                  onChange={() => alternarCategoria(nombre)}
                />
                <span>{nombre}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="filtros__acciones">
          <button type="submit" className="btn btn--acento" disabled={cargando}>Aplicar</button>
          <button type="button" className="btn" onClick={limpiar}>Limpiar</button>
        </div>
      </form>
    </aside>
  );
}

/**
 * Panel de filtros (HU02.2). Aparece oculto; el botón circular lo muestra u oculta.
 * Va dentro de una sección con posición relativa (ver filtros.css): el botón queda
 * en su esquina y, en pantallas anchas, el panel ocupa el espacio vacío a un lado.
 */
function PanelFiltros() {
  const [params] = useSearchParams();
  const [abierto, setAbierto] = useState(false);
  const idPanel = useId();
  const botonRef = useRef(null);
  const ancho = useSyncExternalStore(suscribirAncho, leerAncho, () => false);
  const activos = hayFiltrosActivos(leerFiltros(params));

  function cerrar() {
    setAbierto(false);
    botonRef.current?.focus();
  }

  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (evento) => {
      if (evento.key === "Escape") setAbierto(false);
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [abierto]);

  // key: si cambia la dirección, el borrador vuelve a leerse de ella.
  const contenido = (
    <ContenidoFiltros
      key={params.toString()}
      id={idPanel}
      modo={ancho ? "margen" : "cajon"}
      onCerrar={cerrar}
    />
  );

  return (
    <div className="filtros">
      <button
        ref={botonRef}
        type="button"
        className="filtros__boton"
        aria-expanded={abierto}
        aria-controls={idPanel}
        aria-label={`${abierto ? "Ocultar" : "Mostrar"} filtros${activos ? " (hay filtros activos)" : ""}`}
        title={abierto ? "Ocultar filtros" : "Mostrar filtros"}
        data-activo={activos ? "" : undefined}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
          <path d="M3 5h18l-7 8v6l-4-2v-4L3 5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </button>

      {abierto && ancho && <div className="filtros__carril">{contenido}</div>}
      {abierto && !ancho &&
        createPortal(
          <>
            <div className="filtros__fondo" onClick={cerrar} aria-hidden="true" />
            {contenido}
          </>,
          document.body
        )}
    </div>
  );
}

export default PanelFiltros;
