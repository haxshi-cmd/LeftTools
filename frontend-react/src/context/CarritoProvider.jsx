import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CarritoContext } from "./CarritoContext";
import { useAuth } from "./AuthContext";
import {
  MAX_POR_PRODUCTO, calcularTotales, claveCarrito, fusionar, guardarCarrito, leerCarrito
} from "../utils/carrito";
import "../styles/carrito.css";

/** Carga el carrito de la persona; al iniciar sesión le suma el de invitado. */
function cargar(uid) {
  const propio = leerCarrito(uid);
  if (uid == null) return propio;
  const deInvitado = leerCarrito(null);
  if (deInvitado.length === 0) return propio;
  const junto = fusionar(propio, deInvitado);
  guardarCarrito(uid, junto);
  guardarCarrito(null, []);
  return junto;
}

/**
 * Lleva el carrito de quien usa la tienda. Cualquiera puede agregar productos;
 * para pagar se necesita cuenta (permiso "comprar", ver utils/permisos.js).
 * Debe ir dentro de <AuthProvider> y del router.
 */
function CarritoProvider({ children }) {
  const { usuario } = useAuth();
  const uid = usuario?.id ?? null;

  const [estado, setEstado] = useState(() => ({ uid, items: cargar(uid) }));
  const [aviso, setAviso] = useState(null); // { texto, n }

  // Cambió la persona (entró, salió u otra cuenta): se carga su carrito.
  if (estado.uid !== uid) setEstado({ uid, items: cargar(uid) });

  // Si el carrito cambia en otra pestaña, esta se actualiza.
  useEffect(() => {
    const alCambiar = (e) => {
      if (e.key === claveCarrito(uid)) setEstado({ uid, items: leerCarrito(uid) });
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, [uid]);

  // El aviso "Agregado al carrito" se oculta solo.
  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  const aplicar = useCallback(
    (cambiar) => {
      setEstado((actual) => {
        const items = cambiar(actual.items);
        guardarCarrito(actual.uid, items);
        return { uid: actual.uid, items };
      });
    },
    []
  );

  const agregar = useCallback(
    (producto, cantidad = 1) => {
      const id = Number(producto?.id ?? producto?.id_producto);
      const precio = Number(producto?.precio ?? producto?.price);
      if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(precio)) return;

      const nombre = producto.nombre || producto.name || "Producto";
      const imagen = producto.imagen || producto.imagen_url || producto.imagenes?.[0]?.url || "";
      const n = Math.max(1, Math.floor(Number(cantidad) || 1));

      aplicar((items) => {
        const existe = items.find((i) => i.id === id);
        if (existe) {
          return items.map((i) =>
            i.id === id ? { ...i, cantidad: Math.min(MAX_POR_PRODUCTO, i.cantidad + n) } : i
          );
        }
        return [...items, { id, nombre, precio, imagen, cantidad: Math.min(MAX_POR_PRODUCTO, n) }];
      });
      setAviso((previo) => ({ texto: `«${nombre}» se agregó al carrito`, n: (previo?.n ?? 0) + 1 }));
    },
    [aplicar]
  );

  const cambiarCantidad = useCallback(
    (id, cantidad) => {
      const n = Math.floor(Number(cantidad));
      aplicar((items) =>
        !Number.isFinite(n) || n < 1
          ? items.filter((i) => i.id !== id)
          : items.map((i) => (i.id === id ? { ...i, cantidad: Math.min(MAX_POR_PRODUCTO, n) } : i))
      );
    },
    [aplicar]
  );

  const quitar = useCallback((id) => aplicar((items) => items.filter((i) => i.id !== id)), [aplicar]);
  const vaciar = useCallback(() => aplicar(() => []), [aplicar]);

  const valor = useMemo(() => {
    const { articulos, subtotal, envio, total } = calcularTotales(estado.items);
    return {
      items: estado.items,
      articulos,
      subtotal,
      envio,
      total,
      agregar,
      cambiarCantidad,
      quitar,
      vaciar,
      enCarrito: (id) => estado.items.find((i) => i.id === Number(id))?.cantidad ?? 0
    };
  }, [estado.items, agregar, cambiarCantidad, quitar, vaciar]);

  return (
    <CarritoContext.Provider value={valor}>
      {children}

      {/* Aviso al agregar: lo leen los lectores de pantalla y lleva al carrito */}
      <div className="sr" role="status" aria-live="polite">{aviso?.texto ?? ""}</div>
      {aviso && (
        <div className="toast" key={aviso.n}>
          <span className="toast__icono" aria-hidden="true">✓</span>
          <span className="toast__texto">{aviso.texto}</span>
          <Link className="toast__enlace" to="/carrito" onClick={() => setAviso(null)}>
            Ver carrito
          </Link>
          <button type="button" className="toast__cerrar" aria-label="Cerrar aviso" onClick={() => setAviso(null)}>
            ×
          </button>
        </div>
      )}
    </CarritoContext.Provider>
  );
}

export default CarritoProvider;
