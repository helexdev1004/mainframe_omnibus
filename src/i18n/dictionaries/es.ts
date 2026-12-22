import type { Dictionary } from "./en";

// Spanish, informal address (tú). Four-digit numbers take no separator.
export const es: Dictionary = {
  meta: {
    title: "Main Frame — Tú escribes las preguntas, nosotros hacemos el trabajo de campo",
    description:
      "Obtén valiosos insights del consumidor en múltiples mercados con la plataforma ómnibus de Main Frame. 1000 entrevistas representativas a nivel nacional por mercado.",
  },
  header: {
    nav: {
      waves: "Oleadas ómnibus",
      how: "Cómo funciona",
      markets: "Mercados",
      about: "Nosotros",
    },
    login: "Iniciar sesión",
    access: "Solicitar acceso",
    cta: "Reservar reunión",
    home: "Main Frame — inicio",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    language: "Idioma",
  },
  hero: {
    nextWave: "Próxima oleada",
    headline: {
      plain: ["Tú escribes", "las preguntas,"],
      accent: ["nosotros hacemos", "el trabajo de campo."],
    },
    intro:
      "Obtén valiosos insights del consumidor en múltiples mercados con nuestra plataforma ómnibus.",
    access: "Solicitar acceso",
    meeting: "Reservar reunión",
    stats: [
      ["{markets} mercados", "en 4 regiones"],
      ["1000 entrevistas", "por mercado"],
      ["Representatividad", "nacional"],
    ],
    drag: "Arrastra el globo para explorar",
    bookBy: "Reserva hasta el {date}",
    openTitle: "Abiertas a reservas",
    openMore: {
      country: "+{n} más en otro país",
      countries: "+{n} más en otros países",
      same: "+{n} más",
    },
    video: {
      watch: "Ver la presentación",
      detail: "3 minutos · en inglés",
      title: "Vídeo de presentación de Hello! Omnibus",
      close: "Cerrar el vídeo",
    },
  },
  waves: {
    title: "Próximas oleadas ómnibus",
    intro:
      "Súmate a nuestras próximas oleadas para obtener insights del consumidor rápidos y fiables en tus mercados objetivo. Cada mes cubre un conjunto distinto de países; aquí tienes una selección.",
    schedule: "Ver el calendario ómnibus completo",
    nextWave: "Próxima oleada",
    free: "Gratuita",
    standard: "Estándar",
    interviews: "1000 entrevistas",
    representative: "Representatividad nacional",
    book: "Reservar",
    more: "Más mercados en {month}",
    moreHint: "Ver todas las oleadas del mes",
  },
  how: {
    eyebrow: "Cómo funciona",
    title: "De la solicitud al insight, en seis pasos.",
    steps: [
      {
        title: "Solicita acceso",
        body: "Cuéntanos sobre ti y tu empresa. Lleva menos de un minuto.",
      },
      {
        title: "Creamos tu cuenta",
        body: "Nuestro equipo revisa tus datos y te envía tus credenciales por correo electrónico.",
      },
      {
        title: "Reserva tus oleadas",
        body: "Inicia sesión y elige los mercados y los meses que necesitas.",
      },
      {
        title: "Envía tus preguntas",
        body: "Añádelas en tu portal antes de la fecha límite de la oleada.",
      },
      {
        title: "Hacemos el trabajo de campo",
        body: "Incluimos tus preguntas en nuestro ómnibus, con 1000 entrevistas por mercado.",
      },
      {
        title: "Obtén insights accionables",
        body: "Recibe rápidamente resultados fiables y representativos a nivel nacional.",
      },
    ],
    cta: "Solicitar acceso",
    haveAccount: "¿Ya eres cliente?",
    login: "Iniciar sesión",
  },
  markets: {
    eyebrow: "Mercados",
    title: "Insights del consumidor",
    accent: "en los mercados clave.",
    body: "Nuestras oleadas ómnibus se realizan en más de 40 mercados de Europa, América y Asia-Pacífico. Lanza las mismas preguntas en varios países para comparar, hacer seguimiento y descubrir diferencias significativas entre consumidores.",
    list: "Dónde se realiza el ómnibus",
    sample: "n = 1000",
    areas: {
      label: "Zonas",
      europe: "Europa",
      northAmerica: "Norteamérica",
      southAmerica: "Sudamérica",
      asiaPacific: "Asia-Pacífico",
      pause: "Pausar el recorrido por las regiones",
      play: "Reanudar el recorrido por las regiones",
    },
  },
  why: {
    eyebrow: "Por qué los equipos eligen Main Frame",
    title: "Un socio de confianza para la investigación de consumidores, en Europa y más allá.",
    reasons: [
      {
        title: "Rápido y flexible",
        body: "Obtén insights del consumidor con un calendario ómnibus claramente definido.",
      },
      {
        title: "Coherente y comparable",
        body: "Usa las mismas preguntas en todos los mercados para seguir las diferencias reales.",
      },
      {
        title: "Fiable y representativo",
        body: "1000 entrevistas por mercado, con muestras representativas a nivel nacional.",
      },
    ],
  },
  cta: {
    title: "¿Todo listo para lanzar tu investigación?",
    body: "Solicita acceso para empezar a reservar oleadas, o reserva antes una reunión con nuestro equipo.",
    meeting: "Reservar reunión",
    access: "Solicitar acceso",
    bodyClient:
      "Elige tu próximo mercado y envía tus preguntas, o reserva una reunión para hablar con nuestro equipo.",
    book: "Reservar oleada",
  },
  register: {
    metaTitle: "Solicitar acceso — Main Frame",
    metaDescription:
      "Solicita acceso a la plataforma ómnibus de Main Frame. Cuéntanos quién eres y cuál es tu empresa, y nuestro equipo creará tu cuenta.",
    eyebrow: "Solicitud de acceso",
    title: "Accede a",
    accent: "la plataforma ómnibus.",
    intro:
      "Nuestro equipo se encarga de crear las cuentas. Cuéntanos quién eres y cuál es tu empresa, y nos pondremos en contacto contigo para activar tu acceso.",
    nextTitle: "Qué ocurre después",
    next: [
      { title: "Envías tu solicitud", body: "Te llevará menos de un minuto." },
      { title: "Revisamos tus datos", body: "Nuestro equipo comprueba la información facilitada." },
      { title: "Creamos tu cuenta", body: "Recibirás tus datos de acceso por correo electrónico." },
    ],
    formTitle: "Tus datos",
    formHint: "Todos los campos son obligatorios.",
    fields: {
      firstName: "Nombre",
      lastName: "Apellidos",
      company: "Nombre de la empresa",
      email: "Correo electrónico",
      vat: "NIF-IVA / identificación fiscal",
    },
    emailPlaceholder: "nombre@empresa.es",
    vatPlaceholder: "ESB12345678",
    vatHint:
      "El NIF-IVA o número de identificación fiscal de tu empresa, con el prefijo del país si lo tiene.",
    errors: {
      firstName: "Introduce tu nombre.",
      lastName: "Introduce tus apellidos.",
      name: "Usa solo letras.",
      company: "Introduce el nombre de tu empresa.",
      emailRequired: "Introduce tu correo electrónico.",
      emailInvalid: "Introduce un correo electrónico válido, por ejemplo nombre@empresa.es.",
      vatRequired: "Introduce el NIF-IVA o la identificación fiscal de tu empresa.",
      vatInvalid: "No parece un NIF-IVA ni una identificación fiscal. Usa solo letras y números.",
      summary: "Revisa los campos marcados.",
    },
    submit: "Solicitar acceso",
    haveAccount: "¿Ya tienes una cuenta?",
    login: "Iniciar sesión",
    success: {
      title: "Solicitud recibida",
      body: "Gracias, {name}. Revisaremos los datos de {company} y te escribiremos a {email} en cuanto tu acceso esté activo.",
      home: "Volver al inicio",
      again: "Enviar otra solicitud",
    },
  },
  login: {
    metaTitle: "Iniciar sesión — Main Frame",
    metaDescription:
      "Inicia sesión en la plataforma ómnibus de Main Frame para reservar tu plaza en las próximas oleadas ómnibus.",
    eyebrow: "Iniciar sesión",
    title: "Hola de nuevo",
    accent: "en Main Frame.",
    intro: "Inicia sesión para reservar tu plaza en las próximas oleadas ómnibus.",
    formTitle: "Inicia sesión en tu cuenta",
    fields: {
      email: "Correo electrónico",
      password: "Contraseña",
    },
    emailPlaceholder: "nombre@empresa.es",
    showPassword: "Mostrar contraseña",
    hidePassword: "Ocultar contraseña",
    forgot: "¿Has olvidado tu contraseña?",
    remember: "Mantener la sesión iniciada",
    errors: {
      emailRequired: "Introduce tu correo electrónico.",
      emailInvalid: "Introduce un correo electrónico válido, por ejemplo nombre@empresa.es.",
      passwordRequired: "Introduce tu contraseña.",
      summary: "Revisa los campos marcados.",
    },
    submit: "Iniciar sesión",
    notice: {
      title: "El inicio de sesión aún no está disponible",
      body: "Tus datos tienen el formato correcto, pero el inicio de sesión todavía no se ha activado.",
    },
    noAccount: "¿Aún no tienes cuenta?",
    noAccountBody:
      "Nuestro equipo se encarga de crear las cuentas. Solicita acceso y nos pondremos en contacto contigo para activar la tuya.",
    requestAccess: "Solicitar acceso",
  },
  footer: {
    tagline: "La plataforma ómnibus para insights del consumidor en todos los mercados.",
    rights: "Todos los derechos reservados.",
    privacy: "Privacidad",
    terms: "Términos",
    top: "Main Frame — volver arriba",
  },
};
