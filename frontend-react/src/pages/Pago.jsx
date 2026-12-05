import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Campo from "../components/Campo";
import { ResumenMontos } from "./Carrito";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { useNotificaciones } from "../context/NotificacionesContext";
import { crearPedido } from "../services/authService";
import { dinero } from "../utils/dinero";
import {
  formatearNumero, formatearVencimiento, largoCvv, marcaTarjeta, soloDigitos,
  validarCvv, validarNumero, validarTitular, validarVencimiento
} from "../utils/tarjeta";
import "../styles/pago.css";

const ESTADOS = [
  "Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas", "Chihuahua",
  "Ciudad de México", "Coahuila", "Colima", "Durango", "Estado de México", "Guanajuato", "Guerrero",
  "Hidalgo", "Jalisco", "Michoacán", "Morelos", "Nayarit", "Nuevo León", "Oaxaca", "Puebla",
  "Querétaro", "Quintana Roo", "San Luis Potosí", "Sinaloa", "Sonora", "Tabasco", "Tamaulipas",
  "Tlaxcala", "Veracruz", "Yucatán", "Zacatecas"
];

const ORDEN_CAMPOS = [
  "nombre", "telefono", "calle", "colonia", "cp", "ciudad", "estado",
  "numero", "titular", "vence", "cvv"
];

function validar(v) {
  const e = {};
  const nombre = v.nombre.trim().replace(/\s+/g, " ");
  if (nombre.length < 3) e.nombre = "Escribe el nombre de quien recibe.";
  if (soloDigitos(v.telefono).length !== 10) e.telefono = "Escribe un teléfono de 10 dígitos.";
  if (v.calle.trim().length < 3) e.calle = "Escribe la calle y el número.";
  if (v.colonia.trim().length < 2) e.colonia = "Escribe la colonia.";
  if (!/^\d{5}$/.test(v.cp)) e.cp = "El código postal tiene 5 dígitos.";
  if (v.ciudad.trim().length < 2) e.ciudad = "Escribe la ciudad o municipio.";
  if (!v.estado) e.estado = "Elige el estado.";

  const marca = marcaTarjeta(v.numero);
  const n = validarNumero(v.numero);
  if (n) e.numero = n;
  const t = validarTitular(v.titular);
  if (t) e.titular = t;
  const f = validarVencimiento(v.vence);
  if (f) e.vence = f;
  const c = validarCvv(v.cvv, marca);
  if (c) e.cvv = c;
  return e;
}

/** Pantalla final: el pedido quedó pagado. */
function Confirmacion({ pedido, correoPara }) {
  const titulo = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    titulo.current?.focus();
  }, []);

  return (
    <main className="container">
      <section className="confirmacion" aria-labelledby="conf-titulo">
        <p className="confirmacion__icono" aria-hidden="true">✓</p>
        <h1 id="conf-titulo" ref={titulo} tabIndex={-1}>¡Gracias por tu compra!</h1>
        <p className="confirmacion__pedido">
          Número de pedido: <strong>{pedido.numero}</strong>
        </p>
        {correoPara && (
          <p className="confirmacion__correo">
            Te enviamos la confirmación a <strong>{correoPara}</strong>.
          </p>
        )}
        <p className="aviso-demo" role="note">
          Pago de demostración: no se hizo ningún cargo a tu tarjeta.
        </p>

        <div className="confirmacion__datos">
          <div>
            <h2>Envío a</h2>
            <p>
              {pedido.envio.nombre}<br />
              {pedido.envio.calle}, {pedido.envio.colonia}<br />
              {pedido.envio.ciudad}, {pedido.envio.estado} · CP {pedido.envio.cp}<br />
              Tel. {pedido.envio.telefono}
            </p>
          </div>
          <div>
            <h2>Pagado con</h2>
            <p>
              {pedido.pago.marca} {pedido.pago.tipo === "debito" ? "débito" : "crédito"}<br />
              terminación {pedido.pago.ultimos4}
            </p>
          </div>
        </div>

        <ul className="lineas lineas--compacto">
          {pedido.items.map((i) => (
            <li key={i.id} className="linea linea--compacto">
              <span className="linea__nombre">{i.cantidad} × {i.nombre}</span>
              <span className="linea__precio">{dinero(i.precio * i.cantidad)}</span>
            </li>
          ))}
        </ul>

        <ResumenMontos {...pedido.montos} />

        <Link className="btn btn--acento" to="/">Seguir comprando</Link>
      </section>
    </main>
  );
}

/**
 * Pago: #/pago (solo con cuenta). Dirección de envío + método de pago con
 * tarjeta de crédito o débito. Es una simulación: valida la tarjeta pero no
 * hay pasarela de pago ni cobro, y los datos de la tarjeta no se guardan.
 */
