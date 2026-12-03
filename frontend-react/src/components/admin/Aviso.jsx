import { Link } from "react-router-dom";

/** Mensaje de resultado: { tipo: "ok" | "error", texto, enlace?: { a, texto } }. Se anuncia a lectores de pantalla. */
function Aviso({ mensaje }) {
  if (!mensaje || !mensaje.texto) return null;
  const error = mensaje.tipo === "error";
  return (
    <p className={`adm-aviso adm-aviso--${error ? "error" : "ok"}`} role={error ? "alert" : "status"}>
      {mensaje.texto}
      {mensaje.enlace && (
        <>
          {" "}
          <Link to={mensaje.enlace.a}>{mensaje.enlace.texto}</Link>
        </>
      )}
    </p>
  );
}

export default Aviso;
