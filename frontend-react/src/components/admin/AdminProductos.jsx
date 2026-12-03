import { useCallback, useEffect, useMemo, useState } from "react";
import FormularioProducto from "./FormularioProducto";
import Aviso from "./Aviso";
import { useNotificaciones } from "../../context/NotificacionesContext";
import { dinero, useAdminApi } from "./useAdminApi";
import {
  actualizarDisponibilidad, eliminarProducto, listarCategorias, listarProductos, listarTiendas
} from "../../services/adminService";
import { ESTADOS, errorDisponibilidad, errorPrecio, errorStock } from "../../utils/validacionesAdmin";

const normalizar = (t) =>
  String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Una fila de la tabla. Además de editar / eliminar, deja cambiar el precio,
 * las existencias y el estado ahí mismo (HU04.5) y guardar solo esa fila.
 * Al guardar, la fila se vuelve a crear (por su `key`) con los datos nuevos.
 */
function FilaProducto({ producto, ocupado, onEditar, onEliminar, onGuardarDisponibilidad }) {
  const guardado = {
    precio: String(Number(producto.precio)),
    stock: String(producto.stock),
    estado: producto.estado
  };
  const [borrador, setBorrador] = useState(guardado);

  const errorFila =
    errorPrecio(borrador.precio) ||
    errorStock(borrador.stock) ||
    errorDisponibilidad(borrador.estado, borrador.stock);
  const hayCambios = Object.keys(guardado).some((k) => guardado[k] !== borrador[k].trim());
  const nombreFila = producto.nombre;

  const poner = (campo) => (e) => setBorrador((b) => ({ ...b, [campo]: e.target.value }));
  const ponerEstado = (e) => {
    const estado = e.target.value;
    setBorrador((b) => ({ ...b, estado, stock: estado === "agotado" ? "0" : b.stock }));
  };

  const guardar = () => {
    const cambios = {};
    if (guardado.precio !== borrador.precio.trim()) cambios.precio = borrador.precio.trim();
    if (guardado.stock !== borrador.stock.trim()) cambios.stock = Number(borrador.stock);
    if (guardado.estado !== borrador.estado) cambios.estado = borrador.estado;
    onGuardarDisponibilidad(producto, cambios);
  };

  return (
    <tr>
      <td data-etiqueta="Producto">
        <div className="adm-prod">
          {producto.imagen_url ? (
            <img src={producto.imagen_url} alt="" loading="lazy" width="44" height="44" />
          ) : (
            <span className="adm-prod__sin" aria-hidden="true">🛠</span>
          )}
          <div>
            <strong>{producto.nombre}</strong>
            <small>
              #{producto.id_producto}{producto.marca ? ` · ${producto.marca}` : ""}
            </small>
          </div>
        </div>
      </td>
      <td data-etiqueta="Categoría">
        {producto.categoria}
        {!producto.categoria_activa && <small className="adm-nota"> (desactivada: oculto en el catálogo)</small>}
      </td>
      <td data-etiqueta="Precio">
        <label className="sr" htmlFor={`precio-${producto.id_producto}`}>Precio de {nombreFila}</label>
        <input id={`precio-${producto.id_producto}`} className="adm-mini" inputMode="decimal"
          value={borrador.precio} onChange={poner("precio")} aria-invalid={errorPrecio(borrador.precio) ? "true" : undefined}
          title={dinero.format(Number(producto.precio))} />
      </td>
      <td data-etiqueta="Existencias">
        <label className="sr" htmlFor={`stock-${producto.id_producto}`}>Existencias de {nombreFila}</label>
        <input id={`stock-${producto.id_producto}`} className="adm-mini adm-mini--corto" inputMode="numeric"
          value={borrador.stock} onChange={poner("stock")} aria-invalid={errorStock(borrador.stock) ? "true" : undefined} />
      </td>
      <td data-etiqueta="Estado">
        <label className="sr" htmlFor={`estado-${producto.id_producto}`}>Estado de {nombreFila}</label>
        <select id={`estado-${producto.id_producto}`} className="adm-mini" value={borrador.estado} onChange={ponerEstado}>
          {ESTADOS.map((s) => (
            <option key={s.valor} value={s.valor}>{s.etiqueta}</option>
          ))}
        </select>
      </td>
      <td data-etiqueta="Tiendas">{producto.total_tiendas}</td>
      <td data-etiqueta="Acciones">
        <div className="adm-fila-acciones">
          <button type="button" className="btn btn--acento" onClick={guardar}
            disabled={!hayCambios || Boolean(errorFila) || ocupado}
            aria-label={`Guardar precio y disponibilidad de ${nombreFila}`}>
            Guardar
          </button>
          <button type="button" className="btn" onClick={() => onEditar(producto.id_producto)} disabled={ocupado}
            aria-label={`Editar ${nombreFila}`}>
            Editar
          </button>
          <button type="button" className="btn adm-peligro" onClick={() => onEliminar(producto)} disabled={ocupado}
            aria-label={`Eliminar ${nombreFila}`}>
            Eliminar
          </button>
        </div>
        {hayCambios && errorFila && <p className="campo__error" role="alert">{errorFila}</p>}
      </td>
    </tr>
  );
}

