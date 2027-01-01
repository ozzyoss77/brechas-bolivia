import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
export const directorio = 'bolivia/migraciones'

// La revisión de datos viaja dentro del Worker. Otra migración no cambia ese despliegue.
export const ultimaMigracion = () => readdirSync(directorio).filter((f) => f.endsWith('.sql')).sort().at(-1)

const consultas = [
  'SELECT b.*, b.rowid AS alta, e.nombre FROM brechas b JOIN empresas e ON e.id = b.empresa ORDER BY b.fecha DESC, b.rowid DESC',
  'SELECT id, nombre, sector, publica, participacion_publica, privacidad FROM empresas ORDER BY id',
  'SELECT empresa, fecha, titulo, url FROM fuentes ORDER BY empresa, fecha, orden',
  'SELECT id, nombre, descripcion FROM origenes ORDER BY id',
  'SELECT * FROM sanciones ORDER BY fecha DESC, empresa',
  'SELECT * FROM certificaciones ORDER BY empresa, fecha, norma',
  'SELECT empresa, fecha, dia, texto, url FROM cronologia ORDER BY empresa, fecha, dia, rowid',
  'SELECT original, ca FROM traducciones',
]

/** Aplica en memoria los archivos SQL de una carpeta, en orden. Quien la abre la cierra. */
export function aplicarMigraciones(carpeta) {
  const db = new DatabaseSync(':memory:')
  for (const archivo of readdirSync(carpeta)
    .filter((file) => file.endsWith('.sql'))
    .sort())
    db.exec(readFileSync(carpeta + '/' + archivo, 'utf8'))
  return db
}

function leerMigraciones(carpeta) {
  const db = aplicarMigraciones(carpeta)
  try {
    if (db.prepare('PRAGMA foreign_key_check').get()) throw Error('Hay referencias sin ficha o entidad')
    return consultas.map((sql) => db.prepare(sql).all())
  } finally {
    db.close()
  }
}

// Las páginas y D1 parten de las mismas migraciones públicas, incluso sin cuenta.
export function leerRegistro() {
  const [brechas, empresas, fuentes, origenes, sanciones, certificaciones, cronologia, traducciones] =
    leerMigraciones(directorio)
  // Estas claves se usan también como rutas al escribir páginas, tarjetas y miniaturas en disco.
  for (const { id } of empresas)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('Identificador de empresa no válido')
  for (const { empresa, fecha } of brechas)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(empresa) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha))
      throw new Error('Identificador de brecha no válido')

  return {
    brechas,
    empresas,
    fuentes,
    origenes,
    sanciones,
    certificaciones,
    cronologia,
    traducciones: new Map(traducciones.map(({ original, ca }) => [original, ca])),
    historial: Map.groupBy(brechas, (b) => b.empresa),
  }
}
