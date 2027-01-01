import { createHash } from 'node:crypto'
import { estilos } from './scripts/estilos.mjs'
import { leerRegistro, ultimaMigracion } from './scripts/registro.mjs'
import { defineConfig, passthroughImageService } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import { codigoTema } from './src/data/tema.ts'
import { codigoTransiciones } from './src/data/transiciones.ts'
import { normalizar } from './src/data/busqueda.ts'
import { detallar } from './src/data/detalle.ts'
import { cabecera, indexar } from './src/data/indice-busqueda.ts'
import { leerDatos } from './src/data/guias.ts'
import { rutaMosaico } from './src/data/mosaico.ts'
import { riesgos } from './src/data/registro.ts'

const hash = (codigo) => 'sha256-' + createHash('sha256').update(codigo).digest('base64')
const versionBuild = Date.now().toString(36)

// Una sola lectura de las migraciones o de D1 para las páginas, el índice, los logos y las tarjetas.
let registro
const registroDelBuild = () => (registro ??= leerRegistro())

// El navegador sabe así si hay fichas nuevas desde la última visita sin descargar nada.
function ultimaAltaPlugin() {
  const id = 'virtual:ultima-alta'
  return {
    name: 'ultima-alta',
    resolveId: (origen) => (origen === id ? '\0' + id : undefined),
    load(origen) {
      if (origen !== '\0' + id) return
      return `export default ${Math.max(...registroDelBuild().brechas.map((b) => Date.parse(b.anadida)))}`
    },
  }
}

// Expone el registro en compilación solo para páginas prerenderizadas (fichas, empresas, sitemap, RSS y
// el índice estático del buscador): 0 bytes añadidos al Worker en runtime.
function registroEstaticoPlugin() {
  const id = 'virtual:registro-estatico'
  const resuelto = '\0' + id
  let cache
  return {
    name: 'registro-estatico',
    resolveId(origen) {
      if (origen === id) return resuelto
    },
    load(origen) {
      if (origen !== resuelto) return
      if (!cache) {
        const preparar = (registro) => {
          const {
            brechas: brechasRaw,
            empresas: empresasRaw,
            fuentes: fuentesRaw,
            origenes,
            sanciones,
            certificaciones,
            cronologia,
          } = registro
          const sancionPorSlug = new Map(sanciones.map((s) => [s.empresa + '-' + s.fecha, s]))
          const certificacionesPorSlug = Map.groupBy(certificaciones, (c) => c.empresa + '-' + c.fecha)
          const medios = new Map(
            fuentesRaw.map((f) => [f.empresa + f.fecha + f.url, f.titulo.split(' · ')[0]]),
          )
          const cronologiaPorSlug = Map.groupBy(cronologia, (h) => h.empresa + '-' + h.fecha)
          const entidades = new Map(empresasRaw.map((e) => [e.id, e]))
          const fuentesPorSlug = new Map()
          for (const f of fuentesRaw) {
            const k = f.empresa + '-' + f.fecha
            let lista = fuentesPorSlug.get(k)
            if (!lista) fuentesPorSlug.set(k, (lista = []))
            lista.push([f.titulo, f.url])
          }
          const brechas = brechasRaw.map((b, i) => {
            const e = entidades.get(b.empresa)
            const s = b.empresa + '-' + b.fecha
            return {
              empresa: b.empresa,
              nombre: e.nombre,
              sector: e.sector,
              publica: e.publica,
              participacion_publica: e.participacion_publica,
              fecha: b.fecha,
              fechaMs: Date.parse(b.fecha),
              alta: b.alta,
              anadidaMs: Date.parse(b.anadida),
              riesgo: b.riesgo,
              resumen: b.resumen,
              titulo: b.titulo,
              hechos: b.hechos,
              datos: b.datos,
              datosOriginales: registroDelBuild().brechas[i].datos,
              respuesta: b.respuesta,
              consejo: b.consejo,
              destacados: b.destacados?.split(' | ') ?? [],
              revision: b.revision,
              revisar: b.revisar,
              investigacion: !!b.investigacion,
              expuestos: leerDatos(b.expuestos),
              incidente: b.incidente,
              deteccion: b.deteccion,
              aviso: b.aviso ?? b.fecha,
              origen: b.origen,
              proveedor_anonimo: b.proveedor_anonimo,
              privacidad: e.privacidad,
              sancion: sancionPorSlug.get(s) ?? null,
              certificaciones: certificacionesPorSlug.get(s) ?? [],
              cronologia: (cronologiaPorSlug.get(s) ?? []).map(({ dia, texto, url }) => ({
                dia,
                texto,
                url,
                medio: medios.get(b.empresa + b.fecha + url),
              })),
              slug: s,
              fuentes: fuentesPorSlug.get(s) ?? [],
            }
          })
          const indiceEmpresa = new Map(empresasRaw.map((e, i) => [e.id, i]))
          const listas = {
            e: empresasRaw.map((e) => [
              e.id,
              e.nombre,
              e.publica,
              e.participacion_publica,
              e.sector,
            ]),
            b: brechas.map((b) => [
              indiceEmpresa.get(b.empresa),
              b.fecha,
              riesgos.indexOf(b.riesgo),
              b.resumen,
              b.revisar ? 1 : 0,
              detallar(b.datosOriginales, b.expuestos),
              b.investigacion,
            ]),
          }
          const v = createHash('sha256').update(JSON.stringify(listas)).digest('base64url').slice(0, 10)
          const palabras = indexar(
            brechas.map((b) => [
              cabecera(b.nombre, b.empresa, b.resumen),
              normalizar(b.datos + ' ' + b.titulo),
            ]),
          )
          return {
            brechas,
            empresas: empresasRaw,
            origenes,
            registroCliente: { v, ...listas },
            busquedaCliente: { v, ...palabras },
          }
        }
        const original = registroDelBuild()
        cache = `const es = ${JSON.stringify(preparar(original))};
          export const { brechas, empresas } = es;
          export const registro = () => es;`
      }
      return cache
    },
  }
}

