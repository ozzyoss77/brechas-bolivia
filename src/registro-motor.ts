import type { RegistroCliente } from 'virtual:registro-estatico'
import {
  clave,
  claveSector,
  contar,
  esInstitucion,
  esVista,
  leer,
  resumirLista,
  ruta,
  textosListado,
  type Filtros,
  type Vista,
} from './data/filtros'
import { columnasBrechas, columnasEntidades, ordenar, type Orden } from './data/columnas'
import { riesgos, type Distintivos, type Riesgo, type Empresa } from './data/registro'
import { contiene, palabras } from './data/busqueda'
import { cabecera, expandir, type IndiceBusqueda } from './data/indice-busqueda'
import { filasBrechas, filasEmpresas, gruposExplorar, pestanas } from './data/filas'
import { categoriaPorClave, expone } from './data/categorias'
import { sinIdioma, idioma } from './data/idioma'
import { sinResultados } from './data/sin-resultados'
import { conMarca } from './data/textos'

const { ca, enlace } = idioma(location)
const inicio = enlace('/')
const buscador = document.querySelector<HTMLFormElement>('#buscador')!
const campo = <T extends HTMLElement>(id: string) => buscador.querySelector<T>('#' + id)!
const buscar = campo<HTMLInputElement>('buscar')
const filtrar = campo('filtrar')
const panel = campo('filtros')
const filtrosSelect = [...panel.querySelectorAll<HTMLSelectElement>('select')]
const year = campo<HTMLSelectElement>('year')
const risk = campo<HTMLSelectElement>('risk')
const sector = campo<HTMLSelectElement>('sector')
const dato = campo<HTMLSelectElement>('dato')
const reiteradas = campo<HTMLInputElement>('repite')

interface BrechaLocal extends Distintivos {
  empresa: string
  nombre: string
  fecha: string
  riesgo: Riesgo
  /** Clave del sector, como en la URL. */
  sector: string
  /** Letras de los datos expuestos, como «dneo». */
  letras: string
  resumen: string
  revisar: boolean
  investigacion: boolean
  /** Vacío hasta la primera búsqueda. Ver prepararTextos. */
  texto: string
}

interface DatosLocales {
  version: string
  brechas: BrechaLocal[]
  /** Según su último aviso, primero el más reciente. */
  empresasOrdenadas: Empresa[]
  repetidas: Set<string>
  sectores: string[]
}

let promesaDatos: Promise<DatosLocales | null>
let pedirIndice: () => Promise<IndiceBusqueda | null>
let textosListos: Promise<boolean> | undefined

/** Completa los textos de búsqueda. Falla si el índice no llega o es de otro despliegue. */
const prepararTextos = ({ version, brechas }: DatosLocales) =>
  (textosListos ??= pedirIndice().then((indice) => {
    if (indice?.v !== version) return false
    const textos = expandir(indice, brechas.length)
    brechas.forEach((b, i) => (b.texto = cabecera(b.nombre, b.empresa, b.resumen) + textos[i]))
    return true
  }))

export function iniciar(
  registro: Promise<RegistroCliente | null>,
  busqueda: () => Promise<IndiceBusqueda | null>,
) {
  pedirIndice = busqueda
  promesaDatos = registro
    .then((raw) => {
      if (!raw) return null
      const conteo = new Int32Array(raw.e.length)
      // Las brechas vienen de la más reciente a la más antigua: la primera de cada entidad es la última.
      const ultimas = new Map<number, string>()
      const clavesSector = raw.e.map((e) => claveSector(e[4]))
      const brechas: BrechaLocal[] = new Array(raw.b.length)
      for (let i = 0; i < raw.b.length; i++) {
        const [ei, fechaIso, riesgoIdx, resumen, revisar, letras, investigacion] = raw.b[i]
        const [id, nombre, publica, participacion_publica] = raw.e[ei]
        conteo[ei]++
        if (!ultimas.has(ei)) ultimas.set(ei, fechaIso)
        brechas[i] = {
          empresa: id,
          nombre,
          publica,
          participacion_publica,
          fecha: fechaIso,
          riesgo: riesgos[riesgoIdx],
          sector: clavesSector[ei],
          letras,
          resumen,
          revisar: !!revisar,
          investigacion: !!investigacion,
          texto: '',
        }
      }
      const repetidas = new Set<string>()
      const empresasOrdenadas: Empresa[] = []
      for (const [i, ultima] of ultimas) {
        const [id, nombre, publica, participacion_publica] = raw.e[i]
        if (conteo[i] > 1) repetidas.add(id)
        empresasOrdenadas.push({
          id,
          nombre,
          publica,
          participacion_publica,
          brechas: conteo[i],
          ultima,
        })
      }
      const sectores = [...new Set(raw.e.map((e) => e[4]))]
      return { version: raw.v, brechas, empresasOrdenadas, repetidas, sectores }
    })
    .catch(() => null)
}

const vistaActual = (): Vista =>
  (sinIdioma(new URL(buscador.action).pathname).split('/')[1] as Vista) || 'brechas'

