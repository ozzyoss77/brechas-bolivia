// Aplica las migraciones pendientes a la base de datos local o, con --remoto, a la de producción.
// En producción también publica el índice, los detalles y la versión en KV para evitar consultas a D1 en runtime.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ejecutarCf, lanzarCf } from './cf.mjs'
import { config, conCuenta } from './config.mjs'
import { directorio, leerRegistro, ultimaMigracion } from './registro.mjs'
import { detallar } from '../src/data/detalle.ts'
import { leerDatos } from '../src/data/guias.ts'

const remoto = process.argv.includes('--remoto')
if (remoto && !(conCuenta && config.namespace && config.accountId))
  throw new Error('Configura D1, KV y la cuenta de Brechas Bolivia antes de publicar.')
const registro = leerRegistro()
const argumentos = ['d1', 'migrations', 'apply', config.baseDatos, '--dir', directorio]
if (!remoto) argumentos.push('--local')
console.log('Brechas Bolivia · D1 ' + (remoto ? 'de producción' : 'local'))
const { status, error } = lanzarCf(argumentos, { stdio: 'inherit' })
if (error) console.error(error.message)
const estado = status ?? 1
process.exitCode = estado

if (remoto && estado === 0 && config.namespace) {
  const sql = "SELECT name version FROM d1_migrations ORDER BY id DESC LIMIT 1"
  const salida = ejecutarCf(['d1', 'query', config.baseDatos, '--sql=' + sql], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const version = JSON.parse(salida)[0]?.results?.[0]?.version
  if (version !== ultimaMigracion()) throw new Error('D1 y la revisión local no coinciden')
  const { brechas, empresas, fuentes, traducciones } = registro
  const slug = (b) => b.empresa + '-' + b.fecha
  const indice = {
    v: version,
    e: empresas.map((e) => [
      e.id,
      e.nombre,
      e.sector,
      e.publica,
      e.participacion_publica,
      traducciones.get(e.participacion_publica) ?? null,
    ]),
    b: brechas.map((b) => [
      b.empresa,
      b.fecha,
      b.riesgo,
      b.resumen,
      b.titulo,
      b.datos,
      b.revision,
      b.revisar,
      traducciones.get(b.resumen),
      traducciones.get(b.titulo),
      traducciones.get(b.datos),
      detallar(b.datos, leerDatos(b.expuestos)),
      !!b.investigacion,
    ]),
  }
  const detalle = {
    v: version,
    b: brechas.map((b) => [slug(b), b.hechos, b.respuesta, b.consejo]),
    f: fuentes.map((f) => [slug(f), f.titulo, f.url]),
  }
  const carpeta = mkdtempSync(join(tmpdir(), 'brechas-kv-'))
  try {
    const subir = (clave, contenido) => {
      const ruta = join(carpeta, clave.replace(/[^a-z0-9_-]/gi, '_') + '.json')
      writeFileSync(ruta, contenido)
      ejecutarCf(['kv', 'keys', 'put', clave, '--namespace-id', config.namespace, '--file', ruta], {
        stdio: 'inherit',
      })
      const leido = ejecutarCf(['kv', 'keys', 'get', clave, '--namespace-id', config.namespace], {
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
      })
      if (leido.trimEnd() !== contenido) throw new Error('KV no coincide con el registro')
    }
    subir('datos-i6:' + version, JSON.stringify(indice))
    subir('datos-d:' + version, JSON.stringify(detalle))
    ejecutarCf(
      ['kv', 'keys', 'put', 'datos-version', '--namespace-id', config.namespace, '--body', version],
      { stdio: 'inherit' },
    )
    console.log('Copia publicada en KV: ' + version)
  } finally {
    rmSync(carpeta, { recursive: true, force: true })
  }
}
