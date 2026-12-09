// Textos de la tienda: políticas y preguntas frecuentes (plantillas completas; conviene que un abogado las revise antes de publicar).

export const STORE = {
  name: "Fronti Collection",
  place: "Caguas, Puerto Rico",
  updated: "10 de noviembre de 2026",
  freeShip: 100,
};

export type Policy = { slug: string; title: string; short: string; intro: string; sections: { h: string; p: string[] }[] };

export const POLICIES: Policy[] = [
  {
    slug: "privacidad",
    title: "Política de privacidad",
    short: "Qué datos recogemos y cómo los usamos",
    intro: "En Fronti Collection («la Tienda») respetamos tu privacidad. Esta política explica qué información recogemos cuando visitas la web, te suscribes, creas una cuenta o compras, para qué la usamos y qué derechos tienes.",
    sections: [
      { h: "1. Información que recogemos", p: ["Datos que nos das: nombre, correo electrónico, teléfono (opcional), dirección de envío y facturación, y el contenido de los mensajes que nos escribes.", "Datos de compra: productos, importes, método de envío y estado del pedido. Los datos completos de tu tarjeta los gestiona el procesador de pagos; la Tienda no los almacena.", "Datos técnicos: tipo de dispositivo y navegador, idioma, páginas vistas y fecha y hora de acceso, recogidos mediante cookies y tecnologías similares (ver Política de cookies)."] },
      { h: "2. Para qué usamos tu información", p: ["Procesar y entregar tus pedidos, gestionar pagos, devoluciones y atención al cliente.", "Enviarte avisos de lanzamientos y novedades si te has suscrito (puedes darte de baja en cualquier momento).", "Mejorar la web, prevenir fraudes y cumplir obligaciones legales y fiscales."] },
      { h: "3. Con quién la compartimos", p: ["Solo con proveedores necesarios para prestar el servicio: plataforma de comercio electrónico (Shopify), procesadores de pago, empresas de transporte, herramientas de correo y analítica.", "No vendemos tus datos personales. Exigimos a nuestros proveedores que los traten con confidencialidad y solo para los fines indicados."] },
      { h: "4. Conservación", p: ["Guardamos los datos mientras mantengas una cuenta o relación con nosotros y durante el tiempo que exijan las obligaciones legales, contables y fiscales. Después se eliminan o se anonimizan."] },
      { h: "5. Tus derechos", p: ["Puedes solicitar acceso, corrección, eliminación o copia de tus datos, y retirar tu consentimiento de marketing en cualquier momento.", "Si resides en un estado o jurisdicción que reconoce derechos adicionales (por ejemplo, California), también puedes pedirnos que no vendamos ni compartamos tu información; indicamos que no la vendemos.", "Para ejercer estos derechos escríbenos al correo de contacto indicado abajo. Responderemos en un plazo razonable y podemos pedirte verificar tu identidad."] },
      { h: "6. Menores", p: ["La Tienda no está dirigida a menores de 13 años y no recogemos conscientemente sus datos. Algunos productos están restringidos a mayores de 21 años."] },
      { h: "7. Seguridad", p: ["Aplicamos medidas técnicas y organizativas razonables (cifrado en tránsito, control de acceso). Ningún sistema es infalible: avísanos si crees que tu cuenta ha sido comprometida."] },
      { h: "8. Cambios y contacto", p: ["Podemos actualizar esta política; la fecha de la última revisión figura al principio. Si tienes dudas, escríbenos a contacto@elparcemgmt.com."] },
    ],
  },
  {
    slug: "terminos",
    title: "Términos y condiciones",
    short: "Reglas de uso de la tienda y de compra",
    intro: "Al navegar por la Tienda y realizar pedidos aceptas estos términos. Léelos con calma: regulan el uso de la web, las compras y la relación entre tú y Fronti Collection.",
    sections: [
      { h: "1. La tienda", p: ["Fronti Collection es la tienda oficial del museo de El Lápiz Endiamantau, con base en Caguas, Puerto Rico. Los productos se anuncian como «Coming soon» hasta su lanzamiento: mientras tanto no se pueden comprar."] },
      { h: "2. Cuenta y uso", p: ["Puedes comprar sin cuenta o iniciar sesión con Shop. Eres responsable de la información que facilitas y de mantener segura tu cuenta.", "No puedes usar la web para fines ilícitos, intentar vulnerar su seguridad ni copiar su contenido sin permiso."] },
      { h: "3. Productos, precios y disponibilidad", p: ["Los precios se muestran en dólares estadounidenses (USD) salvo que se indique otra moneda, e incluyen impuestos cuando la ley lo exija; el envío se calcula al pagar.", "Las imágenes son orientativas. Nos reservamos el derecho de corregir errores de precio o descripción y de cancelar pedidos afectados, reembolsando íntegramente lo pagado."] },
      { h: "4. Pedidos y pago", p: ["El contrato se perfecciona cuando confirmamos el pedido por correo. Podemos rechazar o cancelar pedidos por sospecha de fraude, falta de stock o datos incorrectos.", "Aceptamos los métodos de pago mostrados en la caja; el pago lo procesa un proveedor externo seguro."] },
      { h: "5. Productos para mayores de 21", p: ["Los accesorios para fumadores se venden solo a mayores de 21 años y no contienen tabaco. Al comprarlos confirmas tu edad; podemos pedir verificación en la entrega."] },
      { h: "6. Envíos y devoluciones", p: ["Se rigen por la Política de envíos y la Política de devoluciones y reembolsos, que forman parte de estos términos."] },
      { h: "7. Propiedad intelectual", p: ["Marcas, logotipos, música, imágenes, textos y diseños de la Tienda y del museo pertenecen a sus titulares y están protegidos. No se concede ninguna licencia salvo el uso personal de la web."] },
      { h: "8. Limitación de responsabilidad", p: ["La web se ofrece «tal cual». En la medida permitida por la ley, no respondemos por daños indirectos o por interrupciones ajenas a nuestro control. Nada limita los derechos que la ley te reconoce como consumidor."] },
      { h: "9. Ley aplicable", p: ["Estos términos se rigen por las leyes del Estado Libre Asociado de Puerto Rico y las leyes federales de Estados Unidos que resulten aplicables. Intentaremos resolver cualquier conflicto de forma amistosa antes de acudir a los tribunales competentes."] },
      { h: "10. Contacto", p: ["Para cualquier duda sobre estos términos escríbenos a contacto@elparcemgmt.com."] },
    ],
  },
  {
    slug: "devoluciones",
    title: "Devoluciones y reembolsos",
    short: "Cómo devolver un pedido y cuándo se reembolsa",
    intro: "Queremos que te guste lo que compras. Si algo no es lo que esperabas, esta es la forma de devolverlo.",
    sections: [
      { h: "1. Plazo", p: ["Tienes 30 días naturales desde la entrega para solicitar una devolución."] },
      { h: "2. Condiciones", p: ["La prenda debe estar sin usar, sin lavar, con sus etiquetas y en su embalaje original.", "No se aceptan devoluciones de accesorios para fumadores abiertos, de piezas personalizadas ni de tarjetas regalo. Los artículos en liquidación se marcarán como venta final."] },
      { h: "3. Cómo solicitarla", p: ["Escríbenos desde la página de contacto con tu número de pedido y el motivo. Te enviaremos las instrucciones y la dirección de devolución en un plazo de 2 días hábiles."] },
      { h: "4. Reembolsos", p: ["Cuando recibamos y revisemos el paquete te avisaremos por correo. El reembolso se hace al método de pago original en 5–10 días hábiles.", "Los gastos de envío originales no se reembolsan salvo que el error sea nuestro. Los gastos de devolución corren por cuenta del cliente, salvo producto defectuoso o equivocado."] },
      { h: "5. Cambios de talla", p: ["Si necesitas otra talla, devuélvenos la prenda y haz un nuevo pedido; así te aseguramos el stock."] },
      { h: "6. Productos defectuosos o dañados", p: ["Si tu pedido llega dañado o defectuoso, avísanos en las primeras 72 horas con fotos. Lo reponemos o reembolsamos sin coste."] },
    ],
  },
  {
    slug: "envios",
    title: "Política de envíos",
    short: "Zonas, plazos y costes de envío",
    intro: "Enviamos a Puerto Rico y a Estados Unidos. Aquí tienes cómo funcionan los plazos y costes.",
    sections: [
      { h: "1. Zonas", p: ["Puerto Rico y Estados Unidos (50 estados). Si necesitas otro destino, escríbenos."] },
      { h: "2. Plazos y costes", p: ["Estándar: 3–5 días hábiles. Envío gratis en pedidos desde $100.", "Express: 1–2 días hábiles, con coste adicional mostrado en la caja.", "Recogida en San Juan: gratis, sujeta a disponibilidad; te avisaremos cuando esté listo."] },
      { h: "3. Preparación", p: ["Los pedidos se preparan en 1–2 días hábiles. Los lanzamientos de edición limitada pueden tardar algo más y te avisaremos."] },
      { h: "4. Seguimiento", p: ["Recibirás un correo con el número de seguimiento cuando salga tu pedido."] },
      { h: "5. Direcciones e incidencias", p: ["Revisa tu dirección antes de pagar. Si el paquete se pierde o llega con daños, contáctanos y lo gestionaremos con el transportista.", "Los paquetes con accesorios para fumadores requieren una persona mayor de 21 años para recibirlos."] },
      { h: "6. Impuestos y aduanas", p: ["Los impuestos aplicables se calculan en la caja. Para envíos fuera de la zona de cobertura, los aranceles correrían por cuenta del cliente."] },
    ],
  },
  {
    slug: "cookies",
    title: "Política de cookies",
    short: "Qué cookies usamos y cómo gestionarlas",
    intro: "Usamos cookies y almacenamiento local para que la tienda funcione y, si lo aceptas, para entender cómo se usa y mejorar la experiencia.",
    sections: [
      { h: "1. Qué son", p: ["Pequeños archivos o datos que el navegador guarda en tu dispositivo. Sirven para recordar tu carrito, tus preferencias y, con tu permiso, medir el uso de la web."] },
      { h: "2. Categorías", p: ["Necesarias: imprescindibles para el carrito, el inicio de sesión y la seguridad. No se pueden desactivar.", "Analíticas: estadísticas anónimas de uso para mejorar la web. Solo con tu consentimiento.", "Marketing: medición de campañas y contenido personalizado. Solo con tu consentimiento."] },
      { h: "3. Lo que guardamos en tu navegador", p: ["Carrito de la compra, preferencias de cookies, sesión demo, búsquedas recientes y correo de suscripción si lo facilitas. Todo queda en tu dispositivo."] },
      { h: "4. Cómo cambiar tu decisión", p: ["Pulsa «Preferencias de cookies» en el pie de página para aceptar, rechazar o personalizar. También puedes borrar los datos desde los ajustes de tu navegador."] },
    ],
  },
  {
    slug: "accesibilidad",
    title: "Accesibilidad",
    short: "Nuestro compromiso con una web para todas las personas",
    intro: "Queremos que cualquiera pueda explorar y comprar en Fronti Collection, con independencia de sus capacidades o del dispositivo que use.",
    sections: [
      { h: "1. Qué hacemos", p: ["Contraste suficiente, tamaños de texto legibles, navegación con teclado y etiquetas para lectores de pantalla en botones y formularios.", "Respetamos la preferencia «reducir movimiento» del sistema y desactivamos las animaciones intensas cuando está activa."] },
      { h: "2. Limitaciones conocidas", p: ["El museo 3D es una experiencia visual; la tienda ofrece una versión completa sin 3D con la misma información."] },
      { h: "3. Ayúdanos a mejorar", p: ["Si encuentras una barrera, escríbenos a contacto@elparcemgmt.com indicando la página y el problema. Trataremos de resolverlo lo antes posible."] },
    ],
  },
];

