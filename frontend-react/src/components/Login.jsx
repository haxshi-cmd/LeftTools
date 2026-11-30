import { useEffect, useId, useRef, useState } from "react";
import Campo from "./Campo";
import { useAuth } from "../context/AuthContext";
import { iniciarSesion, registrar } from "../services/authService";
import { validarAcceso, validarRegistro } from "../utils/validaciones";
import "../styles/Login.css";

const vacio = {
  nombre: "", correo: "", contrasena: "", confirmacion: "",
  telefono: "", proveedor: false, rfcempresarial: ""
};
const sinMensaje = { tipo: "", texto: "" };

/**
 * Ventana de acceso (HU03.1 registro, HU03.2 inicio de sesión, HU03.3 invitado).
 *  - Dos pestañas: "Iniciar sesión" y "Crear cuenta".
 *  - Valida en el navegador y muestra el error junto a cada campo.
 *  - "Continuar como invitado" deja explorar sin cuenta.
 *  - Teclado: Esc cierra, Tab no se sale de la ventana, el foco vuelve a donde estaba.
 */
function Login({ motivo = "", modoInicial = "login", onClose }) {
  const { ingresar, entrarComoInvitado } = useAuth();
  const idBase = useId();

  const [modo, setModo] = useState(modoInicial); // "login" | "registro"
  const [valores, setValores] = useState(vacio);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState(sinMensaje);
  const [cargando, setCargando] = useState(false);
  const [verClave, setVerClave] = useState(false);

  const dialogo = useRef(null);
  const formulario = useRef(null);
  const esLogin = modo === "login";

  // Al abrir: se bloquea el desplazamiento de la página y, al cerrar, el foco regresa.
  useEffect(() => {
    const previo = document.activeElement;
    const desborde = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = desborde;
      if (previo instanceof HTMLElement) previo.focus();
    };
  }, []);

  // Foco en el primer campo al abrir y al cambiar de pestaña.
  useEffect(() => {
    formulario.current?.querySelector("input:not([type=checkbox])")?.focus();
  }, [modo]);

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setValores((v) => ({ ...v, [name]: type === "checkbox" ? checked : value }));
    setMensaje(sinMensaje);
    if (errores[name]) {
      setErrores((actuales) => {
        const copia = { ...actuales };
        delete copia[name];
        return copia;
      });
    }
  };

  // Al salir de un campo del registro con texto, se avisa enseguida si es incorrecto.
  const alSalir = (e) => {
    if (esLogin) return;
    const { name } = e.target;
    const error = validarRegistro(valores)[name];
    if (error && valores[name]) setErrores((actuales) => ({ ...actuales, [name]: error }));
  };

  const cambiarModo = (nuevo) => {
    if (nuevo === modo) return;
    setModo(nuevo);
    setErrores({});
    setMensaje(sinMensaje);
    setVerClave(false);
  };

  const enfocarPrimerError = (campos) => {
    const primero = Object.keys(campos)[0];
    if (primero) formulario.current?.elements[primero]?.focus();
  };

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje(sinMensaje);

    const encontrados = esLogin ? validarAcceso(valores) : validarRegistro(valores);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) {
      enfocarPrimerError(encontrados);
      return;
    }

    setCargando(true);
    try {
      if (esLogin) {
        ingresar(await iniciarSesion(valores.correo.trim(), valores.contrasena));
      } else {
        const respuesta = await registrar({
          nombre: valores.nombre,
          telefono: valores.telefono,
          correo: valores.correo,
          contrasena: valores.contrasena,
          proveedor: valores.proveedor,
          rfcempresarial: valores.rfcempresarial
        });

        if (respuesta.token) {
          ingresar(respuesta, { nuevo: true }); // la cuenta nueva ya queda con sesión iniciada
        } else {
          setModo("login");
          setValores({ ...vacio, correo: valores.correo });
          setMensaje({ tipo: "ok", texto: "Cuenta creada. Ahora inicia sesión." });
        }
      }
    } catch (err) {
      const delServidor = err.campos ?? {};
      if (Object.keys(delServidor).length > 0) {
        setErrores(delServidor);
        enfocarPrimerError(delServidor);
      } else {
        setMensaje({ tipo: "error", texto: err.message });
      }
    } finally {
      setCargando(false);
    }
  };

  const alPulsarTecla = (e) => {
    if (e.key === "Escape") {
      onClose?.();
      return;
    }
    if (e.key !== "Tab") return;

    // El foco se queda dentro de la ventana.
    const enfocables = dialogo.current.querySelectorAll("button:not([disabled]), input:not([disabled])");
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  };

  const tipoClave = verClave ? "text" : "password";
  const botonVer = (
    <button
      type="button"
      className="campo__ver"
      onClick={() => setVerClave((v) => !v)}
      aria-pressed={verClave}
    >
      {verClave ? "Ocultar" : "Mostrar"}
    </button>
  );
  const comunes = { idBase, onChange: cambiar, onBlur: alSalir };

  return (
    <div
      className="login-pagina"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        ref={dialogo}
        className="login-form"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
        onKeyDown={alPulsarTecla}
      >
        <button type="button" className="login-cerrar" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>

        <h2 id={`${idBase}-titulo`}>{esLogin ? "Iniciar sesión" : "Crear cuenta"}</h2>
        {motivo && <p className="login-motivo" role="status">{motivo}</p>}

        <div className="login-pestanas" role="group" aria-label="Tipo de acceso">
          <button type="button" aria-pressed={esLogin} onClick={() => cambiarModo("login")}>
            Iniciar sesión
          </button>
          <button type="button" aria-pressed={!esLogin} onClick={() => cambiarModo("registro")}>
            Crear cuenta
          </button>
        </div>

        <form ref={formulario} onSubmit={enviar} noValidate>
          {!esLogin && (
            <Campo
              {...comunes}
              nombre="nombre"
              etiqueta="Nombre"
              value={valores.nombre}
              error={errores.nombre}
              autoComplete="name"
              maxLength={150}
              required
            />
          )}

          <Campo
            {...comunes}
            nombre="correo"
            etiqueta="Correo"
            type="email"
            value={valores.correo}
            error={errores.correo}
            autoComplete="email"
            maxLength={150}
            required
          />

          <Campo
            {...comunes}
            nombre="contrasena"
            etiqueta="Contraseña"
            type={tipoClave}
            value={valores.contrasena}
            error={errores.contrasena}
            ayuda={esLogin ? undefined : "De 8 a 72 caracteres, con al menos una letra y un número."}
            autoComplete={esLogin ? "current-password" : "new-password"}
            adorno={botonVer}
            required
          />

          {!esLogin && (
            <>
              <Campo
                {...comunes}
                nombre="confirmacion"
                etiqueta="Confirmar contraseña"
                type={tipoClave}
                value={valores.confirmacion}
                error={errores.confirmacion}
                autoComplete="new-password"
                required
              />

              <Campo
                {...comunes}
                nombre="telefono"
                etiqueta="Teléfono"
                opcional
                type="tel"
                value={valores.telefono}
                error={errores.telefono}
                autoComplete="tel"
                inputMode="tel"
              />

              <label className="login-check">
                <input
                  type="checkbox"
                  name="proveedor"
                  checked={valores.proveedor}
                  onChange={cambiar}
                />
                Soy proveedor
              </label>

              {valores.proveedor && (
                <Campo
                  {...comunes}
                  nombre="rfcempresarial"
                  etiqueta="RFC empresarial"
                  value={valores.rfcempresarial}
                  error={errores.rfcempresarial}
                  maxLength={13}
                  required
                />
              )}
            </>
          )}

          {mensaje.texto && (
            <p className={mensaje.tipo === "ok" ? "login-ok" : "login-error"} role="alert">
              {mensaje.texto}
            </p>
          )}

          <button type="submit" className="login-enviar" disabled={cargando}>
            {cargando ? "Enviando..." : esLogin ? "Entrar" : "Registrarme"}
          </button>
        </form>

        <div className="login-separador" aria-hidden="true"><span>o</span></div>

        <button type="button" className="login-invitado" onClick={entrarComoInvitado}>
          Continuar como invitado
        </button>
        <p className="login-nota">
          Como invitado puedes ver el catálogo, buscar y consultar fichas y tiendas.
          Para comprar y guardar tu perfil necesitas una cuenta.
        </p>
      </div>
    </div>
  );
}

export default Login;
