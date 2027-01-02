/* eslint-disable @next/next/no-img-element */
import type { Metadata, Viewport } from "next";
import { Fira_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { adminSupportWhatsAppDisplay, adminSupportWhatsAppUrl } from "@/lib/brand";
import { Escena } from "./Escena";
import { Movimiento } from "./Movimiento";
import { Pantallas } from "./Pantallas";
import { TuSistema } from "./TuSistema";
import { WhatsAppIcon } from "./WhatsAppIcon";
import "./landing.css";

const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "800", "900"],
});

const TITLE = "Berea · Sistemas comerciales a la medida en Sincelejo";
const DESCRIPTION =
  "Montamos sistemas personalizados para comerciantes: ventas, inventario, créditos y todas tus tiendas. Dinos qué necesita tu negocio y lo construimos. Cotización gratis.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "https://bereahouse.com/" },
  // El mismo ícono del panel: la <b> sobre morado en la pestaña y el logo completo en la app.
  icons: {
    icon: [
      { url: "/berea/app-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/berea/app-favicon-96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [{ url: "/berea/app-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "es_CO",
    url: "https://bereahouse.com/",
    siteName: "Berea",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#171719",
};

const IMG = "/landing/web";
const LOGIN_URL = "/admin/login";
const INSTAGRAM_URL = "https://www.instagram.com/bereasistemas/";
const COTIZAR_URL = `${adminSupportWhatsAppUrl}?text=${encodeURIComponent(
  "Hola, quiero cotizar un sistema a la medida para mi negocio.",
)}`;

const clientes = [
  { nombre: "Audio Mundial", src: "logo-audio-mundial", w: 420, h: 109, alto: 46 },
  { nombre: "Aleya Shop, Milagros", src: "logo-aleya-shop", w: 420, h: 263, alto: 54 },
  { nombre: "Zona T", src: "logo-zona-t", w: 303, h: 300, alto: 58 },
  { nombre: "La Casa Artesanal", src: "logo-casa-artesanal", w: 420, h: 258, alto: 54 },
  { nombre: "María Paz Imports", src: "logo-maria-paz", w: 420, h: 117, alto: 32 },
  { nombre: "Toro Technology", src: "logo-toro-technology", w: 353, h: 300, alto: 58 },
  { nombre: "Torocell Store", src: "logo-torocell", w: 417, h: 265, alto: 50 },
  { nombre: "Estación iPhone", src: "logo-estacion-iphone", w: 295, h: 88, alto: 34 },
];

const pasos = [
  {
    src: "escuchar",
    titulo: "Nos sentamos a escucharte",
    texto: "Nos cuentas qué te funciona y qué no.",
  },
  {
    src: "analizar",
    titulo: "Analizamos cómo trabajas",
    texto: "Tus ventas, tu mercancía, tus tiendas y quién hace qué.",
  },
  {
    src: "construir",
    titulo: "Construimos tu sistema",
    texto: "Con tu marca y lo que tu equipo necesita.",
  },
  {
    src: "equipo",
    titulo: "Le enseñamos a tu equipo",
    texto: "En tu local, y te acompañamos el primer día.",
  },
] as const;

const avisos = [
  { titulo: "Nueva venta en Norte", texto: "$385.000 · Transferencia" },
  { titulo: "Abono recibido", texto: "$120.000 · Jorge Salgado" },
  { titulo: "Traslado recibido", texto: "12 productos · Tienda Sur" },
];

const preguntas = [
  {
    q: "¿Cuánto cuesta?",
    a: "Depende de lo que tu negocio necesite. Cuéntanos por WhatsApp y te cotizamos gratis.",
  },
  { q: "¿Tengo que empezar de cero?", a: "No. Cargamos tus productos desde un archivo de Excel." },
  { q: "¿Mis datos son míos?", a: "Sí. Si algún día te vas, te entregamos una copia de tu información." },
  { q: "¿Sirve si tengo una sola tienda?", a: "Sí. Lo construimos para un solo local o para varias sedes." },
  {
    q: "¿Qué pasa si se va el internet?",
    a: "Sigues con los datos del celular. Lo que ya registraste queda guardado en línea.",
  },
];

function WhatsAppLink({ className, children }: { className: string; children: ReactNode }) {
  return (
    <a className={className} href={COTIZAR_URL} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function BereaLandingPage() {
  return (
    <div className={`bl ${firaSans.className}`}>
      <Movimiento />
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>

      <header className="cabecera">
        <div className="wrap">
          <a href="#inicio">
            <img className="logo" src={`${IMG}/berea-fondo-oscuro.svg`} alt="Berea, sistemas comerciales" width={149} height={54} />
          </a>
          <nav aria-label="Principal">
            <a className="enlace" href="#tuyo">Arma el tuyo</a>
            <a className="enlace sobra" href="#trabajo">Cómo trabajamos</a>
            <a className="enlace sobra" href="#soporte">Soporte</a>
            <a className="enlace" href={LOGIN_URL}>Entrar a mi sistema</a>
            <WhatsAppLink className="escribenos">Escríbenos</WhatsAppLink>
          </nav>
        </div>
      </header>

      <main id="contenido">
        <section id="inicio" className="wrap hero">
          <div className="hero-copy">
            <h1>
              Tu sistema, hecho a <span>tu medida.</span>
            </h1>
            <p>
              Montamos sistemas personalizados para comerciantes. Dinos qué necesita tu negocio y lo construimos.
            </p>
            <WhatsAppLink className="btn">
              <WhatsAppIcon /> Cotiza gratis por WhatsApp
            </WhatsAppLink>
          </div>
          <div className="equipos" data-vivo>
            <div className="pc">
              <img
                src={`${IMG}/pantalla-reportes.webp`}
                alt="Pantalla de reportes del sistema en el computador, con el logo del negocio"
                width={2000}
                height={1406}
              />
            </div>
            <div className="cel">
              <img
                src={`${IMG}/celular-reportes.webp`}
                alt="El mismo sistema en el celular, con las ventas del día"
                width={640}
                height={1385}
              />
            </div>
            <div className="avisos" aria-hidden="true">
              {avisos.map((a) => (
                <div key={a.titulo} className="aviso">
                  <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
                    <circle cx="15" cy="15" r="15" fill="#7a4fe0" />
                    <path
                      d="M9 15.5l4 4 8-8.500"
                      stroke="#fff"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>
                    <strong>{a.titulo}</strong>
                    <small>{a.texto}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="franja" aria-label="WhatsApp">
          <div className="wrap franja-in">
            <p>Estamos en Sincelejo y vamos a tu negocio a conocerlo.</p>
            <WhatsAppLink className="franja-tel">
              WhatsApp <strong>{adminSupportWhatsAppDisplay}</strong>
            </WhatsAppLink>
          </div>
        </section>

        <section className="clientes" aria-label="Clientes">
          <p className="wrap">Negocios de la región que ya trabajan con nosotros</p>
          <div className="cinta" data-vivo>
            {[0, 1].map((copia) => (
              <ul key={copia} aria-hidden={copia === 1}>
                {clientes.map((c) => (
                  <li key={c.src}>
                    <img
                      src={`${IMG}/${c.src}.webp`}
                      alt={copia === 0 ? c.nombre : ""}
                      width={c.w}
                      height={c.h}
                      style={{ height: c.alto, width: Math.round((c.w / c.h) * c.alto) }}
                    />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>

        <section className="noche">
          <div className="wrap dos">
            <h2 className="h2" data-entra>¿Tu sistema no se ajusta a tu negocio?</h2>
            <p className="texto">
              Te toca adaptarte a él, volver al cuaderno y quedarte hasta tarde cuadrando la caja.
            </p>
          </div>
          <Escena
            nombre="noche"
            className="noche-img"
            alt="Un comerciante preocupado, de noche, frente a un computador viejo que dice: No se puede"
          />
        </section>

        <section id="tuyo" className="tuyo">
          <TuSistema whatsappUrl={adminSupportWhatsAppUrl} />
        </section>

        <section id="trabajo" className="wrap trabajo">
          <h2 className="h2" data-entra>
            Primero conocemos cómo trabaja tu negocio. <span>Después construimos.</span>
          </h2>
          <ol>
            {pasos.map((p) => (
              <li key={p.src} data-entra>
                <Escena nombre={p.src} />
                <div>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="dentro">
          <div className="wrap dentro-in">
            <div className="dos">
              <h2 className="h2" data-entra>Así se ve por dentro</h2>
              <p className="texto">
                Limpio y fácil de usar, con tu logo, tus tiendas y lo que tu equipo hace todos los días.
              </p>
            </div>
            <Pantallas />
            <div className="celulares">
              <img
                src={`${IMG}/celular-reportes.webp`}
                alt="Las ventas del día en el celular"
                width={640}
                height={1385}
                loading="lazy"
              />
              <img
                src={`${IMG}/celular-factura.webp`}
                alt="Una factura lista para cobrar en el celular"
                width={640}
                height={1385}
                loading="lazy"
              />
            </div>
          </div>
        </section>

        <section className="tranquilo">
          <div className="wrap">
            <h2 data-entra>Vete tranquilo.</h2>
            <p>Tu negocio queda en orden, y lo revisas desde el celular.</p>
          </div>
          <Escena
            nombre="playa"
            className="playa"
            alt="El comerciante descansa en una hamaca frente al mar, con sus hijos jugando, mientras el celular le dice: Todo en orden"
          />
        </section>

        <section id="soporte" className="wrap soporte">
          <div className="soporte-copy">
            <h2 className="h2" data-entra>Si algo llega a fallar, aquí estaremos</h2>
            <p className="texto">
              A un WhatsApp de distancia. Te responde una persona del equipo, de lunes a viernes de
              9:00&nbsp;a.&nbsp;m. a 5:00&nbsp;p.&nbsp;m., y los sábados hasta el mediodía.
            </p>
            <Escena nombre="soporte" alt="Una persona de soporte de Berea responde por chat" />
          </div>
          <div className="preguntas">
            <h2>Lo que más nos preguntan</h2>
            <div>
              {preguntas.map((p, i) => (
                <details key={p.q} open={i === 0}>
                  <summary>
                    {p.q}
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 18 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6.5l6 6 6-6" />
                    </svg>
                  </summary>
                  <p>{p.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="cierre">
          <div className="wrap">
            <h2 data-entra>Dinos qué necesitas y lo hacemos</h2>
            <WhatsAppLink className="btn btn-negro">
              <WhatsAppIcon /> Escríbenos al {adminSupportWhatsAppDisplay}
            </WhatsAppLink>
            <p>La cotización es completamente gratis.</p>
          </div>
        </section>
      </main>

      <footer className="pie">
        <div className="wrap">
          <img className="logo" src={`${IMG}/berea-fondo-oscuro.svg`} alt="Berea, sistemas comerciales" width={149} height={54} />
          <span>Sincelejo, Sucre, Colombia</span>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">@bereasistemas</a>
          <a href={LOGIN_URL}>Entrar a mi sistema</a>
        </div>
      </footer>
    </div>
  );
}
