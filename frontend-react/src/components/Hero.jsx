import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ENVIO_GRATIS_DESDE } from "../utils/carrito";
import { dinero } from "../utils/dinero";
import { enlaceCategoria } from "../utils/categorias";

const SLIDES = [
  {
    id: "zurdos",
    eyebrow: "Hecho para la mano izquierda",
    titulo: "Todo lo que necesitas para vivir en zurdo",
    texto: "Tijeras, cuadernos, herramientas y más, pensados para que nada te quede al revés.",
    cta: "Ver el catálogo",
    accion: "catalogo",
    icono: "✂️"
  },
  {
    id: "envio",
    eyebrow: "Envío gratis",
    titulo: `Envío gratis en compras desde ${dinero(ENVIO_GRATIS_DESDE)}`,
    texto: "Arma tu carrito, paga con tu tarjeta de crédito o débito y listo.",
    cta: "Ver destacados",
    accion: "destacados",
    icono: "📦"
  },
  {
    id: "papeleria",
    eyebrow: "Regreso a clases",
    titulo: "Escritura y papelería sin manchas ni molestias",
    texto: "Cuadernos con espiral al lado correcto y tijeras de filo invertido.",
    cta: "Ver papelería",
    to: enlaceCategoria("Escritura y papeleria"),
    icono: "📓"
  }
];

const INTERVALO = 6000;

function irA(id) {
  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reducir ? "auto" : "smooth" });
}

/**
 * Banner principal con carrusel. Se mueve solo cada 6 s, se detiene al pasar el
 * mouse o enfocar un control, y tiene botón de pausa. Sin movimiento automático
 * si la persona pidió "reducir movimiento".
 */
function Hero() {
  const [actual, setActual] = useState(0);
  const [pausaManual, setPausaManual] = useState(false);
  const [encima, setEncima] = useState(false);
  const [reducir] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const andando = !pausaManual && !encima && !reducir;

  useEffect(() => {
    if (!andando) return undefined;
    const t = setInterval(() => setActual((n) => (n + 1) % SLIDES.length), INTERVALO);
    return () => clearInterval(t);
  }, [andando]);

  const mover = (paso) => setActual((n) => (n + paso + SLIDES.length) % SLIDES.length);

  return (
    <section
      className="hero"
      aria-roledescription="carrusel"
      aria-label="Promociones"
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setEncima(true)}
      onBlur={() => setEncima(false)}
    >
      <div className="hero__pista" style={{ transform: `translateX(-${actual * 100}%)` }}>
        {SLIDES.map((s, i) => (
          <article
            key={s.id}
            className={`hero__slide hero__slide--${s.id}`}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${SLIDES.length}`}
            aria-hidden={i !== actual}
            inert={i !== actual}
          >
            <div className="hero__texto">
              <p className="hero__eyebrow">{s.eyebrow}</p>
              <h2>{s.titulo}</h2>
              <p>{s.texto}</p>
              {s.to ? (
                <Link className="btn btn--acento" to={s.to}>{s.cta}</Link>
              ) : (
                <button type="button" className="btn btn--acento" onClick={() => irA(s.accion)}>
                  {s.cta}
                </button>
              )}
            </div>
            <span className="hero__icono" aria-hidden="true">{s.icono}</span>
          </article>
        ))}
      </div>

      <button type="button" className="hero__flecha hero__flecha--ant" aria-label="Diapositiva anterior" onClick={() => mover(-1)}>
        ‹
      </button>
      <button type="button" className="hero__flecha hero__flecha--sig" aria-label="Diapositiva siguiente" onClick={() => mover(1)}>
        ›
      </button>

      <div className="hero__control">
        <button
          type="button"
          className="hero__pausa"
          aria-pressed={pausaManual}
          aria-label={pausaManual ? "Reanudar carrusel" : "Pausar carrusel"}
          onClick={() => setPausaManual((p) => !p)}
        >
          {pausaManual ? "▶" : "❚❚"}
        </button>
        <div className="hero__puntos">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="hero__punto"
              aria-label={`Ir a la diapositiva ${i + 1}`}
              aria-current={i === actual}
              onClick={() => setActual(i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;
