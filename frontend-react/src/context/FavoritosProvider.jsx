import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FavoritosContext } from "./FavoritosContext";
import { useAuth } from "./AuthContext";
import { useNotificaciones } from "./NotificacionesContext";
import {
  agregarFavorito, listarFavoritos, quitarFavorito, sincronizarFavoritos
} from "../services/authService";
import { leerSesion } from "../utils/sesion";
import {
  agregarId, cargarDeCuenta, claveFavoritos, crearCola, guardarFavoritos, leerFavoritos, quitarId
} from "../utils/favoritos";

// El token se lee de la sesión guardada en el momento de cada petición
// (así también sirve justo después de iniciar sesión).
const tokenActual = () => leerSesion()?.token ?? null;
const api = {
  listar: () => listarFavoritos(tokenActual()),
  sincronizar: (ids) => sincronizarFavoritos(tokenActual(), ids)
};

/**
 * Favoritos de la cuenta con la sesión abierta.
 *  - La lista vive en la base de datos (se guarda por backend/Usuarios) y así
 *    sigue a la cuenta a cualquier navegador o dispositivo.
 *  - Al entrar se carga desde el servidor; mientras llega se muestra la copia
 *    que quedó en este navegador.
 *  - Guardar o quitar se ve al instante; si el servidor no lo puede guardar,
 *    el cambio se revierte y se avisa.
 * Debe ir dentro de <AuthProvider> y <NotificacionesProvider>.
 */
function FavoritosProvider({ children }) {
  const { usuario, puede, abrirAcceso, sesionExpirada } = useAuth();
  const { exito, info, aviso, error } = useNotificaciones();
  const uid = usuario?.id ?? null;

  const [lista, setLista] = useState(() => ({ uid, ids: leerFavoritos(uid) }));
  const [encolar] = useState(crearCola); // los cambios llegan al servidor en orden

  // Cambió la persona (entró, salió u otra cuenta): se muestra su copia local.
  if (lista.uid !== uid) setLista({ uid, ids: leerFavoritos(uid) });

  // La lista más reciente, para leerla desde funciones sin usar una copia vieja.
  const listaRef = useRef(lista);
  useEffect(() => {
    listaRef.current = lista;
  }, [lista]);

  // Cuántos cambios ha hecho la persona; sirve para no pisarlos con una carga que llegó tarde.
  const cambios = useRef(0);

  // Muestra la lista, la guarda en la copia local y la deja como "la más reciente".
  const aplicar = useCallback((cuenta, ids) => {
    guardarFavoritos(cuenta, ids);
    if (listaRef.current.uid === cuenta) listaRef.current = { uid: cuenta, ids };
    setLista((actual) => (actual.uid === cuenta ? { uid: cuenta, ids } : actual));
  }, []);

  // 401 = la sesión caducó; cualquier otra falla se avisa.
  const alFallar = useCallback(
    (err, texto) => {
      if (err?.status === 401) sesionExpirada();
      else error({ clave: "favoritos-error", texto });
    },
    [sesionExpirada, error]
  );

  // Al entrar (o al abrir la app con la sesión iniciada): trae los favoritos de la cuenta.
  useEffect(() => {
    if (uid == null) return undefined;
    let vigente = true;
    const cambiosAlPedir = cambios.current;

    encolar(() => cargarDeCuenta(uid, api))
      .then((ids) => {
        // Si la persona tocó un corazón mientras tanto, esa lista ya es más nueva: no se pisa.
        if (!vigente || cambios.current !== cambiosAlPedir) return;
        aplicar(uid, ids);
      })
      .catch((err) => {
        if (!vigente) return;
        if (err?.status === 401) sesionExpirada();
        else {
          aviso({
            clave: "favoritos-sync",
            titulo: "No se sincronizaron tus favoritos",
            texto: "Mostramos los que guardaste en este dispositivo. Revisa tu conexión."
          });
        }
      });

    return () => {
      vigente = false;
    };
  }, [uid, encolar, aplicar, aviso, sesionExpirada]);

  // Si la lista cambia en otra pestaña, esta se actualiza.
  useEffect(() => {
    if (uid == null) return undefined;
    const alCambiar = (evento) => {
      if (evento.key === claveFavoritos(uid)) setLista({ uid, ids: leerFavoritos(uid) });
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, [uid]);

  // Agrega (agregar = true) o quita un producto: se ve al instante y se manda al servidor.
  const cambiar = useCallback(
    (id, nombre, agregar) => {
      const actual = listaRef.current;
      if (actual.uid == null || actual.ids.includes(id) === agregar) return; // ya está así
      const cuenta = actual.uid;

      cambios.current += 1;
      aplicar(cuenta, agregar ? agregarId(actual.ids, id) : quitarId(actual.ids, id));

      encolar(() => (agregar ? agregarFavorito : quitarFavorito)(tokenActual(), id)).catch((err) => {
        // El servidor no lo guardó: se regresa la lista a como estaba.
        const ahora = listaRef.current;
        if (ahora.uid === cuenta) aplicar(cuenta, agregar ? quitarId(ahora.ids, id) : agregarId(ahora.ids, id));
        alFallar(
          err,
          agregar
            ? `No se pudo guardar «${nombre}» en tu cuenta. Inténtalo de nuevo.`
            : `No se pudo quitar «${nombre}» de tu cuenta. Inténtalo de nuevo.`
        );
      });
    },
    [aplicar, encolar, alFallar]
  );

  const alternar = useCallback(
    (producto) => {
      const id = Number(producto?.id ?? producto?.id_producto);
      if (!Number.isInteger(id)) return;
      const nombre = producto.nombre || producto.name || "Producto";
      const avisoGuardado = {
        clave: "favoritos",
        texto: `«${nombre}» se guardó en favoritos`,
        accion: { texto: "Ver favoritos", a: "/favoritos" }
      };

      // Guardar favoritos requiere cuenta (ver utils/permisos.js): se pide
      // iniciar sesión y, al entrar, el producto queda guardado en la cuenta.
      if (!puede("favoritos")) {
        abrirAcceso({
          motivo: "Inicia sesión o crea una cuenta para guardar tus favoritos.",
          alExito: () => {
            // Va en la misma cola: la carga de la cuenta que sigue ya lo incluye.
            encolar(() => agregarFavorito(tokenActual(), id)).catch((err) =>
              alFallar(err, `No se pudo guardar «${nombre}» en tu cuenta. Inténtalo de nuevo.`)
            );
            exito(avisoGuardado);
          }
        });
        return;
      }

      const cuenta = listaRef.current.uid;
      if (!listaRef.current.ids.includes(id)) {
        cambiar(id, nombre, true);
        exito(avisoGuardado);
        return;
      }

      cambiar(id, nombre, false);
      info({
        clave: "favoritos",
        texto: `«${nombre}» se quitó de favoritos`,
        accion: {
          texto: "Deshacer",
          alHacerClic: () => {
            if (listaRef.current.uid === cuenta) cambiar(id, nombre, true);
          }
        }
      });
    },
    [puede, abrirAcceso, encolar, alFallar, cambiar, exito, info]
  );

  const valor = useMemo(() => {
    const conjunto = new Set(lista.ids);
    return {
      ids: lista.ids,
      total: lista.ids.length,
      esFavorito: (id) => conjunto.has(Number(id)),
      alternar
    };
  }, [lista, alternar]);

  return <FavoritosContext.Provider value={valor}>{children}</FavoritosContext.Provider>;
}

export default FavoritosProvider;
