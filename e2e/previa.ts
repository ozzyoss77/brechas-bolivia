import { existsSync } from 'node:fs'
import { assets, raiz } from './navegador'

/** Arranca el Worker en un puerto libre y devuelve cómo cerrarlo. */
export async function arrancar() {
  if (!existsSync(assets)) throw new Error('No hay compilación: ejecuta antes bun run build')
  const libre = Bun.serve({ hostname: 'localhost', port: 0, fetch: () => new Response() })
  const puerto = String(libre.port)
  await libre.stop(true)
  const servidor = Bun.spawn(
    ['node', 'node_modules/astro/bin/astro.mjs', 'preview', '--ignore-lock', '--port', puerto],
    { cwd: raiz, stdout: 'ignore', env: { ...process.env, TURNSTILE: 'local' } },
  )
  const parar = async () => {
    if (servidor.exitCode === null) servidor.kill()
    await servidor.exited
  }
  // Bun.fetch no admite el AbortSignal de happy-dom. El plazo cubre todo el arranque.
  const limite = setTimeout(() => servidor.kill(), 20_000)
  try {
    while (servidor.exitCode === null) {
      const res = await Bun.fetch('http://localhost:' + puerto + '/robots.txt', {
        redirect: 'error',
      }).catch(() => null)
      await res?.body?.cancel()
      if (res?.ok) return { puerto, parar }
      await Bun.sleep(25)
    }
    throw new Error('La vista previa no ha arrancado en el puerto ' + puerto)
  } catch (error) {
    await parar()
    throw error
  } finally {
    clearTimeout(limite)
  }
}

if (import.meta.main) {
  const { puerto, parar } = await arrancar()
  try {
    // Las demás pruebas usan fichas de la muestra española o sus rutas en catalán.
    const bolivia = [
      'aislamiento',
      'alerta-buzon',
      'anuario',
      'avisar',
      'cf',
      'columnas',
      'conectar',
      'cronologia',
      'cve',
      'detalle',
      'leer-aviso',
      'limite',
      'limite-red',
      'menu',
      'mis-empresas-sin-registro',
      'parrafos',
      'plazos',
      'pwa',
      'registro',
      'seguridad',
      'tema',
      'textos',
    ].map((nombre) => 'e2e/' + nombre + '.test.ts')
    const seleccion = Bun.argv.slice(2)
    if (!seleccion.length) {
      const revision = Bun.spawn(['node', 'scripts/verificar.mjs', 'http://localhost:' + puerto], {
        cwd: raiz,
        stdio: ['inherit', 'inherit', 'inherit'],
      })
      if (await revision.exited) throw new Error('Falló la comprobación del Worker')
    }
    const archivos = seleccion.length ? seleccion : bolivia
    const pruebas = Bun.spawn([process.execPath, 'test', '--isolate', ...archivos], {
      cwd: raiz,
      stdio: ['inherit', 'inherit', 'inherit'],
      env: { ...process.env, BRECHAS_PUERTO_E2E: puerto },
    })
    process.exitCode = await pruebas.exited
  } finally {
    await parar()
  }
}
