import { useCallback, useEffect, useMemo, useState } from "react";
import { FavoritosContext } from "./FavoritosContext";
import { useAuth } from "./AuthContext";
import { claveFavoritos, guardarFavoritos, leerFavoritos } from "../utils/favoritos";

/**
 * Lleva la lista de favoritos de la cuenta que tiene la sesión abierta.
 * Al entrar, salir o cambiar de cuenta se carga la lista de esa persona.
 * Debe ir dentro de <AuthProvider>.
 */
function FavoritosProvider({ children }) {
  const { usuario, puede, abrirAcceso } = useAuth();
  const uid = usuario?.id ?? null;

  const [lista, setLista] = useState(() => ({ uid, ids: leerFavoritos(uid) }));
  const [anuncio, setAnuncio] = useState("");

  // Cambió la persona (entró, salió u otra cuenta): se carga su lista.
  if (lista.uid !== uid) setLista({ uid, ids: leerFavoritos(uid) });

  // Si la lista cambia en otra pestaña, esta se actualiza.
  useEffect(() => {
    if (uid == null) return undefined;
    const alCambiar = (evento) => {
      if (evento.key === claveFavoritos(uid)) setLista({ uid, ids: leerFavoritos(uid) });
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, [uid]);

  const alternar = useCallback(
    (producto) => {
      const id = Number(producto?.id ?? producto?.id_producto);
      if (!Number.isInteger(id)) return;
      const nombre = producto.nombre || producto.name || "Producto";

      // Guardar favoritos requiere cuenta (ver utils/permisos.js): se pide
      // iniciar sesión y, al entrar, el producto queda guardado.
      if (!puede("favoritos")) {
        abrirAcceso({
          motivo: "Inicia sesión o crea una cuenta para guardar tus favoritos.",
          alExito: (cuenta) => {
            const actuales = leerFavoritos(cuenta.id);
            if (!actuales.includes(id)) guardarFavoritos(cuenta.id, [...actuales, id]);
            setAnuncio(`${nombre} agregado a favoritos`);
          }
        });
        return;
      }

      const yaEs = lista.ids.includes(id);
      const ids = yaEs ? lista.ids.filter((x) => x !== id) : [...lista.ids, id];
      guardarFavoritos(uid, ids);
      setLista({ uid, ids });
      setAnuncio(yaEs ? `${nombre} quitado de favoritos` : `${nombre} agregado a favoritos`);
    },
    [lista, uid, puede, abrirAcceso]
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

  return (
    <FavoritosContext.Provider value={valor}>
      {children}
      {/* Avisa a los lectores de pantalla cuando se agrega o quita un favorito */}
      <p className="sr" role="status" aria-live="polite">
        {anuncio}
      </p>
    </FavoritosContext.Provider>
  );
}

export default FavoritosProvider;