function fijarOrden(orden?: Orden) {
  let hidden = buscador.querySelector<HTMLInputElement>('input[name="orden"]')
  if (orden) {
    if (!hidden) {
      hidden = document.createElement('input')
      hidden.type = 'hidden'
      hidden.name = 'orden'
      buscador.prepend(hidden)
    }
    hidden.value = orden
  } else hidden?.remove()
}

function filtrosFormulario(): Filtros {
  const campos = new FormData(buscador) as unknown as Record<string, string>
  return leer('', new URLSearchParams(campos), vistaActual())!
}

function filtrarLocal(datos: DatosLocales, filtros: Filtros) {
  const encaja = contiene(palabras(filtros.q))
  const categoria = categoriaPorClave(filtros.dato)
  const filtradas: BrechaLocal[] = []
  for (const b of datos.brechas) {
    if (filtros.anio && !b.fecha.startsWith(filtros.anio)) continue
    if (filtros.riesgo && b.riesgo !== filtros.riesgo) continue
    if (filtros.sector && b.sector !== filtros.sector) continue
    if (categoria && !expone(b.letras, categoria)) continue
    if (filtros.reiteradas && !datos.repetidas.has(b.empresa)) continue
    if (!encaja(b.texto)) continue
    filtradas.push(b)
  }
  return filtradas
}

function renderLocal(datos: DatosLocales, vista: Vista, filtros: Filtros) {
  const porEmpresa = vista !== 'brechas'
  const filtradas = filtrarLocal(datos, filtros)
  const recuento = contar(filtradas)
  const { titulo, pagina, total, descripcion } = textosListado(
    vista,
    filtros,
    datos.sectores,
    recuento,
    ca,
  )
  const resumen = resumirLista(vista, filtradas, ca)
  const noindex = !!filtros.q || !recuento[vista]
  const url = ruta(vista, filtros, ca)
  const path = url.split('?')[0]
  const canonical = location.origin + path

  let resultadosHtml: string
  if (!recuento[vista]) {
    const sinFiltros =
      filtros.q &&
      (filtros.anio || filtros.riesgo || filtros.sector || filtros.dato || filtros.reiteradas)
        ? filtrarLocal(datos, { q: filtros.q }).length
        : filtradas.length
    resultadosHtml = sinResultados(vista, filtros, datos.empresasOrdenadas, sinFiltros, recuento, ca)
  } else if (porEmpresa) {
    const ids = new Set(filtradas.map((b) => b.empresa))
    const empresas = datos.empresasOrdenadas.filter(
      (e) => ids.has(e.id) && esInstitucion(e) === (vista === 'instituciones'),
    )
    resultadosHtml = filasEmpresas(
      ordenar(columnasEntidades, empresas, filtros.orden, ca),
      vista,
      filtros,
      ca,
    )
  } else {
    resultadosHtml = filasBrechas(ordenar(columnasBrechas, filtradas, filtros.orden, ca), filtros, 6, ca)
  }

  const vistasHtml = pestanas(vista, filtros, recuento, ca)

  return { titulo, pagina, total, descripcion, resumen, noindex, canonical, resultadosHtml, vistasHtml }
}

function aplicarSeo(descripcion: string, noindex: boolean, canonical: string) {
  const seo = 'meta[name="description"],meta[name="robots"],link[rel="canonical"],link[hreflang]'
  document.head.querySelectorAll(seo).forEach((el) => el.remove())
  const frag = document.createDocumentFragment()
  const desc = document.createElement('meta')
  desc.name = 'description'
  desc.content = descripcion
  frag.append(desc)
  if (noindex) {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    frag.append(robots)
  } else {
    const link = document.createElement('link')
    link.rel = 'canonical'
    link.href = canonical
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'max-image-preview:large'
    frag.append(link, robots)
  }
  document.head.append(frag)
}

let peticionId = 0
let actual = location.pathname + location.search

// En la portada, la búsqueda sustituye las últimas brechas. Se guardan para reponerlas al borrarla.
const guardarPortada = () => {
  const guardados = ['vistas', 'resultados'].map((id) => {
    const el = document.getElementById(id)!
    return [el, [...el.childNodes]] as const
  })
  const titulo = document.title
  const descripcion = document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href
  const url = actual
  return {
    url,
    reponer() {
      for (const [el, nodos] of guardados) el.replaceChildren(...nodos)
      document.getElementById('total')!.textContent = ''
      document.title = titulo
      buscador.action = ruta('brechas', {}, ca)
      fijarOrden()
      aplicarSeo(descripcion, false, canonical)
      document.querySelector<HTMLElement>('.todas')!.hidden = false
      actual = url
    },
  }
}
const portada = location.pathname === inicio ? guardarPortada() : undefined

