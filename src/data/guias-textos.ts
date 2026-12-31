import type { Dato } from './guias'

/** Título y texto. El texto admite enlaces como [texto](url). */
type Paso = [titulo: string, texto: string]

export interface Guia {
  titulo: string
  descripcion: string
  entrada: string[]
  ahora: Paso[]
  /** Qué hacer si alguien ya ha usado los datos. */
  usado: { titulo: string; pasos: Paso[] }
  /** Lo que no hace falta o no sirve. */
  innecesario: string[]
  fuentes: [string, string][]
}

/** Última vez que se contrastaron las guías con sus fuentes. */
export const revisionGuias = '2026-12-31'

const att: Paso = ['ATT · Bloquea la Estafa', 'https://bloquealaestafa.att.gob.bo/']
const asfi: Paso = ['ASFI · Seguridad ante fraudes digitales', 'https://asfi.gob.bo/node/1486']
const identidad: Paso = [
  'FTC · Robo de identidad',
  'https://consumidor.ftc.gov/articulos/lo-que-hay-que-saber-sobre-el-robo-de-identidad',
]
const claves: Paso = [
  'FTC · Cómo proteger tus cuentas',
  'https://consumidor.ftc.gov/articulos/como-crear-contrasenas-solidas-y-otras-maneras-de-proteger-sus-cuentas',
]
const engano: Paso = [
  'FTC · Cómo reconocer mensajes falsos',
  'https://consumidor.ftc.gov/alertas-para-consumidores/2025/04/protegete-de-las-estafas-de-phishing',
]
const evidencia: Paso = [
  'Guarda la evidencia',
  'Anota la fecha, el canal y el número de reclamo. Conserva los comprobantes y las capturas en privado.',
]
const banco: Paso = [
  'Habla con tu banco',
  'Usa el teléfono que figura en tu tarjeta o entra a la aplicación habitual. Si ya hay un cargo desconocido, repórtalo de inmediato.',
]

