import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import Campo from "../components/Campo";
import ControlAlertas from "../components/ControlAlertas";
import { useAuth } from "../context/AuthContext";
import { guardarPerfil, obtenerPerfil } from "../services/authService";
import {
  OPCIONES_MANO, OPCIONES_NIVEL, limpiarNombre, normalizarTelefono, validarPerfil
} from "../utils/validaciones";
import "../styles/perfil.css";

// Sugerencias para la zona; se puede escribir cualquier otra.
const ZONAS = [
  "Cancún – Centro", "Cancún – Zona Hotelera", "Puerto Morelos", "Playa del Carmen",
  "Tulum", "Isla Mujeres", "Chetumal"
];
const sinMensaje = { tipo: "", texto: "" };

const aFormulario = (u) => ({
  nombre: u.nombre ?? "",
  telefono: u.telefono ?? "",
  zona: u.zona ?? "",
  mano_dominante: u.mano_dominante ?? "",
  nivel_escolar: u.nivel_escolar ?? ""
});

// Forma comparable de los datos: dos formularios "iguales" aunque cambien espacios.
const comparable = (v) =>
  JSON.stringify({
    nombre: limpiarNombre(v.nombre),
    telefono: normalizarTelefono(v.telefono),
    zona: v.zona.trim().replace(/\s+/g, " "),
    mano_dominante: v.mano_dominante,
    nivel_escolar: v.nivel_escolar
  });

