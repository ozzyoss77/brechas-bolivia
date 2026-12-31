import { expect, test } from 'bun:test'
import { frasePlazo, mediana } from '../src/data/plazos'
import { delServidor } from './navegador'

test('la mediana distingue entre fechas ausentes y avisos del mismo día', () => {
  expect(mediana([])).toBeNull()
  expect(mediana([0])).toBe(0)
  expect(mediana([3, 0])).toBe(1.5)
  expect(mediana([3, 0, 1])).toBe(1)
})

test('cada mediana corresponde al plazo que tiene fechas documentadas', async () => {
  const pagina = await delServidor('/plazos/')
  const valores = [...pagina.querySelectorAll('.claves dd')].map((dd) => dd.textContent)
  const fechas = ['incidente', 'deteccion'].map((id) => !!pagina.getElementById(id))
  if (!fechas.some(Boolean)) {
    expect(valores).toEqual([])
    expect(pagina.querySelector('main')?.textContent).toContain('faltan fechas exactas')
    return
  }
  expect(valores).toHaveLength(3)
  for (const [i, disponibles] of fechas.entries())
    expect(valores[i]).toMatch(disponibles ? /^\d+([.,]\d+)?$/ : /^—$/)
})

test('los metadatos de sanciones describen las resoluciones del registro boliviano', async () => {
  const pagina = await delServidor('/sanciones/')
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]']) {
    const texto = pagina.querySelector(selector)?.getAttribute('content')
    expect(texto).toContain('Bolivia')
    expect(texto).not.toContain('no pagan multa')
  }
})

test('dice que el aviso llegó el mismo día del incidente en lugar de «Pasaron 0 días»', () => {
  const dia = '2026-01-10'
  const frase = 'El aviso llegó el mismo día del incidente.'
  expect(frasePlazo({ incidente: dia, deteccion: null, aviso: dia })).toBe(frase)
  expect(frasePlazo({ incidente: dia, deteccion: dia, aviso: dia })).toBe(frase)
})

test('dice que el aviso llegó el mismo día de la detección en lugar de «0 desde que se detectó»', () => {
  expect(frasePlazo({ incidente: '2026-01-05', deteccion: '2026-01-10', aviso: '2026-01-10' })).toBe(
    'Pasaron 5 días desde el incidente hasta el aviso, que llegó el mismo día en que se detectó.',
  )
})

test('mantiene los días desde el incidente y desde la detección cuando no coinciden con el aviso', () => {
  expect(frasePlazo({ incidente: '2026-01-05', deteccion: '2026-01-18', aviso: '2026-01-20' })).toBe(
    'Pasaron 15 días desde el incidente hasta el aviso y 2 desde que se detectó.',
  )
})
