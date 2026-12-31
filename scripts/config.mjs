import { existsSync, readFileSync } from 'node:fs'

const local = existsSync('config.local.json')
  ? JSON.parse(readFileSync('config.local.json', 'utf8'))
  : {}
// Workers Builds recibe los identificadores como secretos de compilación, nunca en el cliente.
const { BRECHAS_DB_ID, BRECHAS_KV_ID, BRECHAS_ZONE_ID, BRECHAS_ACCOUNT_ID } = process.env
const remoto = process.env.WORKERS_CI === '1' || !!BRECHAS_DB_ID
if (remoto && !(BRECHAS_DB_ID && BRECHAS_KV_ID && BRECHAS_ZONE_ID && BRECHAS_ACCOUNT_ID)) {
  throw new Error('Faltan identificadores de producción en Workers Builds')
}
// Identificador de la base de datos local cuando no hay ninguna cuenta de Cloudflare configurada.
const sinCuenta = '00000000-0000-4000-8000-000000000591'

/** @type {{accountId?:string,baseDatos:string,namespace?:string,zona?:string,regla?:string}} */
export const config = remoto
  ? {
      accountId: BRECHAS_ACCOUNT_ID,
      baseDatos: BRECHAS_DB_ID,
      namespace: BRECHAS_KV_ID,
      zona: BRECHAS_ZONE_ID,
    }
  : { baseDatos: sinCuenta, ...local }

/** La configuración identifica una D1 remota de Workers Builds o la de `config.local.json`. */
export const conCuenta = config.baseDatos !== sinCuenta

// La vista previa y la compilación local no necesitan recursos de producción.
if (import.meta.main) {
  if (!(conCuenta && config.accountId && config.namespace && config.zona))
    throw Error('Antes de desplegar configura la cuenta, la zona, D1 y KV de Brechas Bolivia.')
  if (process.argv.includes('--prebuilt')) {
    const archivo = '.cloudflare/output/v1/workers/default/worker.config.json'
    const worker = JSON.parse(readFileSync(archivo, 'utf8'))
    if (
      worker.name !== 'brechas-bolivia' ||
      worker.env.DB.id !== config.baseDatos ||
      worker.env.AVISOS.id !== config.namespace ||
      !worker.domains.includes('brechasbo.com')
    )
      throw Error('Vuelve a compilar con la configuración de producción de Brechas Bolivia.')
  }
}
