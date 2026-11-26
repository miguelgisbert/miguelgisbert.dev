export const demos = [
  {
    slug: 'pergolas-gorka',
    name: 'Pérgolas Gorka',
    folder: 'pergolas-gorka',
    city: 'Mutxamel',
    price: 680,
    email: null,
    whatsapp: '+34 671 19 01 10',
    contactName: 'Gorka',
    status: 'contacted_whatsapp',
    notes: 'Proposta enviada abans de crear el panell.',
    demoUrl: 'https://pergolas-gorka.vercel.app/',
    proposalUrl: null,
  },
  {
    slug: 'ref-inter',
    name: 'REF-INTER',
    folder: 'ref-inter',
    city: 'Alicante / Mutxamel',
    price: 680,
    email: 'info@refinted.es',
    whatsapp: '+34 609 640 911',
    contactName: 'José Llobregat',
    status: 'contacted_email',
    notes: 'Enviat abans de crear el panell.',
    demoUrl: 'https://refinter.vercel.app/',
    proposalUrl: 'https://refinter.vercel.app/propuesta.pdf',
  },
  {
    slug: 'centro-veterinario-jg',
    name: 'Centro Veterinario JG',
    folder: 'centro-veterinario-jg',
    city: 'Mutxamel',
    price: 780,
    email: 'clientes@vetjg.com',
    whatsapp: '+34 679 475 391',
    contactName: 'Equipo JG',
    status: 'contacted_email',
    notes: 'Enviat abans de crear el panell.',
    demoUrl: 'https://centro-veterinario-jg.vercel.app/',
    proposalUrl: 'https://centro-veterinario-jg.vercel.app/propuesta.pdf',
  },
  {
    slug: 'talleres-radiga',
    name: 'Talleres Radiga',
    folder: 'talleres-radiga',
    city: 'Mutxamel',
    price: 480,
    email: 'radiga@hotmail.es',
    whatsapp: null,
    contactName: null,
    status: 'contacted_email',
    notes: 'Enviat abans de crear el panell.',
    demoUrl: 'https://talleres-radiga.vercel.app/',
    proposalUrl: 'https://talleres-radiga.vercel.app/propuesta.pdf',
  },
  {
    slug: 'valle-dinosaurios',
    name: 'Valle de los Dinosaurios',
    folder: 'valle-dinosaurios',
    city: 'Mutxamel',
    price: 680,
    email: 'pattyfiestas@hotmail.es',
    whatsapp: '+34 670 854 403',
    contactName: 'Patty',
    status: 'contacted_email',
    notes: 'Enviat abans de crear el panell.',
    demoUrl: 'https://valledelosdinosaurios.vercel.app/',
    proposalUrl: 'https://valledelosdinosaurios.vercel.app/propuesta.pdf',
  },
  {
    slug: 'talleres-pedraza',
    name: 'Talleres Pedraza',
    folder: 'talleres-pedraza',
    city: 'Mutxamel',
    price: 480,
    email: 'pedrazareparaciones@gmail.com',
    whatsapp: '+34 690 846 507',
    contactName: null,
    status: 'new',
    notes: 'WhatsApp pendent de confirmar (690 846 507 / 965 95 03 42).',
    demoUrl: 'https://talleres-pedraza.vercel.app/',
    proposalUrl: 'https://talleres-pedraza.vercel.app/propuesta.pdf',
  },
  {
    slug: 'proauto-mutxamel',
    name: 'Proauto Mutxamel',
    folder: 'proauto-mutxamel',
    city: 'Mutxamel',
    price: 480,
    email: null,
    whatsapp: '+34 638 73 27 49',
    contactName: 'Ángel / Raquel',
    status: 'new',
    notes: 'Sense email públic. Horari pendent de confirmar.',
    demoUrl: 'https://proauto-mutxamel.vercel.app/',
    proposalUrl: 'https://proauto-mutxamel.vercel.app/propuesta.pdf',
  },
  {
    slug: 'neofont',
    name: 'Neofont',
    folder: 'neofont',
    city: 'Mutxamel',
    price: 480,
    email: 'info@neofont.net',
    whatsapp: '+34 652 40 49 36',
    contactName: null,
    status: 'lost',
    notes:
      'No inventar ressenyes ni preus.\nRebutjat: queixa de spam a Resend (26/11/2026). Adreça suprimida; no contactar més.\nDemo retirada de Vercel el 26/11/2026.',
    demoUrl: null,
    proposalUrl: null,
  },
];

export function emailTemplate() {
  return `Hola:

Soy Miguel Gisbert, Ingeniero Informático por la Universidad de Alicante. Diseño y desarrollo webs a medida para negocios locales, con código propio y soporte directo.

He preparado una demo de cómo podría quedar la web de {name}:
{demoUrl}

Y aquí tienes la propuesta en PDF:
{proposalUrl}

La misma persona que hace la web es la que os atiende después: cambios, incidencias, ampliaciones y nuevos proyectos.

El precio es de {price} € + {maintenance} €/año de mantenimiento (dominio, hosting, SSL, correo y mantenimiento técnico), sin cuotas mensuales.

Si os encaja, podemos quedar 15 minutos y os lo explico sin compromiso. Si no os interesa podéis decírmelo y la borro en seguida.

Gracias,`;
}

export function whatsappTemplate() {
  return `Hola 👋

Soy Miguel Gisbert, Ingeniero Informático por la Universidad de Alicante. Diseño y desarrollo webs a medida para negocios locales, con código propio y soporte directo.

He preparado una demo de cómo podría quedar la web de *{name}*:
🔗 {demoUrl}

📄 *Propuesta en PDF:*
{proposalUrl}

💶 *Precio:* {price} € + {maintenance} €/año, sin cuotas mensuales.

Si os encaja, podemos quedar 15 minutos y os lo explico sin compromiso. Si no os interesa, podéis decírmelo y la borro en seguida. 🙌

Gracias,
*Miguel Gisbert*
Software Engineer · Senior Fullstack
miguelgisbert.dev · 655 85 02 43`;
}