export async function actualizar(
  escribiendo = false,
  historial = false,
  objetivo?: { vista: Vista; filtros: Filtros },
) {
  const vista = objetivo?.vista ?? vistaActual()
  const filtros = objetivo?.filtros ?? filtrosFormulario()
  let url = historial ? location.pathname + location.search : ruta(vista, filtros, ca)
  if (portada && url === ruta('brechas', {}, ca)) url = portada.url
  const turno = ++peticionId
  if (!historial && url === actual) return
  if (url === portada?.url) {
    portada.reponer()
    marcarMenu()
    history.replaceState(null, '', url)
    return
  }

  const datos = await promesaDatos
  const completos = !!datos && (!filtros.q || (await prepararTextos(datos)))
  if (turno !== peticionId) return
  if (!completos) {
    location.assign(url)
    return
  }

  const vistaFinal = historial ? (sinIdioma(location.pathname).split('/')[1] as Vista) || vista : vista
  const filtrosFinal = historial
    ? (leer(
        sinIdioma(location.pathname).split('/').filter(Boolean).slice(1).join('/'),
        new URLSearchParams(location.search),
        vistaFinal,
      ) ?? filtros)
    : filtros
  const lista = renderLocal(datos, vistaFinal, filtrosFinal)
  const { titulo, pagina, total, descripcion, resumen, noindex, canonical } = lista
  const { resultadosHtml, vistasHtml } = lista
  const cambiar = () => {
    if (turno !== peticionId) return
    const h1 = document.getElementById('titulo')
    if (h1) h1.textContent = titulo
    document.getElementById('vistas')!.innerHTML = vistasHtml
    document.getElementById('resultados')!.innerHTML = resultadosHtml
    if (!escribiendo)
      document.getElementById('facetas')!.innerHTML = gruposExplorar(
        vistaFinal,
        datos.sectores,
        (f) => filtrarLocal(datos, f),
        ca,
      )
    // La portada no lo tiene.
    const parrafo = document.getElementById('resumen-lista')
    if (parrafo) parrafo.textContent = resumen
  }
  // Con el cajón de filtros abierto no hay fundido: la cabecera, con nombre propio en la transición,
  // se pintaría un instante por encima del cajón.
  const fundido =
    !escribiendo &&
    !panel.classList.contains('abierto') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (fundido && document.startViewTransition)
    await document.startViewTransition(cambiar).updateCallbackDone
  else cambiar()
  if (turno !== peticionId) return
  if (portada) {
    document.querySelector<HTMLElement>('.todas')!.hidden = true
    // La lista cambia de alto y debajo hay más secciones: si ya se había bajado, vuelve a su principio.
    const registro = document.getElementById('registro')!
    if (registro.getBoundingClientRect().top < 0) registro.scrollIntoView()
  }
  document.getElementById('total')!.textContent = total
  document.title = conMarca(pagina)
  aplicarSeo(descripcion, noindex, canonical)
  buscador.action = ruta(vistaFinal, {}, ca)
  marcarMenu(vistaFinal)
  fijarOrden(filtrosFinal.orden)
  filtrar.classList.toggle('active', filtrosSelect.some((f) => f.value) || reiteradas.checked)
  if (actual !== url) {
    actual = url
    // La primera búsqueda desde la portada deja una entrada para poder volver a ella.
    const sustituir = escribiendo && location.pathname !== inicio
    if (!historial) history[sustituir ? 'replaceState' : 'pushState'](null, '', actual)
  }
}

// El menú lateral marca la sección. Al filtrar se cambia de listado sin recargar la página.
function marcarMenu(vista?: Vista) {
  for (const enlace of document.querySelectorAll('#menu nav a')) {
    if (vista && enlace.getAttribute('href') === ruta(vista, {}, ca))
      enlace.setAttribute('aria-current', 'true')
    else enlace.removeAttribute('aria-current')
  }
}

export function navegarEnlace(href: string) {
  const destino = new URL(href)
  const partes = sinIdioma(destino.pathname).split('/').filter(Boolean)
  const [vista] = partes
  if (!esVista(vista)) return location.assign(href)
  const estado = leer(partes.slice(1).join('/'), destino.searchParams, vista)
  if (!estado) return location.assign(href)
  return actualizar(false, false, { vista, filtros: estado })
}

export function alVolver() {
  if (actual === location.pathname + location.search) return
  if (portada && location.pathname === inicio) {
    peticionId++
    buscar.value = ''
    portada.reponer()
    marcarMenu()
    return
  }
  const partes = sinIdioma(location.pathname).split('/').filter(Boolean)
  const [vista] = partes
  const estado =
    esVista(vista) && leer(partes.slice(1).join('/'), new URLSearchParams(location.search), vista)
  if (!estado) return location.reload()
  buscador.action = ruta(vista, {}, ca)
  buscar.value = estado.q ?? ''
  year.value = estado.anio ?? ''
  risk.value = estado.riesgo ? clave(estado.riesgo) : ''
  sector.value = estado.sector ?? ''
  dato.value = estado.dato ?? ''
  reiteradas.checked = !!estado.reiteradas
  fijarOrden(estado.orden)
  void actualizar(false, true, { vista, filtros: estado })
}