/** Pestaña «Productos»: lista, registro, edición, eliminación y precio/disponibilidad. */
function AdminProductos() {
  const ejecutar = useAdminApi();
  const { confirmar } = useNotificaciones();

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [tiendas, setTiendas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [vista, setVista] = useState({ tipo: "lista" }); // lista | nuevo | editar (con id)
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");

  const cargar = useCallback(async () => {
    try {
      const [p, c, t] = await ejecutar((token) =>
        Promise.all([listarProductos(token), listarCategorias(token), listarTiendas(token)])
      );
      setProductos(p);
      setCategorias(c);
      setTiendas(t);
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setCargando(false);
    }
  }, [ejecutar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda);
    return productos.filter(
      (p) =>
        (!q || normalizar(`${p.nombre} ${p.marca ?? ""} ${p.categoria}`).includes(q)) &&
        (!filtroEstado || p.estado === filtroEstado) &&
        (!filtroCategoria || String(p.id_categoria) === filtroCategoria)
    );
  }, [productos, busqueda, filtroEstado, filtroCategoria]);

  const alGuardar = async (texto, datos) => {
    const visible = datos && datos.estado !== "inactivo";
    setMensaje({
      tipo: "ok",
      texto: visible ? `${texto} Ya aparece en el catálogo.` : `${texto} Está inactivo, así que no se ve en el catálogo.`,
      enlace: visible ? { a: `/producto/${datos.id_producto}`, texto: "Ver la ficha" } : undefined
    });
    setVista({ tipo: "lista" });
    setCargando(true);
    await cargar();
  };

  const guardarDisponibilidad = async (producto, cambios) => {
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await ejecutar((token) => actualizarDisponibilidad(token, producto.id_producto, cambios));
      setProductos((lista) =>
        lista.map((p) => (p.id_producto === producto.id_producto ? { ...p, ...r.datos } : p))
      );
      setMensaje({
        tipo: "ok",
        texto: `«${producto.nombre}» actualizado: ya se ve así en el catálogo y en su ficha.`,
        enlace: r.datos.estado !== "inactivo" ? { a: `/producto/${producto.id_producto}`, texto: "Ver la ficha" } : undefined
      });
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setOcupado(false);
    }
  };

  const eliminar = async (producto) => {
    const acepta = await confirmar({
      titulo: "¿Eliminar el producto?",
      texto: `«${producto.nombre}» se quitará del catálogo. Esta acción no se puede deshacer.`,
      confirmar: "Eliminar",
      peligro: true
    });
    if (!acepta) return;
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await ejecutar((token) => eliminarProducto(token, producto.id_producto));
      setProductos((lista) => lista.filter((p) => p.id_producto !== producto.id_producto));
      setMensaje({ tipo: "ok", texto: r.mensaje });
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setOcupado(false);
    }
  };

  if (vista.tipo !== "lista") {
    return (
      <FormularioProducto
        key={vista.id ?? "nuevo"}
        id={vista.tipo === "editar" ? vista.id : null}
        categorias={categorias}
        tiendas={tiendas}
        onGuardado={alGuardar}
        onCancelar={() => setVista({ tipo: "lista" })}
      />
    );
  }

  return (
    <section aria-labelledby="adm-productos-titulo">
      <div className="adm-barra">
        <h2 id="adm-productos-titulo">Productos ({productos.length})</h2>
        <button type="button" className="btn btn--acento" onClick={() => { setMensaje(null); setVista({ tipo: "nuevo" }); }}>
          + Registrar producto
        </button>
      </div>

      <Aviso mensaje={mensaje} />

      <div className="adm-filtros">
        <div className="campo">
          <label htmlFor="adm-buscar-prod">Buscar</label>
          <input id="adm-buscar-prod" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Nombre, marca o categoría" />
        </div>
        <div className="campo">
          <label htmlFor="adm-filtro-estado">Estado</label>
          <select id="adm-filtro-estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((s) => <option key={s.valor} value={s.valor}>{s.etiqueta}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="adm-filtro-cat">Categoría</label>
          <select id="adm-filtro-cat" value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
            <option value="">Todas</option>
            {categorias.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>)}
          </select>
        </div>
      </div>

      {cargando ? (
        <p className="catalog__status" role="status" aria-live="polite">Cargando productos…</p>
      ) : visibles.length === 0 ? (
        <p className="empty" role="status">
          {productos.length === 0 ? "Todavía no hay productos. Registra el primero." : "Ningún producto coincide con la búsqueda."}
        </p>
      ) : (
        <div className="adm-tabla-caja">
          <table className="adm-tabla">
            <caption className="sr">
              Productos. Cambia el precio, las existencias o el estado y pulsa Guardar en esa fila.
            </caption>
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Precio (MXN)</th>
                <th scope="col">Existencias</th>
                <th scope="col">Estado</th>
                <th scope="col">Tiendas</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <FilaProducto
                  key={`${p.id_producto}-${p.precio}-${p.stock}-${p.estado}`}
                  producto={p}
                  ocupado={ocupado}
                  onEditar={(id) => { setMensaje(null); setVista({ tipo: "editar", id }); }}
                  onEliminar={eliminar}
                  onGuardarDisponibilidad={guardarDisponibilidad}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminProductos;
