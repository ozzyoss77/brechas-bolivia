# Desarrollo de Brechas Bolivia

La edición boliviana parte de [midudev/brechas.es](https://github.com/midudev/brechas.es/tree/979c7c6914567f70b3fbb3fd6d0194fa8453d5f3). Usa el Worker original en `src/worker.ts`, el adaptador Astro para Cloudflare y la configuración de `cloudflare.config.ts`. La única aplicación se construye desde la raíz.

## Puesta en marcha

Sigue el [README](README.md). `npm run datos` aplica las migraciones públicas en D1 simulada bajo `.cloudflare/state`. Todas las compilaciones leen los mismos SQL en memoria con Node. Evita depender de una cuenta remota o de la muestra española durante el desarrollo.

- `npm run build:ci` valida el registro, ejecuta Astro Check y construye el Worker con `cf build` en `.cloudflare/output/v1/workers/default`. No requiere ejecutar migraciones remotas.
- `npm test` necesita la compilación y D1 local. Abre su propio Worker, comprueba el sitemap completo, las fuentes, las tarjetas, las API y los encabezados y ejecuta los archivos compatibles indicados en `e2e/previa.ts`. Se conservan aparte las pruebas heredadas con ejemplos españoles y rutas catalanas. Para probar un archivo usa `bun e2e/previa.ts e2e/registro.test.ts`.
- `npm run verificar -- http://127.0.0.1:8788` contrasta los datos de la vista previa con las migraciones. `npm run respaldo:local` guarda solo la exportación de fichas públicas y verifica byte por byte la copia en R2 simulado.
- El flujo de GitHub Actions ejecuta comprobaciones sin publicar. `./node_modules/.bin/cf deploy --prebuilt --dry-run` valida el paquete compilado sin subirlo.

## Preparación para Cloudflare Workers

La edición de [brechasbo.com](https://brechasbo.com/) se publica desde una revisión comprobada de este fork. La primera publicación se hizo con la CLI de Cloudflare. El flujo de GitHub Actions solo ejecuta pruebas. Los pasos de Workers Builds describen cómo configurar el despliegue automático si se habilita.

1. Usar una base D1 y un espacio KV exclusivos de esta edición. Configurar los identificadores `BRECHAS_ACCOUNT_ID`, `BRECHAS_DB_ID`, `BRECHAS_KV_ID` y `BRECHAS_ZONE_ID` como variables de compilación. Si se habilita Workers Builds, enlazar el repositorio de Bolivia con la raíz como directorio del proyecto. El dominio `brechasbo.com` debe estar activo en la cuenta. El Worker `brechas-bolivia` declara `ASSETS`, `DB`, `AVISOS`, `BUSQUEDAS`, `TURNSTILE` y el Durable Object `Limite`. Las URL de vista previa y workers.dev quedan desactivadas.
2. Configurar en compilación `PUBLIC_TURNSTILE_SITE_KEY` con la clave pública del widget de este dominio y en el Worker el secreto `TURNSTILE`. Nunca incluir el secreto en variables públicas. Preservar una copia segura de la clave privada del buzón y comprobar que corresponde a `src/clave.json`. Revisar la identificación del responsable editorial, las condiciones y el contacto antes de abrir al público.
3. Desde un equipo autorizado, usar las mismas variables o un `config.local.json` excluido de Git con `accountId`, `baseDatos`, `namespace` y `zona`. Para publicar **datos**, `npm run datos -- --remoto` aplica las migraciones a D1 y escribe el índice y detalle en KV. Solo usarlo con la revisión de código aprobada, antes de que el Worker atienda tráfico. Es un paso separado del despliegue y debe repetirse con cada migración.
4. Compilar con `npm run build:ci` y publicar con `npm run deploy:ci`. Se pueden usar los mismos comandos en Workers Builds. La primera publicación por CLI admite `npm run deploy:ci -- --secrets-file /ruta/privada/secretos.json` con un JSON de acceso restringido fuera del clon que contenga los secretos del Worker, `TURNSTILE` y `ALERTA_BUZON`. El despliegue exige que el paquete corresponda al dominio y recursos configurados. Las páginas estáticas, imágenes e índices deben proceder de la misma revisión que D1. Verificar el sitio con `npm run verificar -- https://brechasbo.com --todo`. Ante una incidencia volver a la versión previa del Worker y corregir los datos mediante otra migración compatible.
5. Para el respaldo opcional, crear un bucket privado `brechas-bolivia-respaldos` y ejecutar `npm run respaldo:r2` solo desde una cuenta autorizada. El objeto `registro/<sha256>.json` se lee de vuelta para comprobarlo. La copia no incluye KV, avisos, secretos ni la base completa. Las migraciones versionadas reconstruyen los datos públicos.

## Avisos y canales

Tras guardar un aviso nuevo en KV, el Worker programa una alarma independiente de la petición original. El secreto `ALERTA_BUZON` contiene una cadena JSON con `url` y `token` del receptor HTTPS. La alarma envía un POST sin cuerpo con autorización Bearer y espera un 204. El receptor entrega al chat privado un texto fijo. El token del bot y la clave privada del buzón permanecen fuera del Worker. Las alarmas pueden reintentarse si falta la confirmación. Un fallo de notificación no elimina el aviso. Las pruebas locales no activan esta integración.

En localhost y 127.0.0.1 el formulario usa las [claves de prueba de Turnstile](https://developers.cloudflare.com/turnstile/troubleshooting/testing/). La verificación requiere conexión con Cloudflare. El mensaje se cifra en el navegador con AES-GCM y RSA-OAEP. KV lo conserva hasta 30 días. No uses información sensible en las pruebas.

La única clave del repositorio es la pública. La clave privada del buzón se lee de `~/.config/brechas-bolivia/avisos.pem` con permisos 0600. Para leer un aviso de prueba propio en un terminal privado usa `npm run avisos -- --local --aviso <id>`. Las pruebas de límites escriben cargas ficticias que no son mensajes descifrables. Sin `--local` el lector usa el espacio KV configurado.

Si existe un canal propio, `PUBLIC_TELEGRAM` admite su nombre sin arroba y añade el enlace al menú. Para mostrar correo, configurar `PUBLIC_CORREO_AVISOS` con la dirección del proyecto. La dirección permanece oculta hasta verificar el enrutamiento y activar `correo-activo` en KV. El comando `npm run correo` gestiona la regla de `aviso@brechasbo.com` y requiere también `regla` en la configuración privada. El canal y la automatización de correo de la edición española pertenecen a su equipo.

## Contenido y diseño

El sitio se sirve en castellano para Bolivia. Se mantienen los identificadores internos y la posibilidad de traducir las plantillas originales. El registro, sus guías, el dominio, las tarjetas y los canales se adaptan a Bolivia. El manifiesto instalable, el favicon y la huella conservan la forma de Midu y las tres franjas bolivianas.

Las menciones de prensa en `src/data/medios.ts` y los logotipos en `public/medios/` deben corresponder a esta edición. La sección aparece al cargar la primera mención. `src/data/guias-textos.ts` contiene las seis guías con enlaces a sus fuentes.

La portada y `/estadisticas/` usan los avisos del registro. Las descargas públicas son `/datos/brechas.csv` y `/datos/brechas.json`. El índice compacto del buscador sigue en `/datos/registro.json`. No se publican series, mapas ni resoluciones de la AEPD española. Los plazos, proveedores y sanciones requieren fuentes específicas.

## Informe anual de 2026

La página `/2026/` se genera con los avisos del año, sus ocho capítulos y la lámina descargable. Cada trazo representa un aviso. Si las fuentes identifican un proveedor común, el informe relaciona las entidades. En los demás casos la gráfica muestra las entidades del año.

## Rendimiento e indexación

La portada, las listas, el formulario y los errores 404 se generan en el Worker. El resto de páginas, como las fichas, el RSS y el sitemap, son estáticas y solo cambian al desplegar. El CSS se carga desde el propio sitio. La compilación calcula los hashes de los scripts de tema y transiciones. Las páginas estáticas solo autorizan el tema en `_headers`. El Worker autoriza además las transiciones en la portada y los listados. Los fragmentos de `X-Parcial` bloquean todos los scripts.

La compilación fija el nombre de la última migración en el Worker. La versión anterior puede seguir sirviendo su índice y detalle de KV mientras se prepara la siguiente. `scripts/datos.mjs` comprueba el nombre en D1 y guarda ambas copias en `datos-i6:<migración>` y `datos-d:<migración>`. En producción, si faltan la caché de borde y KV, `src/data/almacen.ts` solo admite D1 si coincide con esa compilación. Las copias de KV se conservan para poder volver al Worker anterior. No reutilices nombres de migración ni purgues esas claves durante un despliegue. Si cambia el formato del índice, incrementa la versión en ambos archivos.

Entre peticiones del Worker solo se comparten datos ya resueltos. Una promesa de lectura puede quedar pendiente para siempre si termina la petición que la creó. La portada y cada listado leen el índice una vez y pasan esa misma copia a los componentes. Las pruebas de `e2e/aislamiento.test.ts` dejan una lectura pendiente y comprueban que la siguiente visita pueda terminar.

El HTML se guarda por versión de los datos y por despliegue: la portada, un día, y el resto, una semana.

Al usar los filtros, el orden o las pestañas se descargan en paralelo el motor y `/datos/registro.json`, con lo que se ve en las listas. El buscador pide además `/datos/busqueda.json`, un índice con cada palabra de los datos expuestos y los titulares y las fichas donde aparece (`src/data/indice-busqueda.ts`). «Mis empresas» solo usa el primero. Los dos llevan la misma firma, porque el índice cita las fichas por su posición: si un despliegue los cambia entre una descarga y la otra, la búsqueda va al servidor. Si añades expresiones de varias palabras a `equivalentes` (`src/data/busqueda.ts`), el índice las recoge al compilar. El filtrado se hace en el navegador. Si faltan los archivos o se abre directamente una URL de búsqueda, responde el Worker. El navegador, `Listado.astro` y las respuestas con `X-Parcial` comparten las filas de `src/data/filas.ts`. Se reutilizan por objeto del registro hasta que cambia el índice. Los textos y atributos variables deben pasar por `esc` antes de incluirlos en el HTML. Las búsquedas sin resultados usan `src/data/sin-resultados.ts`.

La compilación usa una única lectura del registro para las páginas, el índice, las tarjetas y el mosaico de logos. Si cambias el tamaño o la codificación del mosaico, actualiza su firma en `scripts/tarjetas.mjs`. Las tarjetas, los logos y el mosaico se guardan en `node_modules/.astro/tarjetas` y solo se redibuja lo que cambia. No muevas esa carpeta: es la única que Workers Builds conserva entre despliegues, durante siete días desde el último uso.

El canal `/rss.xml` incluye las últimas 50 fichas añadidas, de la más nueva a la más antigua (`src/data/altas.ts`). Revisar una ficha no la cambia de sitio ni de día. Como es estático, una brecha nueva llega a los lectores cuando se despliega.

Las brechas añadidas desde la última visita llevan la etiqueta «Nueva» en la portada y en las listas. El navegador guarda la hora de las dos últimas visitas a la portada (`src/data/novedades.ts`) y la compara con la columna `anadida` de cada ficha, que D1 rellena sola al publicarla. Volver antes de una hora cuenta como la misma visita. Si no hay ninguna nueva, no descarga nada más. Si las hay, `src/novedades.ts` pide `/datos/novedades.json`, que lleva las mismas 50 fichas que el RSS con su fila ya pintada, y añade al final de la portada las que no salen en ella porque su aviso es anterior, hasta diez.

Si el RSS o el sitemap no han cambiado, Cloudflare responde 304. Las páginas no lo aprovechan en producción, porque Bot Fight Mode modifica su HTML y Cloudflare les quita la cabecera `ETag`. El Worker distingue ruta, filtros y orden al revalidar cada listado. Las búsquedas y el formulario llevan `private, no-store`. El texto buscado puede seguir en la URL y el historial del navegador.

En Chrome de escritorio, `public/precarga.json` prepara la página siguiente al pulsar un enlace. Excluye las búsquedas, los cambios de vista y orden, los datos, el formulario y «Mis empresas». Estas dos últimas páginas usan `Cross-Origin-Opener-Policy: same-origin` para aislar el borrador y la lista personal de otras webs. En el móvil se omite la precarga porque cada toque para desplazarse pediría una ficha. Speed Brain está desactivado en Cloudflare porque responde 503 a todas las precargas de las páginas de un Worker.

Cada combinación de filtros tiene su propia URL, como `/brechas/2026/riesgo-sin-determinar/` o `/empresas/2026/?q=viva`. `src/data/filtros.ts` las genera y las interpreta. El orden va aparte, en `?orden=`, y no cambia la URL canónica. Sin él, todas las listas empiezan por el aviso más reciente. Los demás salen de `src/data/columnas.ts`, que declara las columnas de cada lista: para que una se pueda ordenar, dale `orden` con la forma de comparar dos filas, el sentido de la primera pulsación y el valor de cada sentido en la URL, que no puede repetirse en la misma lista. La cabecera, los enlaces y la caché lo leen de ahí. Un orden que no es de esa lista se ignora. Las búsquedas y las listas vacías no se indexan.

Para verificar de nuevo todas las páginas, ejecuta el verificador con la URL de la vista previa local. En producción el verificador selecciona las páginas únicas, una lista por filtro y las últimas fichas. Con `--todo` comprueba el registro completo.

Los filtros son un formulario y los buscadores no lo envían. `src/components/Explorar.astro` enlaza desde la portada y las listas las de cada año, riesgo, sector y tipo de dato expuesto, y resume la lista con `resumirLista` (`src/data/filtros.ts`), que también usa el buscador del navegador. Las fichas enlazan las brechas de su sector más cercanas en el tiempo.

Los títulos y las descripciones de las fichas se generan en `src/data/textos.ts`. Se elige la versión más completa que no pasa de 60 y 155 caracteres (`limites`). Si una entidad nueva lleva artículo en una frase («del Ayuntamiento de…»), comprueba que `de()` reconoce la primera palabra de su nombre. `bun run verificar` falla si alguno se pasa o se repite.

Las fuentes WOFF2 de `src/fonts` son subconjuntos de Inter y Source Serif 4 con [licencia OFL](src/fonts/OFL.txt). Están en el repositorio e incluyen los caracteres del castellano y el catalán, como la ç y el punto medio de «l·l», y otras letras de Europa occidental, como la ô o la ß. `bun run verificar` avisa si el registro usa alguno que falte.

Para que pesen menos, solo conservan el eje de peso (400–600 en la serif y 400–700 en la sans) y, en la sans, las cifras tabulares. Si usas otra función tipográfica, como las fracciones, hay que volver a generar el archivo desde la fuente original.

Los colores están en `:root` de `src/styles/global.css`, con `light-dark(claro, oscuro)`. Usa esas variables en lugar de colores sueltos y mira cada cambio en los dos temas. El tema lo elige el script de `src/data/tema.ts`, que va dentro del HTML: su hash se añade a la política de seguridad en la compilación.

La política de seguridad permite cargar Turnstile solo en la página del formulario de avisos.

## Aplicación instalable

El manifiesto `public/site.webmanifest` define el idioma, los iconos y los accesos directos.

`src/pwa.ts` muestra «Instalar la app» en el menú cuando el navegador lo permite. En iOS explica cómo añadirla a la pantalla de inicio, porque allí la web no puede abrir el diálogo.

El service worker (`src/data/sw.ts`) solo guarda `/sin-conexion/`, su CSS y sus fuentes. No guarda fichas: podrían quedar anticuadas y revelar qué se ha visitado. Se registra en la compilación, no con `bun run dev`. Si después de usar `bun run preview` ves esa página en otro proyecto del mismo puerto, bórralo en las herramientas del navegador.

## Servidor MCP

`/mcp` permite consultar el registro desde un asistente con la herramienta `search_breaches`. La ruta `src/pages/mcp.ts` implementa el protocolo sin dependencias ni sesiones y `src/data/mcp.ts` define la herramienta y hace la búsqueda. Para probarlo en local, ejecuta `bun run dev` y conéctate a `http://localhost:4321/mcp`.

Admite todas las versiones del protocolo: la 2026-07-28, en la que cada petición declara su versión, y las anteriores, que empiezan con `initialize`. No admite el antiguo transporte HTTP+SSE, sustituido en 2025. En producción admite orígenes HTTP y HTTPS. En local, el navegador debe usar el mismo origen. Los clientes nativos pueden omitir `Origin`. Las peticiones POST deben enviar `application/json` en UTF-8 y como máximo 65.536 bytes.

`/conectar/` explica cómo añadirlo a cada asistente. Es una página estática, así que visitarla no ejecuta el Worker. Quien abre `/mcp` en el navegador llega a ella. Los nombres de los botones de Claude y ChatGPT cambian a menudo: revísalos con las páginas de ayuda que enlaza.

Sirve para consultar, no para copiar el registro. Las búsquedas amplias devuelven como mucho diez resúmenes con su enlace y el total de resultados, sin pasar página. El texto completo y las fuentes solo salen si `company` encaja con tres entidades o menos, o si es el nombre exacto de una.

## Límites y abusos

`src/limite.ts` es un Durable Object que cuenta de forma exacta las peticiones de cada IP: 5 avisos y 30 consultas a `/api/correo` por minuto, y 100 búsquedas en `/mcp` al día. La cuenta se guarda aparte del aviso y se borra sola cuando pasa ese tiempo sin actividad. Las IPv6 se agrupan por /64 y, para que cambiar de red no dé cuentas nuevas, cada /48 tiene además un tope de 50 avisos por minuto y 1000 búsquedas al día.

Antes de esa cuenta, `/mcp` pasa por el límite aproximado de Cloudflare (`BUSQUEDAS` en `cloudflare.config.ts`), de 120 búsquedas por minuto por IP o por /48 de IPv6. No escribe nada, así que las ráfagas se frenan sin llamar al Durable Object.

El cupo diario no se aplica a los servidores de Claude y ChatGPT, porque mucha gente comparte sus IP. `src/data/asistentes.ts` los reconoce por los rangos que publican Anthropic, que son fijos, y OpenAI, que se descargan cuando hacen falta y se guardan un día. Si falla la renovación, se aplica el límite diario hasta obtener una lista válida y se reintenta al cabo de un minuto.

`src/data/abuso.ts` también reconoce por su `User-Agent` a herramientas como curl. `/api/aviso` les responde 201 al cabo de un minuto y no guarda nada, porque el formulario solo funciona en un navegador. En `/mcp` y `/api/correo` solo se las hace esperar cuando pasan del límite. Quien cambie su `User-Agent` se salta la espera, pero no el límite.

## Añadir un incidente

1. Contrasta el aviso con al menos una publicación pública verificable. Excluye datos de víctimas, fuentes privadas, credenciales y copias de filtraciones.
2. Crea un archivo con el número siguiente, como `bolivia/migraciones/0003_nombre.sql`. Corrige una migración aplicada mediante una nueva.
3. Registra la entidad, su sector y un PNG en `public/logos/<id>.png`. La compilación genera miniaturas AVIF y un mosaico. Usa `publica = 'organismo'` para instituciones. El registro distingue empresas públicas, organismos y entidades con participación pública documentada.
4. Inserta la ficha en `brechas`, las referencias HTTPS en `fuentes` y el día de revisión. Si el alcance aún no está claro, usa `Sin determinar` y programa otra revisión con `revisar`. Indica de forma explícita qué está confirmado.
   Cuando Brechas Bolivia investiga indicios documentados, fija además `investigacion = 1`. Requiere `revisar`. La etiqueta atribuye el seguimiento a la redacción. El estado predeterminado conserva las demás fichas. Al cerrar la investigación, actualiza la ficha mediante otra migración.
5. Usa `expuestos` solo para categorías documentadas. Las claves internas `dni` e `iban` corresponden a cédula o pasaporte y cuenta bancaria. Las otras son `salud`, `tarjeta`, `contrasena` y `contacto`. Si se desconoce qué se expuso, deja el campo vacío.
6. Registra `incidente`, `deteccion`, `aviso`, `origen`, `sanciones`, `certificaciones` y `cronologia` solo con respaldo público. Los importes se expresan en bolivianos. Para una cronología hacen falta al menos dos días distintos y cada hito debe enlazar a una fuente de la ficha.
7. Aplica los datos localmente, vuelve a compilar y ejecuta las pruebas. Verifica la ficha y los enlaces en el navegador.

## Publicación editorial

El publicador privado prepara una migración por versión aceptada en Telegram. Reutiliza la fecha y entidad originales de las actualizaciones y añade las fuentes nuevas. Ejecuta las comprobaciones en una copia limpia antes de avanzar `main`, aplicar los datos remotos, desplegar el paquete y verificar el sitio. GitHub Actions sigue siendo una comprobación independiente. Si cambia la base de código, coordina la actualización del publicador con el despliegue y comprueba que el Worker, D1, KV y Git coincidan antes de reanudar. Las propuestas, las decisiones y las credenciales permanecen fuera del repositorio.

## Fallos de seguridad (CVE)

`/cve/` muestra los fallos publicados cada mes y los de cada tecnología. Los datos están en `src/data/cve.json` y no se actualizan solos: ejecuta `bun run cve` y vuelve a desplegar.

- Los fallos salen de los [archivos anuales del NVD](https://nvd.nist.gov/vuln/data-feeds), unos 260 MB. Se cuentan por fecha de publicación y sin los rechazados. Puedes reutilizar una descarga con `bun run cve <carpeta>`. Antes de guardar cada descarga nueva, el importador comprueba el tamaño y el SHA-256 del JSON con los metadatos del NVD. Al reutilizar archivos locales comprueba su estructura y el total de fichas. Si uno está dañado, retíralo de la carpeta para volver a descargarlo.
- Los explotados salen del [catálogo de CISA](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) y cuentan por el día en que se añadieron, aunque el fallo sea de otro año.
- Las tecnologías se definen en `src/data/cve-tecnologias.ts` y sus logos, en `src/data/iconos-marcas.ts`. Un mismo fallo puede contar en varias.