function Pago() {
  const { usuario, token, sesionExpirada } = useAuth();
  const { exito } = useNotificaciones();
  const { items, articulos, subtotal, envio, total, vaciar } = useCarrito();

  const [v, setV] = useState(() => ({
    nombre: usuario?.nombre ?? "",
    telefono: usuario?.telefono ?? "",
    calle: "", colonia: "", cp: "", ciudad: "", estado: "",
    tipo: "credito",
    numero: "", titular: "", vence: "", cvv: ""
  }));
  const [intento, setIntento] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [pedido, setPedido] = useState(null);
  const [correoPara, setCorreoPara] = useState("");
  const [errorPago, setErrorPago] = useState("");

  useEffect(() => {
    const previo = document.title;
    document.title = "Pago · LeftTools";
    window.scrollTo(0, 0);
    return () => {
      document.title = previo;
    };
  }, []);

  const errores = useMemo(() => (intento ? validar(v) : {}), [intento, v]);
  const marca = marcaTarjeta(v.numero);

  const poner = (campo) => (e) => setV((a) => ({ ...a, [campo]: e.target.value }));

  function pagar(evento) {
    evento.preventDefault();
    if (procesando || items.length === 0) return;

    const e = validar(v);
    setIntento(true);
    const primero = ORDEN_CAMPOS.find((c) => e[c]);
    if (primero) {
      document.getElementById(`pago-${primero}`)?.focus();
      return;
    }

    setProcesando(true);
    setErrorPago("");
    const num = soloDigitos(v.numero);

    // Aquí iría el cobro con la pasarela de pago (Stripe, Mercado Pago…). Por ahora el servidor
    // registra el pedido con los precios reales y manda el correo de confirmación (F08).
    // De la tarjeta solo viajan marca, tipo y últimos 4 dígitos: nunca el número completo ni el CVV.
    crearPedido(token, {
      items: items.map((i) => ({ id: i.id, cantidad: i.cantidad })),
      envio: {
        nombre: v.nombre.trim(), telefono: soloDigitos(v.telefono), calle: v.calle.trim(),
        colonia: v.colonia.trim(), cp: v.cp, ciudad: v.ciudad.trim(), estado: v.estado
      },
      pago: { marca: marcaTarjeta(num), tipo: v.tipo, ultimos4: num.slice(-4) }
    })
      .then((respuesta) => {
        setPedido(respuesta.pedido);
        if (respuesta.correo?.programado) {
          setCorreoPara(respuesta.correo.para);
          exito({
            clave: "pedido",
            titulo: "Pedido registrado",
            texto: `Te enviamos la confirmación a ${respuesta.correo.para}.`
          });
        }
        vaciar({ silencioso: true }); // el pedido ya se pagó: no se ofrece «Deshacer»
        setV((a) => ({ ...a, numero: "", titular: "", vence: "", cvv: "" }));
      })
      .catch((err) => {
        if (err.status === 401) sesionExpirada();
        else setErrorPago(err.message || "No se pudo registrar tu pedido. Inténtalo de nuevo.");
      })
      .finally(() => setProcesando(false));
  }

  if (pedido) return <Confirmacion pedido={pedido} correoPara={correoPara} />;

  if (items.length === 0) {
    return (
      <main className="container">
        <div className="empty carrito__vacio">
          <p className="carrito__vacio-icono" aria-hidden="true">🛒</p>
          <h1>No hay nada que pagar</h1>
          <p>Tu carrito está vacío.</p>
          <Link className="btn btn--acento" to="/">Explorar el catálogo</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <h1>Finalizar compra</h1>

      <form className="pago" onSubmit={pagar} noValidate>
        <div className="pago__pasos">
          {/* 1. Envío */}
          <section className="paso" aria-labelledby="paso-envio">
            <h2 id="paso-envio"><span className="paso__n">1</span> Dirección de envío</h2>
            <div className="paso__rejilla">
              <Campo idBase="pago" nombre="nombre" etiqueta="Nombre de quien recibe" autoComplete="name"
                value={v.nombre} onChange={poner("nombre")} error={errores.nombre} />
              <Campo idBase="pago" nombre="telefono" etiqueta="Teléfono" type="tel" inputMode="numeric"
                autoComplete="tel-national" value={v.telefono} onChange={poner("telefono")}
                error={errores.telefono} ayuda="10 dígitos" />
              <div className="paso__ancho">
                <Campo idBase="pago" nombre="calle" etiqueta="Calle y número" autoComplete="address-line1"
                  value={v.calle} onChange={poner("calle")} error={errores.calle} />
              </div>
              <Campo idBase="pago" nombre="colonia" etiqueta="Colonia" autoComplete="address-line2"
                value={v.colonia} onChange={poner("colonia")} error={errores.colonia} />
              <Campo idBase="pago" nombre="cp" etiqueta="Código postal" inputMode="numeric" maxLength={5}
                autoComplete="postal-code" value={v.cp}
                onChange={(e) => setV((a) => ({ ...a, cp: soloDigitos(e.target.value).slice(0, 5) }))}
                error={errores.cp} />
              <Campo idBase="pago" nombre="ciudad" etiqueta="Ciudad o municipio" autoComplete="address-level2"
                value={v.ciudad} onChange={poner("ciudad")} error={errores.ciudad} />
              <div className={`campo${errores.estado ? " campo--error" : ""}`}>
                <label htmlFor="pago-estado">Estado</label>
                <select id="pago-estado" name="estado" autoComplete="address-level1" value={v.estado}
                  onChange={poner("estado")} aria-invalid={errores.estado ? "true" : undefined}
                  aria-describedby={errores.estado ? "pago-estado-error" : undefined}>
                  <option value="">Elige un estado</option>
                  {ESTADOS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                {errores.estado && <p id="pago-estado-error" className="campo__error">{errores.estado}</p>}
              </div>
            </div>
          </section>

          {/* 2. Método de pago */}
          <section className="paso" aria-labelledby="paso-pago">
            <h2 id="paso-pago"><span className="paso__n">2</span> Método de pago</h2>

            <p className="aviso-demo" role="note">
              Modo de demostración: se valida la tarjeta pero no se realiza ningún cobro real.
            </p>

            <fieldset className="metodos">
              <legend className="sr">Elige cómo pagar</legend>
              <label className="metodo metodo--activo">
                <input type="radio" name="metodo" value="tarjeta" checked readOnly />
                <span className="metodo__texto">
                  <strong>Tarjeta de crédito o débito</strong>
                  <small>Visa, Mastercard y American Express</small>
                </span>
                <span className="metodo__marcas" aria-hidden="true">
                  <span className={marca === "Visa" ? "on" : ""}>VISA</span>
                  <span className={marca === "Mastercard" ? "on" : ""}>MC</span>
                  <span className={marca === "American Express" ? "on" : ""}>AMEX</span>
                </span>
              </label>
            </fieldset>

            <div className="tarjeta">
              <fieldset className="tipo">
                <legend>Tipo de tarjeta</legend>
                {[["credito", "Crédito"], ["debito", "Débito"]].map(([valor, texto]) => (
                  <label key={valor} className={`chip${v.tipo === valor ? " chip--on" : ""}`}>
                    <input type="radio" name="tipo" value={valor} checked={v.tipo === valor}
                      onChange={poner("tipo")} />
                    {texto}
                  </label>
                ))}
              </fieldset>

              <Campo idBase="pago" nombre="numero" etiqueta="Número de tarjeta" inputMode="numeric"
                autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={v.numero}
                onChange={(e) => setV((a) => ({ ...a, numero: formatearNumero(e.target.value) }))}
                error={errores.numero}
                adorno={marca ? <span className="tarjeta__marca">{marca}</span> : null} />

              <Campo idBase="pago" nombre="titular" etiqueta="Nombre en la tarjeta" autoComplete="cc-name"
                value={v.titular} onChange={poner("titular")} error={errores.titular} />

              <div className="paso__rejilla">
                <Campo idBase="pago" nombre="vence" etiqueta="Vencimiento" inputMode="numeric"
                  autoComplete="cc-exp" placeholder="MM/AA" maxLength={5} value={v.vence}
                  onChange={(e) => setV((a) => ({ ...a, vence: formatearVencimiento(e.target.value) }))}
                  error={errores.vence} />
                <Campo idBase="pago" nombre="cvv" etiqueta="Código de seguridad" inputMode="numeric"
                  autoComplete="cc-csc" type="password" maxLength={largoCvv(marca)} value={v.cvv}
                  onChange={(e) => setV((a) => ({ ...a, cvv: soloDigitos(e.target.value).slice(0, largoCvv(marca)) }))}
                  error={errores.cvv} ayuda={`${largoCvv(marca)} dígitos al ${marca === "American Express" ? "frente" : "reverso"}`} />
              </div>
            </div>
          </section>

          {/* 3. Revisión */}
          <section className="paso" aria-labelledby="paso-revision">
            <h2 id="paso-revision"><span className="paso__n">3</span> Revisa tus artículos</h2>
            <ul className="lineas lineas--compacto">
              {items.map((i) => (
                <li key={i.id} className="linea linea--compacto">
                  <span className="linea__nombre">{i.cantidad} × {i.nombre}</span>
                  <span className="linea__precio">{dinero(i.precio * i.cantidad)}</span>
                </li>
              ))}
            </ul>
            <Link className="enlace-btn" to="/carrito">Modificar carrito</Link>
          </section>
        </div>

        <aside className="resumen" aria-labelledby="pago-resumen">
          <h2 id="pago-resumen">Resumen del pedido</h2>
          <ResumenMontos articulos={articulos} subtotal={subtotal} envio={envio} total={total} />
          <button type="submit" className="btn btn--acento resumen__pagar" disabled={procesando}>
            {procesando ? "Procesando pago…" : `Pagar ${dinero(total)}`}
          </button>
          {errorPago && (
            <p className="pago__error" role="alert">
              {errorPago}
            </p>
          )}
          <p className="resumen__nota" role="status" aria-live="polite">
            {procesando ? "Estamos procesando tu pago, no cierres la página." : ""}
          </p>
        </aside>
      </form>
    </main>
  );
}

export default Pago;
