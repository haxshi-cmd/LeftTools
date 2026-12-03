import { useEffect, useId, useState } from "react";
import CampoAdmin from "./CampoAdmin";
import SelectorRelaciones from "./SelectorRelaciones";
import Aviso from "./Aviso";
import { useAdminApi } from "./useAdminApi";
import { actualizarProducto, crearProducto, obtenerProducto } from "../../services/adminService";
import { ESTADOS, separarEtiquetas, validarProducto } from "../../utils/validacionesAdmin";

const VACIO = {
  nombre: "", id_categoria: "", marca: "", descripcion: "", utilidad_zurdos: "",
  precio: "", stock: "", estado: "activo", imagen_url: "", es_zurdo: true,
  etiquetas: "", tiendas: []
};

const desdeApi = (p) => ({
  nombre: p.nombre ?? "",
  id_categoria: String(p.id_categoria ?? ""),
  marca: p.marca ?? "",
  descripcion: p.descripcion ?? "",
  utilidad_zurdos: p.utilidad_zurdos ?? "",
  precio: p.precio == null ? "" : String(p.precio),
  stock: p.stock == null ? "" : String(p.stock),
  estado: p.estado ?? "activo",
  imagen_url: p.imagen_url ?? "",
  es_zurdo: Boolean(p.es_zurdo),
  etiquetas: (p.etiquetas ?? []).join(", "),
  tiendas: (p.tiendas ?? []).map((t) => ({ id: t.id_tienda, disponible: Boolean(t.disponible) }))
});

/**
 * Formulario para registrar (id = null) o editar un producto (HU04.1 y HU04.2).
 * También relaciona el producto con sus tiendas (HU04.4).
 */
