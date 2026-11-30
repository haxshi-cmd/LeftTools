import "../styles/formularios.css";

/**
 * Campo de formulario accesible: etiqueta + entrada + ayuda + mensaje de error,
 * con los aria-* que relacionan cada texto con su entrada.
 * `adorno` es un elemento opcional junto a la entrada (por ejemplo "Mostrar").
 */
function Campo({ idBase, nombre, etiqueta, error, ayuda, opcional = false, adorno = null, ...entrada }) {
  const id = `${idBase}-${nombre}`;
  const mostrarAyuda = Boolean(ayuda) && !error; // con un error, el error reemplaza a la ayuda
  const descripcion =
    [mostrarAyuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`campo${error ? " campo--error" : ""}`}>
      <label htmlFor={id}>
        {etiqueta}
        {opcional && <span className="campo__opcional"> (opcional)</span>}
      </label>

      <div className="campo__fila">
        <input
          id={id}
          name={nombre}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={descripcion}
          {...entrada}
        />
        {adorno}
      </div>

      {mostrarAyuda && (
        <p id={`${id}-ayuda`} className="campo__ayuda">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="campo__error">
          {error}
        </p>
      )}
    </div>
  );
}

export default Campo;