export const policyBySlug = (slug: string) => POLICIES.find((p) => p.slug === slug);

export const FAQ: { group: string; items: { q: string; a: string }[] }[] = [
  {
    group: "Pedidos y lanzamientos",
    items: [
      { q: "¿Por qué todos los productos aparecen como «Coming soon»?", a: "La colección 001 aún no se ha lanzado. Puedes dejarnos tu correo en cualquier ficha o en el pie de página y te avisamos el día que salga." },
      { q: "¿Habrá edición limitada?", a: "Algunas piezas, como el vinilo, serán de tirada limitada y numerada. Lo indicaremos en la ficha del producto." },
      { q: "¿Puedo reservar o hacer un preorder?", a: "De momento no. Cuando se abra la venta, la compra se hará desde la propia ficha." },
    ],
  },
  {
    group: "Envíos",
    items: [
      { q: "¿A dónde enviáis?", a: "A Puerto Rico y a todo Estados Unidos. Si necesitas otro destino, escríbenos desde la página de contacto." },
      { q: "¿Cuánto tarda y cuánto cuesta?", a: "Estándar de 3 a 5 días hábiles y express de 1 a 2. El envío estándar es gratis desde $100." },
      { q: "¿Puedo recoger mi pedido?", a: "Sí, en San Juan, sin coste y según disponibilidad. Te avisaremos por correo." },
    ],
  },
  {
    group: "Devoluciones",
    items: [
      { q: "¿Cuál es el plazo para devolver?", a: "30 días desde la entrega, con la prenda sin usar y con etiquetas." },
      { q: "¿Cómo pido una devolución o un cambio de talla?", a: "Escríbenos con tu número de pedido desde Contacto. Te enviamos las instrucciones en 2 días hábiles." },
    ],
  },
  {
    group: "Cuenta y pagos",
    items: [
      { q: "¿Necesito cuenta para comprar?", a: "No. Puedes comprar como invitado o iniciar sesión con Shop para ir más rápido." },
      { q: "¿Qué métodos de pago aceptáis?", a: "Tarjeta, Apple Pay y Google Pay. El pago lo procesa un proveedor seguro." },
      { q: "¿Los accesorios para fumadores tienen tabaco?", a: "No. Son accesorios de marca, se venden vacíos y solo a mayores de 21 años." },
    ],
  },
];
