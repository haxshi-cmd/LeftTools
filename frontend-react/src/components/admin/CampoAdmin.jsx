import "../../styles/formularios.css";

/**
 * Campo de formulario del panel: etiqueta + entrada + ayuda + error.
 * `tipo`: "input" (por defecto), "select" (con <option> como hijos) o "textarea".
 */
function CampoAdmin({ idBase, nombre, etiqueta, error, ayuda, opcional = false, tipo = "input", children, ...entrada }) {
  const id = `${idBase}-${nombre}`;
  const mostrarAyuda = Boolean(ayuda) && !error;
  const descripcion =
    [mostrarAyuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  const comunes = {
    id,
    name: nombre,
    "aria-invalid": error ? "true" : undefined,
    "aria-describedby": descripcion,
    ...entrada
  };

  return (
    <div className={`campo${error ? " campo--error" : ""}`}>
      <label htmlFor={id}>
        {etiqueta}
        {opcional && <span className="campo__opcional"> (opcional)</span>}
      </label>

      {tipo === "select" && <select {...comunes}>{children}</select>}
      {tipo === "textarea" && <textarea rows={3} {...comunes} />}
      {tipo === "input" && <input {...comunes} />}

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

export default CampoAdmin;
