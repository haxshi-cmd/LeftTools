import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import AdminProductos from "../components/admin/AdminProductos";
import "../styles/admin.css";

/**
 * Panel de administración: #/admin (F04). Solo para usuarios con rol "administrador"
 * (ver RutaAdmin en App.jsx). Cada pestaña es una ruta, así se puede abrir directamente.
 */
function Admin() {
  return (
    <main className="container adm">
      <nav className="crumbs" aria-label="Ruta de navegación">
        <Link to="/">Catálogo</Link> › <span aria-current="page">Administración</span>
      </nav>

      <h1>Panel de administración</h1>
      <p className="adm__intro">
        Mantén al día los productos. Los cambios se ven de inmediato en el catálogo.
      </p>

      <nav className="adm-tabs" aria-label="Secciones de administración">
        <NavLink to="/admin/productos">Productos</NavLink>
      </nav>

      <Routes>
        <Route index element={<Navigate to="productos" replace />} />
        <Route path="productos" element={<AdminProductos />} />
        <Route path="*" element={<Navigate to="productos" replace />} />
      </Routes>
    </main>
  );
}

export default Admin;
