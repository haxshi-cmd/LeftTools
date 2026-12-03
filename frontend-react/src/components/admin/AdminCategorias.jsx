import { useCallback, useEffect, useId, useState } from "react";
import CampoAdmin from "./CampoAdmin";
import Aviso from "./Aviso";
import { useNotificaciones } from "../../context/NotificacionesContext";
import { useAdminApi } from "./useAdminApi";
import {
  actualizarCategoria, crearCategoria, eliminarCategoria, listarCategorias
} from "../../services/adminService";
import { validarCategoria } from "../../utils/validacionesAdmin";

/** Formulario de categoría (HU04.3): crear (categoria = null) o editar. */
function FormularioCategoria({ categoria, onGuardada, onCancelar }) {
  const ejecutar = useAdminApi();
  const idBase = useId();
  const [valores, setValores] = useState({
    nombre: categoria?.nombre ?? "",
    descripcion: categoria?.descripcion ?? "",
    activa: categoria ? Boolean(categoria.activa) : true
  });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setValores((v) => ({ ...v, [name]: type === "checkbox" ? checked : value }));
    setMensaje(null);
    setErrores((a) => ({ ...a, [name]: undefined }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const encontrados = validarCategoria(valores);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      e.currentTarget.elements[primero]?.focus();
      return;
    }

    setGuardando(true);
    try {
      const cuerpo = { ...valores, nombre: valores.nombre.trim(), descripcion: valores.descripcion.trim() };
      const r = await ejecutar((token) =>
        categoria ? actualizarCategoria(token, categoria.id_categoria, cuerpo) : crearCategoria(token, cuerpo)
      );
      onGuardada(r.mensaje);
    } catch (err) {
      setErrores(err.campos ?? {});
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  const productosAfectados = categoria?.total_productos ?? 0;

  return (
    <form className="adm-form" onSubmit={enviar} noValidate aria-labelledby={`${idBase}-titulo`}>
      <h3 id={`${idBase}-titulo`}>{categoria ? `Editar categoría «${categoria.nombre}»` : "Nueva categoría"}</h3>

      <CampoAdmin idBase={idBase} nombre="nombre" etiqueta="Nombre" value={valores.nombre}
        onChange={cambiar} error={errores.nombre} maxLength={100} required autoComplete="off" />
      <CampoAdmin idBase={idBase} nombre="descripcion" etiqueta="Descripción" opcional value={valores.descripcion}
        onChange={cambiar} error={errores.descripcion} maxLength={255} autoComplete="off" />

      <label className="adm-check">
        <input type="checkbox" name="activa" checked={valores.activa} onChange={cambiar} />
        <span>Categoría activa (visible en el catálogo)</span>
      </label>
      {!valores.activa && productosAfectados > 0 && (
        <p className="adm-nota">
          Si la desactivas, sus {productosAfectados} producto{productosAfectados === 1 ? "" : "s"} dejarán de verse en el catálogo.
        </p>
      )}

      <Aviso mensaje={mensaje} />

      <div className="adm-acciones">
        <button type="submit" className="btn btn--acento" disabled={guardando}>
          {guardando ? "Guardando…" : categoria ? "Guardar cambios" : "Crear categoría"}
        </button>
        <button type="button" className="btn" onClick={onCancelar} disabled={guardando}>Cancelar</button>
      </div>
    </form>
  );
}

/** Pestaña «Categorías»: crear, editar y eliminar (HU04.3). */
function AdminCategorias() {
  const ejecutar = useAdminApi();
  const { confirmar } = useNotificaciones();
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);
  const [formulario, setFormulario] = useState(null); // null | { categoria: objeto | null }
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setCategorias(await ejecutar((token) => listarCategorias(token)));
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
    setMensaje({ tipo: "ok", texto });
    setFormulario(null);
    await cargar();
  };

  const eliminar = async (categoria) => {
    const acepta = await confirmar({
      titulo: "¿Eliminar la categoría?",
      texto: `«${categoria.nombre}» se eliminará. Esta acción no se puede deshacer.`,
      confirmar: "Eliminar",
      peligro: true
    });
    if (!acepta) return;
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await ejecutar((token) => eliminarCategoria(token, categoria.id_categoria));
      setMensaje({ tipo: "ok", texto: r.mensaje });
      await cargar();
    } catch (err) {
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section aria-labelledby="adm-categorias-titulo">
      <div className="adm-barra">
        <h2 id="adm-categorias-titulo">Categorías ({categorias.length})</h2>
        {!formulario && (
          <button type="button" className="btn btn--acento" onClick={() => { setMensaje(null); setFormulario({ categoria: null }); }}>
            + Nueva categoría
          </button>
        )}
      </div>

      <Aviso mensaje={mensaje} />

      {formulario && (
        <FormularioCategoria
          key={formulario.categoria?.id_categoria ?? "nueva"}
          categoria={formulario.categoria}
          onGuardada={alGuardar}
          onCancelar={() => setFormulario(null)}
        />
      )}

      {cargando ? (
        <p className="catalog__status" role="status" aria-live="polite">Cargando categorías…</p>
      ) : categorias.length === 0 ? (
        <p className="empty" role="status">Todavía no hay categorías.</p>
      ) : (
        <div className="adm-tabla-caja">
          <table className="adm-tabla">
            <caption className="sr">Categorías del catálogo</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Descripción</th>
                <th scope="col">Productos</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id_categoria}>
                  <td data-etiqueta="Nombre"><strong>{c.nombre}</strong></td>
                  <td data-etiqueta="Descripción">{c.descripcion || "—"}</td>
                  <td data-etiqueta="Productos">{c.total_productos}</td>
                  <td data-etiqueta="Estado">
                    <span className={`adm-estado adm-estado--${c.activa ? "activo" : "inactivo"}`}>
                      {c.activa ? "Activa" : "Desactivada"}
                    </span>
                  </td>
                  <td data-etiqueta="Acciones">
                    <div className="adm-fila-acciones">
                      <button type="button" className="btn" disabled={ocupado} aria-label={`Editar ${c.nombre}`}
                        onClick={() => { setMensaje(null); setFormulario({ categoria: c }); }}>
                        Editar
                      </button>
                      <button type="button" className="btn adm-peligro" disabled={ocupado} aria-label={`Eliminar ${c.nombre}`}
                        onClick={() => eliminar(c)}>
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminCategorias;
