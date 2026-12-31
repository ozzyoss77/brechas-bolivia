// La búsqueda del registro, igual en el Worker y en el navegador.

/** Minúsculas y sin tildes. Con texto ASCII evita NFD y la regex Unicode, que es lo más habitual. */
export function normalizar(s: string) {
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 127)
      return s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").toLowerCase().trim()
  }
  return s.toLowerCase().trim()
}

// Las fichas suelen decir solo correo o tarjeta
const coletillas =
  /\b(corre[ou]s?|tar[jg]et(?:as?|es)) (?:electronic(?:os?|s)?|de (?:credit|debit)o?)\b/g

// Lo que se escribe con varias palabras y las fichas dicen con una
const expresiones: [RegExp, string][] = [
  [/\b(?:cedulas?(?: de identidad)?|ci)\b/g, 'dni'],
  [/\b(?:numeros? de )?carnet?s? (?:de |d')identi(?:dad|tat)\b/g, 'dni'],
  [/\b(?:numeros? de )?(?:cuentas?|comptes?) (?:bancari[ao]?s?|corrientes?|corrents?)\b/g, 'iban'],
  [/\bnumeros? de (?:cuenta|compte)s?\b/g, 'iban'],
  [/\bnumeros? de (telefon|movil|mobil)/g, '$1'],
]

/**
 * Las palabras de la búsqueda, normalizadas y sin puntuación a los lados. Las comas y los puntos y coma
 * también separan: «dni,teléfono». Los símbolos sueltos solo cuentan si no hay ninguna palabra.
 */
export function palabras(q?: string) {
  if (!q) return []
  let texto = normalizar(q).replace(coletillas, '$1')
  for (const [expresion, palabra] of expresiones) texto = texto.replace(expresion, palabra)
  const limpias = texto
    .split(/[\s,;]+/)
    .map((p) => p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean)
  return limpias.length ? limpias : texto.split(/\s+/).filter(Boolean)
}

// Los nombres de las entidades no se traducen, así que el castellano y el catalán se mezclan
const equivalentes = [
  ['correo', 'correu', 'email', 'e-mail', 'mail'],
  ['contrasena', 'contrasenya', 'password'],
  ['telefono', 'telefon', 'movil', 'mobil'],
  ['tarjeta', 'targeta'],
  ['direccion', 'adreca', 'domicilio', 'domicili'],
  [
    'iban',
    'cuenta bancaria',
    'cuentas bancarias',
    'numero de cuenta',
    'numeros de cuenta',
    'cuenta corriente',
    'cuentas corrientes',
    'compte bancari',
    'comptes bancaris',
    'numero de compte',
    'numeros de compte',
    'compte corrent',
    'comptes corrents',
  ],
  ['hacienda', 'hisenda', 'aeat', 'agencia tributaria'],
  ['ayuntamiento', 'ajuntament'],
  ['universidad', 'universitat'],
  ['salud', 'salut'],
  ['servicio', 'servei'],
  ['instituto', 'institut'],
  ['federacion', 'federacio'],
]

/** La palabra en singular y en plural, también cuando en catalán cambia la vocal, como targeta y targetes */
const formas = (p: string) => [
  p,
  p + 's',
  p + 'es',
  p.replace(/s$/, ''),
  p.replace(/es$/, ''),
  p.replace(/es$/, 'a'),
  p.replace(/a$/, 'es'),
]

const frasesCompiladas = equivalentes
  .flat()
  .filter((e) => e.includes(' '))
  .flatMap((e) => [...new Set(formas(e))])
  .map((e): [string, RegExp] => [e, new RegExp(`\\b${e}\\b`)])

/** Las expresiones equivalentes de varias palabras que aparecen en el texto. Sueltas no significan lo mismo. */
export const frases = (texto: string) =>
  frasesCompiladas.filter(([, re]) => re.test(texto)).map(([e]) => e)

function variantes(p: string) {
  if (!/^[a-z-]{4,}$/.test(p)) return undefined
  const propias = formas(p)
  const grupo = equivalentes.find((g) => g.some((e) => propias.includes(e))) ?? []
  return new RegExp(`\\b(${[...propias, ...grupo.flatMap(formas)].join('|')})\\b`)
}

/** El texto, ya normalizado, tiene todas las palabras, en cualquier orden: «dni iberdrola» e «iberdrola dni». */
export function contiene(buscadas: string[]) {
  const patrones = buscadas.map(variantes)
  return (texto: string) => buscadas.every((p, i) => texto.includes(p) || !!patrones[i]?.test(texto))
}