function FormularioProducto({ id = null, categorias, tiendas, onGuardado, onCancelar }) {
  const ejecutar = useAdminApi();
  const idBase = useId();

  const [valores, setValores] = useState(VACIO);
  const [cargando, setCargando] = useState(id !== null);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (id === null) return undefined;
    let activo = true;
    ejecutar((token) => obtenerProducto(token, id))
      .then((p) => activo && setValores(desdeApi(p)))
      .catch((err) => activo && setMensaje({ tipo: "error", texto: err.message }))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [id, ejecutar]);

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setValores((v) => ({ ...v, [name]: type === "checkbox" ? checked : value }));
    setMensaje(null);
    setErrores((actuales) => {
      if (!actuales[name]) return actuales;
      const copia = { ...actuales };
      delete copia[name];
      return copia;
    });
  };

  // Un producto agotado no tiene existencias: se ajusta solo para no pedir dos veces lo mismo.
  const cambiarEstado = (e) => {
    const estado = e.target.value;
    setValores((v) => ({ ...v, estado, stock: estado === "agotado" ? "0" : v.stock }));
    setErrores((actuales) => ({ ...actuales, estado: undefined, stock: undefined }));
    setMensaje(null);
  };

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje(null);

    const encontrados = validarProducto(valores);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      e.currentTarget.elements[primero]?.focus();
      return;
    }

    const cuerpo = {
      nombre: valores.nombre.trim(),
      id_categoria: Number(valores.id_categoria),
      marca: valores.marca.trim(),
      descripcion: valores.descripcion.trim(),
      utilidad_zurdos: valores.utilidad_zurdos.trim(),
      precio: valores.precio.trim(),
      stock: Number(valores.stock),
      estado: valores.estado,
      imagen_url: valores.imagen_url.trim(),
      es_zurdo: valores.es_zurdo,
      etiquetas: separarEtiquetas(valores.etiquetas),
      tiendas: valores.tiendas.map((t) => ({ id_tienda: t.id, disponible: t.disponible }))
    };

    setGuardando(true);
    try {
      const respuesta = await ejecutar((token) =>
        id === null ? crearProducto(token, cuerpo) : actualizarProducto(token, id, cuerpo)
      );
      onGuardado(respuesta.mensaje, respuesta.datos);
    } catch (err) {
      setErrores(err.campos ?? {});
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <p className="catalog__status" role="status" aria-live="polite">
        Cargando producto…
      </p>
    );
  }

  const comun = { idBase, onChange: cambiar };

  return (
    <form className="adm-form" onSubmit={enviar} noValidate aria-labelledby={`${idBase}-titulo`}>
      <h2 id={`${idBase}-titulo`}>{id === null ? "Registrar producto" : `Editar producto #${id}`}</h2>

      <div className="adm-grid">
        <CampoAdmin {...comun} nombre="nombre" etiqueta="Nombre" value={valores.nombre}
          error={errores.nombre} maxLength={150} required autoComplete="off" />

        <CampoAdmin {...comun} tipo="select" nombre="id_categoria" etiqueta="Categoría"
          value={valores.id_categoria} error={errores.id_categoria} required>
          <option value="">Elige una categoría</option>
          {categorias.map((c) => (
            <option key={c.id_categoria} value={c.id_categoria}>
              {c.nombre}{c.activa ? "" : " (desactivada)"}
            </option>
          ))}
        </CampoAdmin>

        <CampoAdmin {...comun} nombre="marca" etiqueta="Marca" opcional value={valores.marca}
          error={errores.marca} maxLength={100} autoComplete="off" />

        <CampoAdmin {...comun} nombre="precio" etiqueta="Precio (MXN)" value={valores.precio}
          error={errores.precio} inputMode="decimal" placeholder="149.90" required autoComplete="off" />

        <CampoAdmin {...comun} nombre="stock" etiqueta="Existencias" value={valores.stock}
          error={errores.stock} inputMode="numeric" placeholder="0" required autoComplete="off" />

        <CampoAdmin {...comun} tipo="select" nombre="estado" etiqueta="Estado" value={valores.estado}
          error={errores.estado} onChange={cambiarEstado}
          ayuda="Solo los productos activos y agotados se ven en el catálogo.">
          {ESTADOS.map((s) => (
            <option key={s.valor} value={s.valor}>{s.etiqueta}</option>
          ))}
        </CampoAdmin>
      </div>

      <CampoAdmin {...comun} nombre="imagen_url" etiqueta="Imagen principal (dirección web)" opcional
        value={valores.imagen_url} error={errores.imagen_url} inputMode="url"
        placeholder="https://…" autoComplete="off" />

      <CampoAdmin {...comun} tipo="textarea" nombre="descripcion" etiqueta="Descripción" opcional
        value={valores.descripcion} error={errores.descripcion} maxLength={2000} />

      <CampoAdmin {...comun} tipo="textarea" nombre="utilidad_zurdos" etiqueta="¿Por qué sirve a personas zurdas?"
        opcional value={valores.utilidad_zurdos} error={errores.utilidad_zurdos} maxLength={2000} />

      <CampoAdmin {...comun} nombre="etiquetas" etiqueta="Etiquetas" opcional value={valores.etiquetas}
        error={errores.etiquetas} ayuda="Sepáralas con comas. Ejemplo: Escuela, Corte, Ergonómico"
        autoComplete="off" />

      <label className="adm-check">
        <input type="checkbox" name="es_zurdo" checked={valores.es_zurdo} onChange={cambiar} />
        <span>Es un producto diseñado para personas zurdas</span>
      </label>

      <SelectorRelaciones
        idBase={`${idBase}-tiendas`}
        titulo="Tiendas donde se consigue"
        ayuda="Marca las tiendas y si el producto está disponible en cada una. Se verá en la ficha y en el mapa."
        items={tiendas.map((t) => ({ id: t.id_tienda, nombre: t.nombre, detalle: t.ciudad }))}
        valor={valores.tiendas}
        onChange={(tiendasNuevas) => setValores((v) => ({ ...v, tiendas: tiendasNuevas }))}
        vacio="Todavía no hay tiendas registradas. Créalas en la pestaña Tiendas."
      />
      {errores.tiendas && <p className="campo__error">{errores.tiendas}</p>}

      <Aviso mensaje={mensaje} />

      <div className="adm-acciones">
        <button type="submit" className="btn btn--acento" disabled={guardando}>
          {guardando ? "Guardando…" : id === null ? "Registrar producto" : "Guardar cambios"}
        </button>
        <button type="button" className="btn" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default FormularioProducto;