/** Formulario de perfil (HU03.4): nombre, teléfono, zona, mano dominante y nivel escolar. */
function FormularioPerfil({ inicial }) {
  const { token, actualizarUsuario, sesionExpirada } = useAuth();
  const idBase = useId();

  const [guardado, setGuardado] = useState(() => aFormulario(inicial));
  const [valores, setValores] = useState(() => aFormulario(inicial));
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(sinMensaje);
  const [guardando, setGuardando] = useState(false);

  const hayCambios = comparable(valores) !== comparable(guardado);
  const sinPreferencias = !guardado.zona && !guardado.mano_dominante && !guardado.nivel_escolar;

  const cambiar = (e) => {
    const { name, value } = e.target;
    setValores((v) => ({ ...v, [name]: value }));
    setMensaje(sinMensaje);
    if (errores[name]) {
      setErrores((actuales) => {
        const copia = { ...actuales };
        delete copia[name];
        return copia;
      });
    }
  };

  const descartar = () => {
    setValores(guardado);
    setErrores({});
    setMensaje(sinMensaje);
  };

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje(sinMensaje);

    const encontrados = validarPerfil(valores);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      e.currentTarget.elements[primero]?.focus();
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await guardarPerfil(token, valores);
      actualizarUsuario(respuesta.usuario); // el encabezado y la sesión muestran los datos nuevos
      const nuevo = aFormulario(respuesta.usuario);
      setGuardado(nuevo);
      setValores(nuevo);
      setMensaje({ tipo: "ok", texto: "Cambios guardados." });
    } catch (err) {
      if (err.status === 401) {
        sesionExpirada();
        return;
      }
      if (err.campos && Object.keys(err.campos).length > 0) setErrores(err.campos);
      setMensaje({ tipo: "error", texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  // Resumen lateral: solo muestra lo ya guardado (no agrega datos nuevos).
  const etiquetaDe = (lista, valor) => lista.find((o) => o.valor === valor && valor)?.etiqueta;
  const resumen = [
    guardado.zona,
    etiquetaDe(OPCIONES_MANO, guardado.mano_dominante),
    etiquetaDe(OPCIONES_NIVEL, guardado.nivel_escolar)
  ].filter(Boolean);
  const nombreResumen = guardado.nombre || inicial.correo;

  return (
    <form className="perfil__form" onSubmit={enviar} noValidate>
      <aside className="perfil__resumen" aria-label="Resumen de tu cuenta">
        <span className="perfil__avatar" aria-hidden="true">
          {nombreResumen.trim().charAt(0).toUpperCase()}
        </span>
        <strong className="perfil__nombre">{nombreResumen}</strong>
        <span className="perfil__correo">{inicial.correo}</span>
        {resumen.length > 0 && (
          <ul className="perfil__chips">
            {resumen.map((dato) => (
              <li key={dato}>{dato}</li>
            ))}
          </ul>
        )}
      </aside>

      <div className="perfil__campos">
      {sinPreferencias && (
        <p className="perfil__aviso" role="status">
          Completa tu zona, tu mano dominante y tu nivel escolar para recibir información
          adecuada a tus necesidades.
        </p>
      )}

      <fieldset className="perfil__grupo">
        <legend>Datos personales</legend>

        <Campo
          idBase={idBase}
          nombre="nombre"
          etiqueta="Nombre"
          value={valores.nombre}
          onChange={cambiar}
          error={errores.nombre}
          autoComplete="name"
          maxLength={150}
          required
        />

        <Campo
          idBase={idBase}
          nombre="correo"
          etiqueta="Correo"
          type="email"
          value={inicial.correo}
          readOnly
          ayuda="El correo es tu usuario y no se puede cambiar."
        />

        <Campo
          idBase={idBase}
          nombre="telefono"
          etiqueta="Teléfono"
          opcional
          type="tel"
          value={valores.telefono}
          onChange={cambiar}
          error={errores.telefono}
          autoComplete="tel"
          inputMode="tel"
        />
      </fieldset>

      <fieldset className="perfil__grupo">
        <legend>Preferencias</legend>

        <Campo
          idBase={idBase}
          nombre="zona"
          etiqueta="Zona"
          opcional
          value={valores.zona}
          onChange={cambiar}
          error={errores.zona}
          ayuda="Ciudad o colonia donde buscas tus materiales."
          list={`${idBase}-zonas`}
          autoComplete="off"
          maxLength={120}
        />
        <datalist id={`${idBase}-zonas`}>
          {ZONAS.map((zona) => (
            <option key={zona} value={zona} />
          ))}
        </datalist>

        <div className="campo">
          <fieldset className="opciones" aria-describedby={errores.mano_dominante ? `${idBase}-mano-error` : undefined}>
            <legend>Mano dominante</legend>
            <div className="opciones__lista">
              {OPCIONES_MANO.map((opcion) => (
                <label key={opcion.etiqueta} className="opcion">
                  <input
                    type="radio"
                    name="mano_dominante"
                    value={opcion.valor}
                    checked={valores.mano_dominante === opcion.valor}
                    onChange={cambiar}
                  />
                  <span>{opcion.etiqueta}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {errores.mano_dominante && (
            <p id={`${idBase}-mano-error`} className="campo__error">{errores.mano_dominante}</p>
          )}
        </div>

        <div className={`campo${errores.nivel_escolar ? " campo--error" : ""}`}>
          <label htmlFor={`${idBase}-nivel_escolar`}>
            Nivel escolar<span className="campo__opcional"> (opcional)</span>
          </label>
          <select
            id={`${idBase}-nivel_escolar`}
            name="nivel_escolar"
            value={valores.nivel_escolar}
            onChange={cambiar}
            aria-invalid={errores.nivel_escolar ? "true" : undefined}
          >
            <option value="">Sin especificar</option>
            {OPCIONES_NIVEL.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
          {errores.nivel_escolar && <p className="campo__error">{errores.nivel_escolar}</p>}
        </div>
      </fieldset>

      <div className="perfil__acciones">
        <button type="submit" className="btn btn--acento" disabled={!hayCambios || guardando}>
          {guardando ? "Guardando..." : "Guardar cambios"}
        </button>
        {hayCambios && !guardando && (
          <button type="button" className="btn" onClick={descartar}>
            Descartar cambios
          </button>
        )}
        <p className="perfil__ok" role="status">
          {mensaje.tipo === "ok" ? mensaje.texto : ""}
        </p>
        {mensaje.tipo === "error" && (
          <p className="perfil__error" role="alert">
            {mensaje.texto}
          </p>
        )}
      </div>
      </div>
    </form>
  );
}

/**
 * Página "Mi perfil": #/perfil (solo con cuenta; ver RutaProtegida en App.jsx).
 * Lee el perfil desde la base de datos al abrirse y lo guarda con PUT /api/perfil.
 */
function Perfil() {
  const { usuario, token, actualizarUsuario, sesionExpirada } = useAuth();
  const [usuarioAlAbrir] = useState(usuario);
  const [estado, setEstado] = useState({ cargando: true, usuario: null, aviso: "" });

  useEffect(() => {
    let activo = true;

    obtenerPerfil(token)
      .then((datos) => {
        if (!activo) return;
        actualizarUsuario(datos);
        setEstado({ cargando: false, usuario: datos, aviso: "" });
      })
      .catch((err) => {
        if (!activo) return;
        if (err.status === 401) {
          sesionExpirada();
          return;
        }
        // Sin conexión: se muestran los datos guardados en este dispositivo.
        setEstado({
          cargando: false,
          usuario: usuarioAlAbrir,
          aviso: "No se pudo actualizar desde el servidor; se muestran los datos guardados en este dispositivo."
        });
      });

    return () => {
      activo = false;
    };
  }, [token, usuarioAlAbrir, actualizarUsuario, sesionExpirada]);

  return (
    <main className="container perfil">
      <nav className="crumbs" aria-label="Ruta de navegación">
        <Link to="/">Catálogo</Link> › <span aria-current="page">Mi perfil</span>
      </nav>

      <h1>Mi perfil</h1>
      <p className="perfil__intro">
        Estos datos nos ayudan a mostrarte información adecuada a tus necesidades.
      </p>

      {estado.cargando && (
        <p className="catalog__status" role="status" aria-live="polite">
          Cargando tu perfil…
        </p>
      )}
      {estado.aviso && (
        <p className="perfil__error" role="alert">
          {estado.aviso}
        </p>
      )}
      {estado.usuario && (
        <>
          <FormularioPerfil key={estado.usuario.id} inicial={estado.usuario} />
          <ControlAlertas key={`alertas-${estado.usuario.id}`} inicial={estado.usuario} />
        </>
      )}
    </main>
  );
}

export default Perfil;
