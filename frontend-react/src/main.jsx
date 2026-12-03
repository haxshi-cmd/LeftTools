import React from "react";
import "./styles/global.css";
import "./styles/products.css";
import "./styles/tienda.css";
import "./styles/carrito.css";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App.jsx";
import NotificacionesProvider from "./context/NotificacionesProvider";
import AuthProvider from "./context/AuthProvider";
import FavoritosProvider from "./context/FavoritosProvider";
import CarritoProvider from "./context/CarritoProvider";


ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <HashRouter>
      <NotificacionesProvider>
        <AuthProvider>
          <FavoritosProvider>
            <CarritoProvider>
              <App />
            </CarritoProvider>
          </FavoritosProvider>
        </AuthProvider>
      </NotificacionesProvider>
    </HashRouter>
  </React.StrictMode>
);