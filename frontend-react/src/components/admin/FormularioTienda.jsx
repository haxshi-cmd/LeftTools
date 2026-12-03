import { useEffect, useId, useState } from "react";
import CampoAdmin from "./CampoAdmin";
import SelectorRelaciones from "./SelectorRelaciones";
import Aviso from "./Aviso";
import { useAdminApi } from "./useAdminApi";
import { actualizarTienda, crearTienda, obtenerTienda } from "../../services/adminService";
import { validarTienda } from "../../utils/validacionesAdmin";
import { urlMapa } from "../../utils/mapas";

const VACIO = {
  nombre: "", direccion: "", ciudad: "", telefono: "", horario: "",
  latitud: "", longitud: "", activa: true, productos: []
};

const texto = (v) => (v == null ? "" : String(v));

const desdeApi = (t) => ({
  nombre: texto(t.nombre),
  direccion: texto(t.direccion),
  ciudad: texto(t.ciudad),
  telefono: texto(t.telefono),
  horario: texto(t.horario),
  latitud: t.latitud == null ? "" : String(Number(t.latitud)),
  longitud: t.longitud == null ? "" : String(Number(t.longitud)),
  activa: Boolean(t.activa),
  productos: (t.productos ?? []).map((p) => ({ id: p.id_producto, disponible: Boolean(p.disponible) }))
});

/**
 * Formulario de tienda (HU04.4): dirección, horario, teléfono, ubicación
 * y los productos que se consiguen ahí.
 */
function FormularioTienda({ id = null, productos, onGuardada, onCancelar }) {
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
    ejecutar((token) => obtenerTienda(token, id))
      .then((t) => activo && setValores(desdeApi(t)))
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
    setErrores((a) => ({ ...a, [name]: undefined }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const encontrados = validarTienda(valores);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      e.currentTarget.elements[primero]?.focus();
      return;
    }

    const cuerpo = {
      nombre: valores.nombre.trim(),
      direccion: valores.direccion.trim(),
      ciudad: valores.ciudad.trim(),
      telefono: valores.telefono.trim(),
      horario: valores.horario.trim(),
      latitud: valores.latitud.trim(),
      longitud: valores.longitud.trim(),
      activa: valores.activa,
      productos: valores.productos.map((p) => ({ id_producto: p.id, disponible: p.disponible }))
    };

    setGuardando(true);
    try {
      const r = await ejecutar((token) => (id === null ? crearTienda(token, cuerpo) : actualizarTienda(token, id, cuerpo)));
      onGuardada(r.mensaje);
    } catch (err) {
      setErrores(err.campos ?? {});
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return <p className="catalog__status" role="status" aria-live="polite">Cargando tienda…</p>;
  }

  const comun = { idBase, onChange: cambiar };
  const hayUbicacion = valores.latitud.trim() && valores.longitud.trim() && !errores.latitud && !errores.longitud;

  return (
    <form className="adm-form" onSubmit={enviar} noValidate aria-labelledby={`${idBase}-titulo`}>
      <h2 id={`${idBase}-titulo`}>{id === null ? "Registrar tienda" : `Editar tienda #${id}`}</h2>

      <div className="adm-grid">
        <CampoAdmin {...comun} nombre="nombre" etiqueta="Nombre" value={valores.nombre} error={errores.nombre}
          maxLength={150} required autoComplete="off" />
        <CampoAdmin {...comun} nombre="telefono" etiqueta="Teléfono" opcional value={valores.telefono}
          error={errores.telefono} inputMode="tel" placeholder="998 123 4567" autoComplete="off" />
        <CampoAdmin {...comun} nombre="direccion" etiqueta="Dirección" opcional value={valores.direccion}
          error={errores.direccion} maxLength={255} autoComplete="off" />
        <CampoAdmin {...comun} nombre="ciudad" etiqueta="Ciudad" opcional value={valores.ciudad}
          error={errores.ciudad} maxLength={100} autoComplete="off" />
      </div>

      <CampoAdmin {...comun} nombre="horario" etiqueta="Horario" opcional value={valores.horario}
        error={errores.horario} maxLength={255} placeholder="Lun a Sáb 9:00–19:00, Dom 10:00–15:00"
        autoComplete="off" />

      <fieldset className="adm-selector">
        <legend>Ubicación en el mapa</legend>
        <div className="adm-grid">
          <CampoAdmin {...comun} nombre="latitud" etiqueta="Latitud" opcional value={valores.latitud}
            error={errores.latitud} inputMode="decimal" placeholder="21.1632" autoComplete="off" />
          <CampoAdmin {...comun} nombre="longitud" etiqueta="Longitud" opcional value={valores.longitud}
            error={errores.longitud} inputMode="decimal" placeholder="-86.8266" autoComplete="off" />
        </div>
        <p className="campo__ayuda">
          En Google Maps, da clic derecho sobre el lugar y copia las coordenadas. Sin coordenadas, el mapa busca por nombre y dirección.
          {hayUbicacion && (
            <>
              {" "}
              <a href={urlMapa({ latitud: valores.latitud.trim(), longitud: valores.longitud.trim() })}
                target="_blank" rel="noopener noreferrer">
                Probar ubicación (pestaña nueva)
              </a>
            </>
          )}
        </p>
      </fieldset>

      <label className="adm-check">
        <input type="checkbox" name="activa" checked={valores.activa} onChange={cambiar} />
        <span>Tienda activa (visible en las fichas y el mapa)</span>
      </label>

      <SelectorRelaciones
        idBase={`${idBase}-productos`}
        titulo="Productos que vende"
        ayuda="Marca los productos que se consiguen aquí y si hay existencias en esta tienda."
        items={productos.map((p) => ({ id: p.id_producto, nombre: p.nombre, detalle: p.categoria }))}
        valor={valores.productos}
        onChange={(lista) => setValores((v) => ({ ...v, productos: lista }))}
        vacio="Todavía no hay productos registrados."
      />
      {errores.productos && <p className="campo__error">{errores.productos}</p>}

      <Aviso mensaje={mensaje} />

      <div className="adm-acciones">
        <button type="submit" className="btn btn--acento" disabled={guardando}>
          {guardando ? "Guardando…" : id === null ? "Registrar tienda" : "Guardar cambios"}
        </button>
        <button type="button" className="btn" onClick={onCancelar} disabled={guardando}>Cancelar</button>
      </div>
    </form>
  );
}

export default FormularioTienda;
