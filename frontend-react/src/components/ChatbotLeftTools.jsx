import { useEffect } from "react";

const WEBHOOK_URL =
  "https://geo98898.app.n8n.cloud/webhook/42422e97-a104-41b3-9bb4-6d7ebf197a54/chat";
const CSS_URL = "https://cdn.jsdelivr.net/npm/@n8n/chat/dist/style.css";
const JS_URL = "https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js";

/**
 * Asistente de compra de LeftTools (widget de n8n).
 * Se monta una sola vez en toda la app: no renderiza nada visible propio,
 * el widget se dibuja en la esquina de la pantalla.
 */
function ChatbotLeftTools() {
  useEffect(() => {
    // Evita montarlo dos veces (React StrictMode ejecuta los efectos dos veces en desarrollo).
    if (window.__leftToolsChat) return undefined;
    window.__leftToolsChat = true;

    if (!document.querySelector("link[data-n8n-chat]")) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = CSS_URL;
      css.dataset.n8nChat = "true";
      document.head.appendChild(css);
    }

    // El tema oscuro de la tienda hace que el texto escrito en el chat sea claro sobre fondo blanco.
    // Se fuerzan colores legibles solo dentro del widget de n8n.
    if (!document.querySelector("style[data-leftools-chat]")) {
      const estilo = document.createElement("style");
      estilo.dataset.leftoolsChat = "true";
      estilo.textContent = `
        [class*="n8n"] textarea,
        [class*="n8n"] input {
          color: #1a1a1a !important;
          background: #ffffff !important;
          caret-color: #1a1a1a !important;
        }
        [class*="n8n"] textarea::placeholder,
        [class*="n8n"] input::placeholder {
          color: #6b6b6b !important;
        }
      `;
      document.head.appendChild(estilo);
    }

    import(/* @vite-ignore */ JS_URL)
      .then(({ createChat }) => {
        createChat({
          webhookUrl: WEBHOOK_URL,
          mode: "window",
          loadPreviousSession: true,
          showWelcomeScreen: false,
          defaultLanguage: "es",
          enableStreaming: true,
          initialMessages: ["¡Hola! Estoy aquí para ayudarte."],
          i18n: {
            es: {
              title: "LeftTools",
              subtitle: "Tu asistente de compra para zurdos",
              footer: "",
              getStarted: "Nueva conversación",
              inputPlaceholder: "Escribe tu pregunta...",
            },
          },
        });
      })
      .catch(() => {
        // Si no carga el widget (sin internet, CDN caído), la tienda sigue funcionando.
        window.__leftToolsChat = false;
      });

    return undefined;
  }, []);

  return null;
}

export default ChatbotLeftTools;
