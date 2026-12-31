import { fecha } from './registro.ts'

export const asunto = 'Solicitud de acceso a mis datos personales'
export const asuntoSupresion = 'Solicitud de supresión de mis datos personales'

export const asuntoCa = 'Sol·licitud d’accés a les meves dades personals'
export const asuntoSupresionCa = 'Sol·licitud de supressió de les meves dades personals'

const saludo = (entidad?: string, aviso?: string) =>
  `A la persona responsable de protección de datos${entidad ? ' de ' + entidad : ''}:

Me llamo [nombre y apellidos].${aviso ? ` Les escribo por la brecha de seguridad de la que se avisó el ${fecha(aviso)}.` : ''}`

const firma = `Por favor, indíquenme cómo verificar mi identidad por un canal seguro y cuál es el número de seguimiento de mi solicitud.

Atentamente,
[nombre y apellidos]`

export function solicitud(entidad?: string, aviso?: string) {
  return `${saludo(entidad, aviso)}

Solicito información sobre los siguientes puntos.

1. ¿Algún incidente afectó mis datos personales? ¿Qué información y en qué fecha?
2. ¿Qué datos guardan sobre mí y de dónde provienen? ¿Cómo puedo obtener una copia?
3. ¿Para qué los usan, con quién los comparten y cuánto tiempo los conservan?
4. ¿Qué medidas han tomado para protegerlos y qué me recomiendan hacer?

${firma}`
}

export function supresion(entidad?: string, aviso?: string) {
  return `${saludo(entidad, aviso)}

Les pido que eliminen mis datos personales que ya no necesiten y me confirmen qué información han borrado. Si deben conservar algún dato, les pido que indiquen cuál, por qué motivo y hasta cuándo.

${firma}`
}

export const correo = (destino: string, texto: string, tema = asunto) =>
  `mailto:${destino}?subject=${encodeURIComponent(tema)}&body=${encodeURIComponent(texto.replaceAll('\n', '\r\n'))}`
