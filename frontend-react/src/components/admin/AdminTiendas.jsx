import { useCallback, useEffect, useState } from "react";
import FormularioTienda from "./FormularioTienda";
import Aviso from "./Aviso";
import { useNotificaciones } from "../../context/NotificacionesContext";
import { useAdminApi } from "./useAdminApi";
import { eliminarTienda, listarProductos, listarTiendas } from "../../services/adminService";
import { urlMapa } from "../../utils/mapas";

/** Pestaña «Tiendas»: registrar, editar y eliminar tiendas (HU04.4). */
function AdminTiendas() {
  const ejecutar = useAdminApi();
  const { confirmar } = useNotificaciones();
  const [tiendas, setTiendas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);
  const [vista, setVista] = useState({ tipo: "lista" });
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [t, p] = await ejecutar((token) => Promise.all([listarTiendas(token), listarProductos(token)]));
      setTiendas(t);
      setProductos(p);
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setCargando(false);
    }
  }, [ejecutar]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const alGuardar = async (texto) => {
    setMensaje({ tipo: "ok", texto: `${texto} Los cambios ya se ven en las fichas de producto y en «Ver en mapa».` });
    setVista({ tipo: "lista" });
    setCargando(true);
    await cargar();
  };

  const eliminar = async (tienda) => {
    const acepta = await confirmar({
      titulo: "¿Eliminar la tienda?",
      texto: `«${tienda.nombre}» dejará de aparecer en los productos que la tenían. No se puede deshacer.`,
      confirmar: "Eliminar",
      peligro: true
    });
    if (!acepta) return;
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await ejecutar((token) => eliminarTienda(token, tienda.id_tienda));
      setMensaje({ tipo: "ok", texto: r.mensaje });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setOcupado(false);
    }
  };

  if (vista.tipo !== "lista") {
    return (
      <FormularioTienda
        key={vista.id ?? "nueva"}
        id={vista.tipo === "editar" ? vista.id : null}
        productos={productos}
        onGuardada={alGuardar}
        onCancelar={() => setVista({ tipo: "lista" })}
      />
    );
  }

  return (
    <section aria-labelledby="adm-tiendas-titulo">
      <div className="adm-barra">
        <h2 id="adm-tiendas-titulo">Tiendas ({tiendas.length})</h2>
        <button type="button" className="btn btn--acento" onClick={() => { setMensaje(null); setVista({ tipo: "nueva" }); }}>
          + Registrar tienda
        </button>
      </div>

      <Aviso mensaje={mensaje} />

      {cargando ? (
        <p className="catalog__status" role="status" aria-live="polite">Cargando tiendas…</p>
      ) : tiendas.length === 0 ? (
        <p className="empty" role="status">Todavía no hay tiendas. Registra la primera.</p>
      ) : (
        <div className="adm-tabla-caja">
          <table className="adm-tabla">
            <caption className="sr">Tiendas donde se consiguen los productos</caption>
            <thead>
              <tr>
                <th scope="col">Tienda</th>
                <th scope="col">Dirección</th>
                <th scope="col">Teléfono</th>
                <th scope="col">Horario</th>
                <th scope="col">Productos</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {tiendas.map((t) => {
                const direccion = [t.direccion, t.ciudad].filter(Boolean).join(", ");
                return (
                  <tr key={t.id_tienda}>
                    <td data-etiqueta="Tienda">
                      <strong>{t.nombre}</strong>
                      <small>
                        <a href={urlMapa(t)} target="_blank" rel="noopener noreferrer">
                          Ver en mapa<span className="sr"> de {t.nombre} (pestaña nueva)</span>
                        </a>
                      </small>
                    </td>
                    <td data-etiqueta="Dirección">{direccion || "—"}</td>
                    <td data-etiqueta="Teléfono">{t.telefono || "—"}</td>
                    <td data-etiqueta="Horario">{t.horario || "—"}</td>
                    <td data-etiqueta="Productos">{t.total_productos}</td>
                    <td data-etiqueta="Estado">
                      <span className={`adm-estado adm-estado--${t.activa ? "activo" : "inactivo"}`}>
                        {t.activa ? "Activa" : "Desactivada"}
                      </span>
                    </td>
                    <td data-etiqueta="Acciones">
                      <div className="adm-fila-acciones">
                        <button type="button" className="btn" disabled={ocupado} aria-label={`Editar ${t.nombre}`}
                          onClick={() => { setMensaje(null); setVista({ tipo: "editar", id: t.id_tienda }); }}>
                          Editar
                        </button>
                        <button type="button" className="btn adm-peligro" disabled={ocupado} aria-label={`Eliminar ${t.nombre}`}
                          onClick={() => eliminar(t)}>
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminTiendas;