export const guias: Record<Dato, Guia> = {
  dni: {
    titulo: 'Qué hacer si se filtró tu cédula de identidad o pasaporte',
    descripcion:
      'Cómo detectar una posible suplantación y qué hacer si aparece un contrato a tu nombre.',
    entrada: [
      'Averigua si se expuso solo el número de documento o también una imagen. Una copia puede facilitar intentos de suplantación.',
    ],
    ahora: [
      [
        'Pregunta a la entidad',
        'Pide que te precise los documentos afectados, la fecha y las medidas que ha tomado.',
      ],
      [
        'Vigila nuevas altas',
        'Atiende avisos sobre líneas telefónicas, créditos o cuentas que no pediste. Confirma su origen directamente con la institución.',
      ],
    ],
    usado: {
      titulo: 'Si aparece un trámite que no hiciste',
      pasos: [
        [
          'Desconoce la operación',
          'Comunica la suplantación a la entidad que registró el trámite. Solicita una revisión y constancia del reclamo.',
        ],
        evidencia,
      ],
    },
    innecesario: [
      'Evita enviar otra copia de tu cédula por un mensaje inesperado, aunque conozcan tu nombre y tu número de documento.',
    ],
    fuentes: [identidad, att],
  },
  iban: {
    titulo: 'Qué hacer si se filtró tu número de cuenta bancaria',
    descripcion: 'Cómo revisar transferencias y detectar intentos de estafa con tus datos bancarios.',
    entrada: [
      'Un número de cuenta puede servir para dar credibilidad a una llamada falsa. Comprueba si también quedaron expuestas tus claves.',
    ],
    ahora: [
      [
        'Revisa los movimientos',
        'Activa las notificaciones de la aplicación y revisa los importes y destinatarios.',
      ],
      [
        'Comprueba cada pago',
        'Antes de aceptar una operación por QR, lee el monto y el nombre de quien recibirá el dinero. Nunca compartas un código de autorización.',
      ],
    ],
    usado: { titulo: 'Si el dinero salió de tu cuenta', pasos: [banco, evidencia] },
    innecesario: ['No transfieras tu saldo a una supuesta cuenta segura por indicación de una llamada.'],
    fuentes: [asfi, att, identidad],
  },
  tarjeta: {
    titulo: 'Qué hacer si se filtraron los datos de tu tarjeta',
    descripcion: 'Cuándo bloquear una tarjeta y cómo informar al banco de un consumo desconocido.',
    entrada: [
      'Comprueba si el aviso menciona el número completo de la tarjeta, su vencimiento o el código de seguridad.',
    ],
    ahora: [
      [
        'Protege la tarjeta',
        'Si se expusieron datos para pagar, bloquéala desde la aplicación oficial o llama al emisor y consulta si debes reemplazarla.',
      ],
      ['Activa alertas', 'Revisa cargos pequeños, compras por internet y pagos pendientes.'],
    ],
    usado: { titulo: 'Si ves un consumo desconocido', pasos: [banco, evidencia] },
    innecesario: [
      'No compartas el PIN ni el código de seguridad con quien diga que va a cancelar un pago.',
    ],
    fuentes: [asfi, identidad, engano],
  },
  contrasena: {
    titulo: 'Qué hacer si se filtró tu contraseña',
    descripcion:
      'Cambia la clave expuesta, revisa las sesiones y protege las cuentas donde la repetiste.',
    entrada: [
      'Si usaste la misma clave en varios sitios, cualquiera de esas cuentas puede estar en riesgo.',
    ],
    ahora: [
      [
        'Cambia las claves repetidas',
        'Empieza por tu correo si comparte esa contraseña. Entra desde la aplicación oficial y elige una clave larga y distinta para cada cuenta.',
      ],
      [
        'Refuerza el acceso',
        'Cierra sesiones desconocidas y activa la verificación en dos pasos. Un gestor de contraseñas puede ayudarte a guardar claves únicas.',
      ],
    ],
    usado: {
      titulo: 'Si perdiste el acceso',
      pasos: [
        [
          'Recupera la cuenta',
          'Usa la recuperación oficial. Revisa el correo y el teléfono asociados, las reglas de reenvío y los dispositivos conectados.',
        ],
        [
          'Avisa a tus contactos',
          'Si alguien escribió desde tu cuenta, avísales por otra vía antes de que respondan o envíen dinero.',
        ],
      ],
    },
    innecesario: ['Evita probar tu contraseña en páginas que prometen decirte si se filtró.'],
    fuentes: [claves, engano],
  },
  contacto: {
    titulo: 'Qué hacer si se filtró tu teléfono, correo o dirección',
    descripcion: 'Cómo reconocer llamadas y mensajes fraudulentos y dónde reportarlos en Bolivia.',
    entrada: [
      'Una persona que conoce tu nombre o tu domicilio puede hacerse pasar por una empresa que conoces.',
    ],
    ahora: [
      [
        'Verifica por otra vía',
        'Cuelga y busca tú el número oficial. Evita abrir enlaces o archivos recibidos bajo presión.',
      ],
      [
        'Protege tu línea',
        'Si pierdes la señal de forma inesperada, consulta a tu operadora si hubo un cambio de SIM que no pediste.',
      ],
    ],
    usado: {
      titulo: 'Si recibiste un intento de estafa',
      pasos: [
        evidencia,
        [
          'Repórtalo',
          'En Bolivia puedes consultar [Bloquea la Estafa](https://bloquealaestafa.att.gob.bo/) de la ATT. Si diste credenciales bancarias, contacta de inmediato a tu banco.',
        ],
      ],
    },
    innecesario: ['No respondas al remitente con contraseñas ni códigos de verificación.'],
    fuentes: [att, engano],
  },
  salud: {
    titulo: 'Qué hacer si se filtraron tus datos de salud',
    descripcion:
      'Cómo revisar tu historia clínica y detectar prestaciones registradas por error a tu nombre.',
    entrada: [
      'Pide al centro de salud que te indique si se expusieron datos administrativos, diagnósticos, recetas o resultados.',
    ],
    ahora: [
      [
        'Revisa tu historial',
        'Busca consultas, medicamentos o resultados que no reconozcas. Si hay un error que puede afectar tu atención, avisa al personal de salud.',
      ],
      [
        'Protege tus documentos',
        'Utiliza un canal verificado del centro de salud para revisar la información.',
      ],
    ],
    usado: {
      titulo: 'Si alguien recibió atención a tu nombre',
      pasos: [
        [
          'Pide una revisión',
          'Contacta al centro o aseguradora. Identifica los registros incorrectos y pide que los revisen y corrijan.',
        ],
        evidencia,
      ],
    },
    innecesario: ['No publiques informes médicos para demostrar la filtración.'],
    fuentes: [
      [
        'FTC · Robo de identidad médica',
        'https://consumidor.ftc.gov/articulos/lo-que-hay-que-saber-sobre-el-robo-de-identidad-medica',
      ],
      engano,
    ],
  },
}
