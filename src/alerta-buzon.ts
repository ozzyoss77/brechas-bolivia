import { DurableObject, env, exports } from 'cloudflare:workers'

/** Una alarma por entrega, sin usar el identificador del aviso ni la petición del remitente. */
export async function programarAlerta() {
  try {
    await exports.AlertaBuzon.getByName(crypto.randomUUID()).programar()
  } catch {
    // El mensaje ya está a salvo en KV. El fallo de la alerta no debe provocar otro envío.
    console.warn('No se pudo programar la alerta del buzón')
  }
}

export class AlertaBuzon extends DurableObject {
  async programar() {
    await this.ctx.storage.setAlarm(Date.now() + 1000)
  }

  override async alarm() {
    if (!env.ALERTA_BUZON) return
    try {
      const { url, token } = JSON.parse(env.ALERTA_BUZON)
      const destino = new URL(url)
      if (destino.protocol !== 'https:' || !token) throw Error()
      const res = await fetch(destino, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      })
      if (res.status === 204) return
    } catch {
      // No registrar la URL privada, las cabeceras ni la respuesta del servicio.
    }
    // Cloudflare reintenta las alarmas que fallan.
    throw Error('No se confirmó la alerta del buzón')
  }
}