export default defineConfig({
  site: 'https://brechasbo.com',
  // No usamos astro:assets en runtime: evita empaquetar el endpoint /_image y ~43 KB muertos en el Worker.
  adapter: cloudflare({ imageService: 'custom' }),
  image: {
    service: passthroughImageService(),
    endpoint: { entrypoint: './src/data/sin-imagen.ts' },
  },
  session: false,
  integrations: [
    {
      name: 'estilos',
      hooks: { 'astro:build:done': (salida) => estilos(salida, hash(codigoTema), versionBuild) },
    },
    {
      name: 'imagenes-del-registro',
      hooks: {
        'astro:server:setup': ({ server }) => {
          for (const ca of [false]) {
            const base = ca ? '/ca/2026' : '/2026'
            for (const [ruta, vertical] of [
              [base + '/resumen.png', true],
              ['/og' + base + '.png', false],
            ]) {
              server.middlewares.use(ruta, async (_, res, next) => {
                try {
                  const { laminaAnual } = await import('./scripts/lamina-anual.mjs')
                  const imagen = await laminaAnual(registroDelBuild().brechas, ca, vertical)
                  res.setHeader('Content-Type', 'image/png')
                  res.end(imagen)
                } catch (error) {
                  next(error)
                }
              })
            }
          }
          server.middlewares.use(rutaMosaico, async (_, res, next) => {
            try {
              const { mosaico } = await import('./scripts/mosaico.mjs')
              const imagen = await mosaico()
              res.setHeader('Content-Type', 'image/avif')
              res.end(imagen)
            } catch (error) {
              next(error)
            }
          })
        },
      },
    },
    {
      name: 'tarjetas-sociales',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const { tarjetas } = await import('./scripts/tarjetas.mjs')
          await tarjetas({ dir, registro: registroDelBuild() })
        },
      },
    },
  ],
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [registroEstaticoPlugin(), ultimaAltaPlugin()],
    build: { assetsInlineLimit: 0, modulePreload: { polyfill: false } },
    define: {
      'import.meta.env.BRECHAS_REGISTRO': JSON.stringify(ultimaMigracion()),
      'import.meta.env.BRECHAS_BUILD': JSON.stringify(versionBuild),
      'import.meta.env.BRECHAS_TRANSICIONES_HASH': JSON.stringify(hash(codigoTransiciones)),
      'import.meta.env.BRECHAS_TEMA_HASH': JSON.stringify(hash(codigoTema)),
    },
  },
})
