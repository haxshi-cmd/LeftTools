import { useCallback, useEffect, useMemo, useState } from "react";
import { CarritoContext } from "./CarritoContext";
import { useAuth } from "./AuthContext";
import { useNotificaciones } from "./NotificacionesContext";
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
  const { exito, info } = useNotificaciones();
  const uid = usuario?.id ?? null;

  const [estado, setEstado] = useState(() => ({ uid, items: cargar(uid) }));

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
      exito({
        clave: "carrito", // varias altas seguidas actualizan el mismo aviso
        texto: `«${nombre}» se agregó al carrito`,
        accion: { texto: "Ver carrito", a: "/carrito" }
      });
    },
    [aplicar, exito]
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

  const quitar = useCallback(
    (id) => {
      const item = estado.items.find((i) => i.id === id);
      aplicar((items) => items.filter((i) => i.id !== id));
      if (!item) return;
      info({
        clave: "carrito",
        texto: `«${item.nombre}» se quitó del carrito`,
        accion: {
          texto: "Deshacer",
          alHacerClic: () => aplicar((items) => (items.some((i) => i.id === item.id) ? items : [...items, item]))
        }
      });
    },
    [estado.items, aplicar, info]
  );

  // vaciar({ silencioso: true }) no avisa (lo usa el pago, que vacía el carrito al terminar).
  const vaciar = useCallback(
    (opciones) => {
      const antes = estado.items;
      aplicar(() => []);
      if (opciones?.silencioso === true || antes.length === 0) return;
      info({
        clave: "carrito",
        texto: "Vaciaste tu carrito",
        accion: { texto: "Deshacer", alHacerClic: () => aplicar((items) => fusionar(items, antes)) }
      });
    },
    [estado.items, aplicar, info]
  );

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
    </CarritoContext.Provider>
  );
}

export default CarritoProvider;
