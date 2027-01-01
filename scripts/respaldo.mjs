// Solo se copia el JSON público validado. Nunca se recorre el directorio de trabajo.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { estadoInvestigacion } from '../src/data/registro.ts'
import { leerRegistro } from './registro.mjs'

const archivo = '.cloudflare/output/v1/workers/default/assets/datos/brechas.json'
const contenido = readFileSync(archivo)
const { brechas, empresas, fuentes } = leerRegistro()
const esperadas = brechas.map((b) => ({
  empresa: b.empresa,
  nombre: b.nombre,
  sector: empresas.find((e) => e.id === b.empresa).sector,
  fecha: b.fecha,
  titulo: b.titulo,
  riesgo: b.riesgo,
  ...(b.investigacion ? { estadoEditorial: estadoInvestigacion, revisar: b.revisar } : {}),
  alcancePendiente: !!b.revisar,
  hechos: b.hechos,
  datos: b.datos,
  respuesta: b.respuesta,
  consejo: b.consejo,
  revision: b.revision,
  fuentes: fuentes
    .filter((f) => f.empresa === b.empresa && f.fecha === b.fecha)
    .map((f) => [f.titulo, f.url]),
}))
assert.deepEqual(JSON.parse(contenido), esperadas, 'Vuelve a compilar antes de guardar la copia')
const hash = createHash('sha256').update(contenido).digest('hex')
const objeto = 'brechas-bolivia-respaldos/registro/' + hash + '.json'
const modo = process.argv[2] ?? '--local'
assert.ok(['--local', '--remote'].includes(modo))

const r2 = (accion, ...args) =>
  execFileSync('wrangler', ['r2', 'object', accion, objeto, modo, ...args], {
    maxBuffer: 32 * 1024 * 1024,
  })
r2('put', '--file', archivo, '--content-type', 'application/json')
const copia = r2('get', '--pipe')
assert.ok(copia.equals(contenido), 'El contenido recuperado de R2 no coincide')
console.log('Copia verificada', modo, objeto)
