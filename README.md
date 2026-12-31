# Brechas Bolivia 🇧🇴

Brechas Bolivia es un **fork independiente de [midudev/brechas.es](https://github.com/midudev/brechas.es)**, el registro ciudadano creado por [Miguel Ángel Durán (midudev)](https://github.com/midudev). Su objetivo es documentar incidentes de seguridad y posibles exposiciones de datos personales en Bolivia para que las personas afectadas puedan consultar las fuentes y saber cómo actuar.

El diseño, la huella y la arquitectura con Astro y Cloudflare Workers proceden de [brechas.es](https://brechas.es/). Las decisiones editoriales, los datos y los canales de contacto de la edición boliviana son responsabilidad de este fork.

## Qué cambia para Bolivia

- Las fichas citan fuentes públicas y distinguen los hechos confirmados de las investigaciones en curso. Si falta evidencia para evaluar el riesgo, la ficha indica «Sin determinar».
- Las guías usan términos locales, como cédula de identidad y cuenta bancaria, y remiten a recursos de Bolivia.
- Las estadísticas y las descargas CSV y JSON describen las fichas del registro. Su cobertura es parcial y no permite estimar el total nacional de incidentes.
- La huella conserva el dibujo original con los colores de la bandera boliviana. La interfaz y el canal RSS están en castellano.

## Cómo colaborar

Para corregir una ficha o proponer un caso ya público, incluye la fuente, la fecha y el dato que permite verificar. Para cambios de código, explica cómo probarlos. Dirige las propuestas sobre Bolivia a [este fork](https://github.com/ozzyoss77/brechas-bolivia).

Todo lo que publiques en GitHub será visible. Evita compartir datos personales, archivos filtrados o mensajes confidenciales. Consulta la [política de seguridad](.github/SECURITY.md).

## Estado de la edición

La edición está publicada en [brechasbo.com](https://brechasbo.com/) con Cloudflare Workers. El [canal RSS](https://brechasbo.com/rss.xml) incluye hasta las 50 altas más recientes. Para proponer una corrección o comunicar un incidente, usa el [formulario de avisos cifrados](https://brechasbo.com/avisar/). La edición boliviana aún no ofrece contacto por correo ni canal de Telegram.

## Revisión local

Usa Node 24.20.0 y Bun 1.5.0. Desde la raíz del proyecto, ejecuta estos comandos sin credenciales.

```sh
bun install --frozen-lockfile
npm run datos
npm run build:ci
npm test
npm run preview
```

Abre [la portada local](http://127.0.0.1:8788/). Para detener la vista previa ejecuta `./node_modules/.bin/astro preview stop`. Para editar con recarga en vivo usa `npm run dev` tras preparar la D1 local.

## Qué revisar

- [Registro](http://127.0.0.1:8788/brechas/) con búsqueda, filtros, orden, empresas, instituciones, fichas, historial, cronología y fuentes.
- [Mis empresas](http://127.0.0.1:8788/mis-empresas/), [guías](http://127.0.0.1:8788/guias/) y modelos de solicitud. La selección se conserva en el navegador.
- [Estadísticas](http://127.0.0.1:8788/estadisticas/), [informe de 2026](http://127.0.0.1:8788/2026/), plazos, sanciones, proveedores y [CVE globales](http://127.0.0.1:8788/cve/). Las cifras bolivianas cuentan avisos documentados. Los apartados sin fuentes suficientes lo indican.
- [Buzón cifrado](http://127.0.0.1:8788/avisar/), [RSS](http://127.0.0.1:8788/rss.xml), instalación como app, modo oscuro y [MCP](http://127.0.0.1:8788/conectar/). El endpoint local para clientes MCP es `http://127.0.0.1:8788/mcp`. Los enlaces canónicos y las instrucciones públicas apuntan a `brechasbo.com`.

## Datos y publicación

Las [migraciones públicas](bolivia/migraciones/) alimentan tanto la compilación como D1. Las tres fichas con alcance pendiente se clasifican inicialmente como «Sin determinar». La ficha de la AGETIC distingue documentos de trabajo de datos personales. Las iniciales de las entidades son ilustrativas.

Consulta [desarrollo y configuración de Cloudflare](DEVELOPMENT.md). La revisión local no requiere conectar una cuenta ni ejecutar comandos de despliegue.

## Créditos y licencia

Gracias a midudev y a quienes contribuyen a [brechas.es](https://github.com/midudev/brechas.es). Esta adaptación parte de la [revisión `979c7c6`](https://github.com/midudev/brechas.es/tree/979c7c6914567f70b3fbb3fd6d0194fa8453d5f3) y conserva la [licencia MIT y el aviso de autoría originales](LICENSE).

Inter y Source Serif 4 se distribuyen bajo la [licencia OFL](src/fonts/OFL.txt). Los nombres y logotipos corresponden a sus titulares. Consulta las [atribuciones de los iconos](public/logos/LICENSE.md).
