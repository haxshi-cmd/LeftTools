import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCarrito } from "../context/CarritoContext";
import { ENVIO_GRATIS_DESDE, MAX_POR_PRODUCTO } from "../utils/carrito";
import { dinero } from "../utils/dinero";

function Miniatura({ item }) {
  const [falla, setFalla] = useState(false);
  return (
    <Link className="linea__foto" to={`/producto/${item.id}`} tabIndex={-1} aria-hidden="true">
      {item.imagen && !falla ? (
        <img src={item.imagen} alt="" loading="lazy" onError={() => setFalla(true)} />
      ) : (
        <span>✦</span>
      )}
    </Link>
  );
}

/** Resumen de montos (se usa en el carrito y en el pago). */
export function ResumenMontos({ articulos, subtotal, envio, total }) {
  return (
    <dl className="montos">
      <div>
        <dt>Productos ({articulos})</dt>
        <dd>{dinero(subtotal)}</dd>
      </div>
      <div>
        <dt>Envío</dt>
        <dd>{envio === 0 ? "Gratis" : dinero(envio)}</dd>
      </div>
      <div className="montos__total">
        <dt>Total</dt>
        <dd>{dinero(total)}</dd>
      </div>
    </dl>
  );
}

/**
 * Carrito: #/carrito. Cualquiera puede verlo y editarlo; para pagar se pide
 * cuenta (permiso "comprar") y, al entrar, se continúa al pago.
 */
function Carrito() {
  const navigate = useNavigate();
  const { puede, abrirAcceso } = useAuth();
  const { items, articulos, subtotal, envio, total, cambiarCantidad, quitar, vaciar } = useCarrito();

  useEffect(() => {
    const previo = document.title;
    document.title = "Carrito · LeftTools";
    window.scrollTo(0, 0);
    return () => {
      document.title = previo;
    };
  }, []);

  function pagar() {
    if (!puede("comprar")) {
      abrirAcceso({
        motivo: "Inicia sesión o crea una cuenta para pagar. Tu carrito se conserva.",
        alExito: () => navigate("/pago")
      });
      return;
    }
    navigate("/pago");
  }

  if (items.length === 0) {
    return (
      <main className="container">
        <div className="empty carrito__vacio">
          <p className="carrito__vacio-icono" aria-hidden="true">🛒</p>
          <h1>Tu carrito está vacío</h1>
          <p>Agrega productos desde el catálogo y aparecerán aquí.</p>
          <Link className="btn btn--acento" to="/">Explorar el catálogo</Link>
        </div>
      </main>
    );
  }

  const faltaEnvio = Math.max(0, ENVIO_GRATIS_DESDE - subtotal);

  return (
    <main className="container">
      <div className="carrito">
        <section className="carrito__lista" aria-labelledby="carrito-titulo">
          <div className="carrito__cabecera">
            <h1 id="carrito-titulo">Carrito de compras</h1>
            <button type="button" className="enlace-btn" onClick={vaciar}>Vaciar carrito</button>
          </div>

          <ul className="lineas">
            {items.map((item) => (
              <li key={item.id} className="linea">
                <Miniatura item={item} />

                <div className="linea__info">
                  <h2 className="linea__nombre">
                    <Link to={`/producto/${item.id}`}>{item.nombre}</Link>
                  </h2>
                  <p className="linea__unitario">{dinero(item.precio)} c/u</p>

                  <div className="linea__controles">
                    <label className="linea__cantidad">
                      <span>Cantidad</span>
                      <select
                        value={item.cantidad}
                        onChange={(e) => cambiarCantidad(item.id, Number(e.target.value))}
                      >
                        {Array.from({ length: MAX_POR_PRODUCTO }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="enlace-btn"
                      onClick={() => quitar(item.id)}
                      aria-label={`Eliminar ${item.nombre} del carrito`}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                <p className="linea__precio">{dinero(item.precio * item.cantidad)}</p>
              </li>
            ))}
          </ul>

          <p className="carrito__subtotal">
            Subtotal ({articulos} {articulos === 1 ? "artículo" : "artículos"}):{" "}
            <strong>{dinero(subtotal)}</strong>
          </p>
        </section>

        <aside className="resumen" aria-labelledby="resumen-titulo">
          <h2 id="resumen-titulo">Resumen del pedido</h2>

          <p className={`resumen__envio${faltaEnvio === 0 ? " resumen__envio--ok" : ""}`}>
            {faltaEnvio === 0
              ? "✓ Tu pedido califica para envío gratis."
              : `Agrega ${dinero(faltaEnvio)} más para tener envío gratis.`}
          </p>

          <ResumenMontos articulos={articulos} subtotal={subtotal} envio={envio} total={total} />

          <button type="button" className="btn btn--acento resumen__pagar" onClick={pagar}>
            Proceder al pago
          </button>
          <Link className="resumen__seguir" to="/">Seguir comprando</Link>
        </aside>
      </div>
    </main>
  );
}

export default Carrito;
