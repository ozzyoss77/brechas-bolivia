import { afterAll, afterEach, expect, mock, spyOn, test } from 'bun:test'

const destino = 'https://ejemplo.invalid/alerta'
const secreto = JSON.stringify({ url: destino, token: 'prueba' })
const programar = mock(async () => {})
const avisos = new Map<string, string>()
const guardar = mock(async (clave: string, valor: string) => {
  avisos.set(clave, valor)
})
const env = {
  AVISOS: { get: (k: string) => avisos.get(k) ?? null, put: guardar },
  ALERTA_BUZON: secreto,
}
const tareas: Promise<unknown>[] = []
mock.module('cloudflare:workers', () => ({
  env,
  exports: { AlertaBuzon: { getByName: () => ({ programar }) } },
  DurableObject: class {},
  waitUntil: (tarea: Promise<unknown>) => tareas.push(tarea),
}))
const abuso = await import('../src/data/abuso')
spyOn(abuso, 'esGuion').mockReturnValue(false)
spyOn(abuso, 'permitir').mockResolvedValue(true)
spyOn(await import('../src/data/turnstile'), 'esPersona').mockResolvedValue(true)
const { ALL } = await import('../src/pages/api/aviso')
const { AlertaBuzon } = await import('../src/alerta-buzon')

async function enviar(host = 'brechasbo.com') {
  const url = new URL('https://' + host + '/api/aviso')
  const request = {
    method: 'POST',
    headers: new Headers({
      Origin: url.origin,
      'Content-Type': 'application/octet-stream',
      'Content-Length': '500',
      'X-Turnstile': 'prueba',
    }),
    body: new Blob([new Uint8Array(500)]).stream(),
  }
  const res = await ALL({ request, url } as Parameters<typeof ALL>[0])
  await Promise.all(tareas.splice(0))
  return res.status
}

afterEach(() => {
  env.ALERTA_BUZON = secreto
  avisos.clear()
  programar.mockClear()
  guardar.mockClear()
})
afterAll(() => mock.restore())

test('solo un aviso nuevo y guardado en producción programa la alerta', async () => {
  guardar.mockRejectedValueOnce(Error())
  expect(await enviar()).toBe(503)
  expect(programar).not.toHaveBeenCalled()
  expect(await enviar()).toBe(201)
  expect(await enviar()).toBe(409)
  expect(programar.mock.calls).toEqual([[]])
})

test('el desarrollo local y el buzón sin integración no envían alertas', async () => {
  expect(await enviar('localhost')).toBe(201)
  avisos.clear()
  env.ALERTA_BUZON = ''
  expect(await enviar()).toBe(201)
  expect(programar).not.toHaveBeenCalled()
})

test('un fallo al programar no invalida la recepción', async () => {
  const aviso = spyOn(console, 'warn').mockImplementation(() => {})
  try {
    programar.mockRejectedValueOnce(Error('fallo simulado'))
    expect(await enviar()).toBe(201)
    expect(avisos.size).toBe(1)
    expect(aviso).toHaveBeenCalledTimes(1)
  } finally {
    aviso.mockRestore()
  }
})

test('la alarma envía un POST sin cuerpo ni datos del remitente y exige confirmación', async () => {
  const salida = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))
  try {
    const alarma = Object.create(AlertaBuzon.prototype)
    await alarma.alarm()
    const [url, opciones] = salida.mock.calls[0]
    expect(String(url)).toBe(destino)
    expect(opciones?.method).toBe('POST')
    expect(opciones?.body).toBeUndefined()
    expect(opciones?.headers).toEqual({ Authorization: 'Bearer prueba' })
    expect(opciones?.redirect).toBe('error')
    salida.mockResolvedValueOnce(new Response(null, { status: 503 }))
    await expect(alarma.alarm()).rejects.toThrow('No se confirmó la alerta')
  } finally {
    salida.mockRestore()
  }
})
