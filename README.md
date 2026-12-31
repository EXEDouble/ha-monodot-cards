# Monodot Cards

**Tarjetas para Home Assistant con el estilo de [Monodot](https://github.com/EXEDouble/ha-monodot-theme). Negro, gris, blanco y un punto rojo.**

![Panel con las tarjetas Monodot](docs/images/panel.png)

<sub>Capturas reales de Home Assistant 2026.12.3 con entidades de demostración y el tema Monodot.</sub>

Monodot Cards es un pack de tarjetas propias. Se instala una vez y cada tarjeta es independiente: pones solo las que quieras, donde quieras y con las opciones que quieras. No depende de otros plugins.

## Índice

1. [Tarjetas](#tarjetas)
2. [Requisitos](#requisitos)
3. [Instalación](#instalación)
4. [Hora y tiempo](#hora-y-tiempo)
5. [Calendario](#calendario)
6. [Cámara](#cámara)
7. [Casa 3D](#casa-3d)
8. [Jellyfin](#jellyfin)
9. [Descargas](#descargas)
10. [Mapa](#mapa)
11. [En el móvil](#en-el-móvil)
12. [Panel de ejemplo](#panel-de-ejemplo)
13. [Problemas frecuentes](#problemas-frecuentes)
14. [Actualizar y desinstalar](#actualizar-y-desinstalar)
15. [Estructura del repositorio](#estructura-del-repositorio)
16. [Licencia](#licencia)

## Tarjetas

| Tarjeta | Tipo | Qué muestra | Necesitas |
| --- | --- | --- | --- |
| [Hora y tiempo](#hora-y-tiempo) | `custom:monodot-weather-card` | Hora, fecha, día o noche, tiempo actual y previsión de 5 días | Una integración del tiempo (Met.no viene con Home Assistant) |
| [Calendario](#calendario) | `custom:monodot-calendar-card` | Mes con los días que tienen eventos, o agenda de los próximos días | Una integración de calendario (Calendario local, Google Calendar, CalDAV…) |
| [Cámara](#cámara) | `custom:monodot-camera-card` | Cámara en directo con privacidad, flechas de movimiento y botones | Cualquier cámara en Home Assistant. Tapo: integración oficial TP-Link Smart Home |
| [Casa 3D](#casa-3d) | `custom:monodot-home-card` | Tu modelo 3D de la casa con los dispositivos encima, listos para tocar | Un modelo `.glb` de tu casa |
| [Jellyfin](#jellyfin) | `custom:monodot-jellyfin-card` | Lo que suena en cada dispositivo, la biblioteca y un mando | Un servidor Jellyfin y la integración oficial Jellyfin |
| [Descargas](#descargas) | `custom:monodot-qbittorrent-card` | Velocidad con su historial, contadores y progreso de cada descarga | qBittorrent y la integración oficial qBittorrent |
| [Mapa](#mapa) | `custom:monodot-map-card` | Tu casa en el mapa y quién está dentro | Una zona con la ubicación de la casa. Para quién está en casa, la app de Home Assistant en el móvil (o Nmap Tracker) |

## Requisitos

- Home Assistant. Está probado en la **2026.12.3**.
- Recomendado: el tema [Monodot](https://github.com/EXEDouble/ha-monodot-theme) con su recurso de fuentes. Las tarjetas cogen los colores del tema que tengas puesto, y la hora y los números van en Doto, que se carga con ese recurso.

## Instalación

**1. Copia las tarjetas** en la carpeta `www` de tu configuración, la que tiene `configuration.yaml`. Home Assistant sirve esa carpeta en la ruta `/local/`.

Con `git`, desde la carpeta de configuración (la que tiene `configuration.yaml`; en Docker, la que montas como `/config`). **No** lo ejecutes dentro de `www`: el repositorio se clona fuera y a `www` solo se copia la carpeta de las tarjetas.

```bash
git clone https://github.com/EXEDouble/ha-monodot-cards.git
mkdir -p www
cp -r ha-monodot-cards/www/monodot www/
```

Sin `git`: descarga el zip del repositorio y copia la carpeta `www/monodot` dentro de `www` de tu configuración.

Al final, dentro de `www/monodot` solo tiene que haber la carpeta `cards` y el archivo `monodot.js`.

> [!NOTE]
> Hay que copiar la carpeta: un enlace simbólico no sirve, Home Assistant no lo sigue.
>
> Si la carpeta `www` no existía, reinicia Home Assistant una vez (**Configuración → Sistema → Reiniciar**). Solo sirve `/local/` si la carpeta estaba al arrancar.

**2. Añade el recurso.**

1. Ve a **Configuración → Paneles de control**, abre el menú **⋮** (arriba a la derecha) y elige **Recursos**. También puedes ir directo a `/config/lovelace/resources`.
2. Pulsa **Añadir recurso** y rellena:
   - **URL:** `/local/monodot/monodot.js?v=1`
   - **Tipo:** Módulo JavaScript
3. Recarga el navegador ignorando la caché: **Ctrl + Mayús + R** (o **Cmd + Mayús + R** en macOS).

> [!IMPORTANT]
> Si también usas el tema Monodot, tendrás dos recursos y cada uno lleva un tipo distinto:
>
> | Recurso | Tipo |
> | --- | --- |
> | `/local/monodot/monodot.js?v=1` (estas tarjetas) | Módulo JavaScript |
> | `https://fonts.googleapis.com/…` (fuentes del tema) | Hoja de estilo |

**3. Añade una tarjeta.**

1. Edita un panel y pulsa **Añadir tarjeta**.
2. Cambia a la pestaña **Por tarjeta**. En la pestaña **Por entidad** no aparecen.
3. Busca **Monodot** y elige la tarjeta.
4. Rellena el formulario. La vista previa de la derecha cambia según lo que elijas. Pulsa **Guardar**.

Cada tarjeta se configura con su formulario. Si lo prefieres, **Mostrar editor de código** te deja escribir el YAML de las secciones de abajo.

## Hora y tiempo

**Necesitas:** una integración del tiempo. **Met.no** viene con Home Assistant y sirve.

![Tarjeta Hora y tiempo](docs/images/hora-y-tiempo.png)

<sub>A la izquierda, en dos columnas de ancho. A la derecha, en una.</sub>

Hora y fecha en grande, si es de día o de noche con la hora del próximo amanecer o atardecer, el tiempo actual con la humedad y la previsión de los próximos días. Se adapta al ancho: en una columna enseña 4 días de previsión y en dos, 5.

```yaml
type: custom:monodot-weather-card
weather: weather.casa
place: Casa
```

| Opción | Qué hace |
| --- | --- |
| `weather` | **Obligatoria.** Entidad `weather.*`. La de Met.no, que trae Home Assistant, sirve |
| `place` | Texto arriba a la izquierda, por ejemplo el nombre del sitio |
| `zone` | Zona de la que se calculan el amanecer y el atardecer, por ejemplo `zone.apartamento`. Por defecto, `zone.home` (la ubicación de Home Assistant) |
| `time_zone` | Zona horaria de la hora y la fecha, por ejemplo `Europe/Lisbon`. Por defecto, la de Home Assistant |
| `forecast` | `false` para ocultar la previsión |

El amanecer y el atardecer se calculan en la propia tarjeta con las coordenadas de la zona, así que cada tarjeta puede mostrar los de un sitio distinto. Para crear una zona, por ejemplo la de otra casa, ve a **Configuración → Áreas, etiquetas y zonas → Zonas**.

Ejemplo de una casa en otro país, con su tiempo, su hora y su amanecer:

```yaml
type: custom:monodot-weather-card
weather: weather.apartamento
place: Apartamento
zone: zone.apartamento
time_zone: Europe/Lisbon
```

## Calendario

**Necesitas:** una integración de calendario. **Calendario local** viene con Home Assistant (abajo, cómo crearlo); también sirven Google Calendar, CalDAV y el resto.

![Tarjeta Calendario](docs/images/calendario.png)

<sub>Arriba, la vista de mes en dos columnas de ancho. Abajo, la vista de mes y la de agenda en una columna.</sub>

Tiene dos vistas:

- **Mes**: el mes completo con un punto rojo en los días que tienen eventos. Tocar un día muestra sus eventos (al lado si hay sitio, debajo si no). Con las flechas cambias de mes y **Hoy** te devuelve al actual.
- **Agenda**: los próximos días en lista, agrupados por día.

Por defecto elige sola según el ancho de la tarjeta: mes a partir de unos 640 px y agenda por debajo. Con `view` la fijas tú.

En las dos vistas, hoy sale en rojo y el evento que está pasando lleva la etiqueta **Ahora**. Tocar un evento abre la ficha de su calendario.

La tarjeta solo lee los eventos. Se crean y se editan desde **Calendario**, en el menú lateral de Home Assistant.

**Preparar un calendario local:**

1. Ve a **Configuración → Dispositivos y servicios → Añadir integración** y busca **Calendario local**.
2. Ponle nombre, por ejemplo «Casa». Se crea la entidad `calendar.casa`.
3. Repite para cada calendario que quieras, por ejemplo «Trabajo».

También funciona con cualquier otra integración de calendario de Home Assistant.

```yaml
type: custom:monodot-calendar-card
entities:
  - calendar.casa
  - entity: calendar.trabajo
    color: "#d71921"
```

| Opción | Qué hace |
| --- | --- |
| `entities` | **Obligatoria.** Lista de calendarios. Cada uno puede llevar `color`; si no, toma uno de la paleta Monodot |
| `view` | `month` (siempre el mes), `agenda` (siempre la lista) o `auto` (por defecto, según el ancho) |
| `days` | Días que mira la vista agenda (por defecto 7) |
| `max` | Máximo de eventos en la vista agenda (por defecto 8) |
| `title` | Título de la tarjeta (por defecto `AGENDA`) |
| `time_zone` | Zona horaria de las horas. Por defecto, la de Home Assistant |

## Cámara

**Necesitas:** cualquier cámara que ya tengas en Home Assistant. Para las Tapo, la integración oficial **TP-Link Smart Home**, que trae también el encendido y las flechas.

![Tarjeta Cámara](docs/images/camara.png)

<sub>Arriba, en dos columnas con botones extra. Abajo, en una columna y con la cámara apagada. La imagen de la cámara es una foto de Unsplash y los botones están conectados a interruptores de prueba, porque el Home Assistant de las capturas no tiene una cámara real.</sub>

La imagen en directo de una cámara, con su estado arriba a la izquierda (**EN DIRECTO**, **IMAGEN FIJA**, **APAGADA** o **SIN CONEXIÓN**) y una barra de botones redondos debajo. Funciona con cualquier cámara de Home Assistant.

- **Tocar el vídeo** abre la ficha de la cámara de Home Assistant, con sonido y ventana flotante.
- **Pantalla completa**: el vídeo ocupa toda la pantalla, con el estado y las flechas encima. Útil en una tablet en la pared.
- **Ojo**: enciende o apaga la cámara. Apagada, la tarjeta lo dice en vez de mostrar el vídeo.
- **Flechas**: mueven la cámara, si es motorizada. Salen abajo a la derecha del vídeo.
- **Botones extra**: cualquier interruptor que elijas, por ejemplo la detección de movimiento o el LED. En blanco si está activado.

![Cámara en pantalla completa](docs/images/camara-pantalla-completa.png)

<sub>En pantalla completa solo quedan el vídeo, el estado y las flechas, más grandes. Las flechas mueven la cámara igual que en la tarjeta; para salir, Esc o el gesto de atrás.</sub>

El directo usa el reproductor de cámaras de Home Assistant. Si no carga, la tarjeta muestra una imagen fija que se actualiza cada 10 segundos y lo indica con **IMAGEN FIJA**.

**Cámaras TP-Link (Tapo).** Con la integración oficial **TP-Link Smart Home**, la tarjeta encuentra sola, entre las entidades de la misma cámara, el interruptor de encendido y las flechas. Solo enseña lo que tu modelo tiene: en una cámara fija no salen las flechas. Las detecciones, el LED y el resto se añaden como botones extra.

**Otras marcas.** El directo funciona igual. El encendido se elige a mano en el formulario (`power`) y las flechas, en YAML (`ptz_entities`).

Ejemplo (cambia los `entity_id` por los tuyos):

```yaml
type: custom:monodot-camera-card
entity: camera.salon_vista_en_vivo
title: Salón
toggles:
  - switch.salon_deteccion_de_movimiento
  - switch.salon_led
```

| Opción | Qué hace |
| --- | --- |
| `entity` | **Obligatoria.** Entidad `camera.*` |
| `title` | Texto de la barra. Por defecto, el nombre de la cámara |
| `ratio` | Formato del vídeo: `16:9` (por defecto), `4:3`, `1:1` o `9:16` |
| `ptz` | `false` para ocultar las flechas |
| `invert_pan` | `true` si la cámara gira al revés de la flecha que pulsas |
| `invert_tilt` | `true` si sube cuando pulsas abajo, por ejemplo si está montada boca abajo |
| `toggles` | Interruptores (`switch`, `input_boolean`, `light` o `siren`) que salen como botones redondos |
| `power` | Interruptor que enciende la cámara: encendido = cámara encendida. Con TP-Link no hace falta |
| `privacy` | Solo YAML. Interruptor de modo privacidad: encendido = cámara oculta. Para marcas que lo tienen así en lugar de `power` |
| `ptz_entities` | Solo YAML. Botones de movimiento: `left`, `right`, `up` y `down`, cada uno con un `button.*` o `input_button.*` |

## Casa 3D

**Necesitas:** un modelo 3D `.glb` de tu casa. Los dispositivos pueden ser de cualquier integración.

![Tarjeta Casa 3D en vista inclinada](docs/images/casa-3d.png)

![Tarjeta Casa 3D en planta](docs/images/casa-planta.png)

<sub>Arriba, la vista 3D inclinada. Abajo, la planta. El modelo es un piso amueblado de ejemplo y los dispositivos son entidades de demostración.</sub>

Tu casa en 3D con los dispositivos encima, cada uno en su sitio. El modelo lo pones tú; la tarjeta solo necesita saber qué dispositivo va en cada punto.

- **Tocar un icono** enciende o apaga luces, enchufes, ventiladores y humidificadores. El resto (persianas, clima, cerraduras, cámaras, sensores…) abre su ficha de Home Assistant.
- **En blanco** si está activo (encendido, reproduciendo, abierto…). Los sensores muestran su valor.
- **Arrastrar** gira el modelo; con dos dedos o la rueda, zoom y desplazamiento.
- **Botones de la derecha**: vista 3D o planta, paredes cortadas o enteras y mostrar u ocultar los iconos.
- **De noche** el modelo se oscurece, siguiendo a `sun.sun`.

### 1. Consigue tu modelo

Un archivo **GLB** (`.glb`), el formato estándar de modelos 3D para la web, con las medidas en metros. Lo exportan casi todos los programas de diseño y las apps que escanean la casa con el móvil. La tarjeta no lo crea: solo lo carga.

Las paredes no hace falta que sean bajas: la tarjeta las corta a 1,1 m para que se vea el interior (opción `cut`).

### 2. Súbelo a Home Assistant

Copia el archivo a la carpeta `www` de la configuración, por ejemplo como `www/casa.glb`. En la tarjeta su ruta es `/local/casa.glb`.

Home Assistant no deja subir archivos a `www` desde su interfaz (**Medios** guarda en otra carpeta que la tarjeta no usa), así que se copia por otro camino:

- **Home Assistant OS:** con el complemento **Samba share**, abre la carpeta `config` desde tu ordenador y arrastra el archivo a `www`. También sirven los complementos **File editor** o **Studio Code Server**, que tienen botón de subir.
- **Docker o Core:** desde tu ordenador, con `scp`. Cambia el usuario, la IP y la ruta de la carpeta de configuración por las tuyas:
  ```bash
  scp casa.glb usuario@192.168.1.50:/ruta/a/config/www/
  ```
  Si da `Permission denied`, la carpeta es de root y `scp` no puede usar `sudo`. Súbelo a tu carpeta personal del servidor y muévelo desde allí:
  ```bash
  scp casa.glb usuario@192.168.1.50:~
  ssh usuario@192.168.1.50 "sudo mv ~/casa.glb /ruta/a/config/www/"
  ```

Ponlo fuera de `www/monodot`, para que no se pierda al actualizar o desinstalar el pack. Si la carpeta `www` no existía, créala y reinicia Home Assistant.

Para cambiar el modelo más adelante, sobrescribe el archivo y recarga la página con Ctrl+F5, para que el navegador no use el anterior.

### 3. Añade la tarjeta

**Añadir tarjeta → Por tarjeta → Monodot · Casa 3D** y escribe la ruta del modelo. La vista previa del formulario ya enseña tu casa.

### 4. Añade y coloca los dispositivos

En el mismo formulario, en **Dispositivos**:

1. Pulsa **Añadir dispositivo** y elige la entidad. El nombre y el icono son opcionales: si no los pones, usa los de Home Assistant.
2. Pulsa **Colocar** y toca el modelo en la vista previa, en el punto donde quieres el icono. La posición se guarda sola.
3. Repite con cada dispositivo y pulsa **Guardar**.

![Colocar un dispositivo desde el formulario](docs/images/casa-colocar.png)

<sub>«Colocar» activado en la tele: el siguiente toque sobre el modelo le da su posición.</sub>

Un dispositivo sin colocar sale repartido por el modelo hasta que le des su sitio.

Todo se puede ajustar también en YAML (**Mostrar editor de código**):

| Opción | Qué hace |
| --- | --- |
| `model` | **Obligatoria.** Ruta del modelo `.glb`, por ejemplo `/local/casa.glb` |
| `title` | Título arriba a la izquierda (por defecto `Casa`) |
| `subtitle` | Texto pequeño debajo del título |
| `view` | Vista al abrir: `3d` (por defecto) o `top` (planta) |
| `height` | Alto de la tarjeta en píxeles (por defecto 520) |
| `cut` | Altura en metros a la que se cortan las paredes (por defecto 1,1). `0` para verlas enteras |
| `devices` | Lista de dispositivos, cada uno con `entity`, `pos` (posición `[x, y, z]` en metros; `y` es la altura) y, si quieres, `name` e `icon`. Se rellena desde el formulario |

## Jellyfin

**Necesitas:** un servidor [Jellyfin](https://jellyfin.org) y la integración oficial **Jellyfin**, que viene con Home Assistant (**Configuración → Dispositivos y servicios → Añadir integración → Jellyfin**, con la dirección del servidor, tu usuario y tu contraseña). No hace falta nada de HACS.

![Tarjeta Jellyfin reproduciendo, con la biblioteca abierta](docs/images/jellyfin.png)

<sub>Las capturas de Jellyfin usan un servidor simulado conectado a la integración oficial de Home Assistant, con una biblioteca de prueba de cuatro títulos.</sub>

Lo que se está viendo o escuchando en casa, sin decirle a la tarjeta qué dispositivo mirar.

- **Detecta sola los dispositivos.** Cada app de Jellyfin abierta (la tele, el móvil, el navegador…) es un reproductor en Home Assistant. La tarjeta muestra el que está reproduciendo; si hay varios, salen como pestañas, con un punto rojo en los que suenan.
- **Reproduciendo:** imagen, título (temporada y capítulo en las series, artista y disco en la música), progreso en puntos (tócalo para saltar), capítulo o canción anterior y siguiente, atrás 10 s, pausa, adelante 30 s, detener y volumen. Anterior y siguiente los busca la propia tarjeta en la serie o el disco, porque la integración no los trae; en las películas no salen. Tocar la imagen abre la ficha de Home Assistant.
- **Cuando no suena nada**, en lugar de quedarse vacía enseña la biblioteca. Si lo prefieres, se oculta (opción `idle: hide`).
- **Biblioteca:** películas, series y música con sus imágenes. Entras en una serie, una temporada o un disco, y lo que toques se reproduce en el dispositivo que elijas. Con la lupa buscas en todo Jellyfin. Mientras algo suena, se abre con el botón de la biblioteca.
- **Mando:** sube desde abajo con forma de mando: rueda con flechas y OK, atrás, inicio, menú, información y volumen, para moverte por la app de Jellyfin de la tele sin buscar el mando de verdad.

![Biblioteca de Jellyfin](docs/images/jellyfin-biblioteca.png)

<sub>Arriba, nada en reproducción: la biblioteca. Abajo, dentro de una temporada.</sub>

![Mando y elegir dispositivo](docs/images/jellyfin-mando.png)

<sub>El mando y la ventana para elegir en qué dispositivo se reproduce.</sub>

![Jellyfin en el móvil](docs/images/jellyfin-movil.png)

<sub>En el móvil: una serie en la tele, una canción en pausa en el portátil y la biblioteca de música.</sub>

Los dispositivos solo existen en Home Assistant mientras tienen la app de Jellyfin abierta; con la tele apagada, su reproductor sale como no disponible. Por eso la tarjeta busca los que hay en cada momento en lugar de usar uno fijo.

La música se ve por carpetas, igual que están en el disco: una carpeta de artista sale con el icono de carpeta y dentro están sus discos con su portada. Ver la música directamente por discos es una mejora futura.

| Opción | Qué hace |
| --- | --- |
| `title` | Título (por defecto `Jellyfin`) |
| `idle` | Cuando no suena nada: `library` (por defecto) enseña la biblioteca y `hide` oculta la tarjeta |
| `library` | `false` para no mostrar la biblioteca |
| `entities` | Solo estos reproductores, por ejemplo `[media_player.salon]`. Por defecto, todos los de Jellyfin |

## Descargas

**Necesitas:** [qBittorrent](https://www.qbittorrent.org) con la interfaz web activada (**Herramientas → Opciones → Interfaz web**) y la integración oficial **qBittorrent**, que viene con Home Assistant (**Configuración → Dispositivos y servicios → Añadir integración → qBittorrent**, con la dirección de la interfaz web, el usuario y la contraseña). No hace falta nada de HACS.

![Tarjeta Descargas](docs/images/descargas.png)

<sub>Las capturas de Descargas usan un qBittorrent simulado conectado a la integración oficial de Home Assistant, con descargas de ejemplo libres (imágenes de Linux y cortos de la Blender Foundation).</sub>

Cómo van las descargas de un vistazo. La tarjeta encuentra sola las entidades de qBittorrent: no hay que configurar nada.

- **Velocidad de bajada y subida** en grande, cada una con una gráfica en puntos de los últimos 10 minutos, sacada del historial de Home Assistant. El punto rojo es el momento actual. El tramo se cambia en el formulario, de 2 minutos a 2 horas. La integración pide los datos a qBittorrent cada 30 segundos, así que ese es el ritmo al que se mueven los números y la gráfica. Tocar una velocidad abre su ficha.
- **Estado** arriba (bajando, subiendo, sin actividad o desconectado), con el punto rojo mientras hay movimiento.
- **Tortuga:** activa la velocidad alternativa de qBittorrent, la que tengas configurada como límite. Mientras está activa, sale «Velocidad limitada».
- **Contadores:** activos, completados, en pausa y con error; el de error se marca en rojo si hay alguno.
- **Lista de descargas:** primero las que están bajando, luego las que tienen error, las que esperan, las pausadas y las completadas. Cada una con su progreso en puntos, el estado y el tiempo que le queda o su ratio. Se ven 5 y el resto con «Ver las…».

![Descargas en una columna, normal y con la velocidad limitada](docs/images/descargas-estrecha.png)

<sub>En una columna estrecha: a la izquierda normal, a la derecha con la tortuga activada.</sub>

La integración no permite pausar, reanudar, borrar ni añadir torrents uno a uno, así que la tarjeta solo los muestra.

| Opción | Qué hace |
| --- | --- |
| `title` | Título (por defecto `Descargas`) |
| `max` | Descargas que se ven en la lista antes de «Ver las…» (por defecto 5) |
| `history` | Minutos que abarca la gráfica de velocidad: 2, 5, 10 (por defecto), 15, 30, 60 o 120 |

## Mapa

**Necesitas:** la ubicación de la casa como zona. La zona **Casa** ya existe con la ubicación que pusiste al instalar Home Assistant; para otra casa, crea una zona en **Configuración → Áreas, etiquetas y zonas → Zonas**. Para ver quién está en casa, la app de Home Assistant en el móvil con la ubicación activada o, si no quieres usar el GPS, la integración oficial **Nmap Tracker** (ver [Quién está en casa](#quién-está-en-casa)).

Tu casa en un mapa oscuro, marcada con el punto rojo, y quién está dentro.

![Mapa con tres personas en casa](docs/images/mapa.png)

<sub>Una casa de ejemplo, con tres personas en casa, en un Home Assistant de pruebas.</sub>

- **El mapa** está centrado en la zona, en gris casi negro, con una textura de puntos encima. El círculo punteado es el radio de la zona.
- **Quién está en casa:** cada persona que está en esa zona sale como un círculo con su foto (o sus iniciales) alrededor del punto rojo (a partir de 7, las demás se agrupan en un «+N»), y arriba a la derecha pone quién o cuántos están. Tocar a una persona abre su ficha.
- **Solo enseña quién está en esa casa.** Quien está fuera no sale ni se ve dónde está. Para cada casa, su propia tarjeta con su zona: por ejemplo, una con **Casa** y otra con **Apartamento**.
- **Quieto por defecto,** para que no se mueva en una pantalla de pared. Con `interactive: true` se puede arrastrar y hacer zoom.

La foto de cada persona es la de su ficha en **Configuración → Personas**.

El fondo del mapa son las calles de [OpenStreetMap](https://www.openstreetmap.org) que sirve el propio Home Assistant, el mismo mapa que usa su tarjeta de mapa (hace falta Home Assistant 2026.12 o posterior y conexión a internet). No necesita clave. La tarjeta las pasa a oscuro y gris.

Si prefieres el mapa oscuro de [CARTO](https://carto.com/basemaps), pide su clave gratuita en [carto.com/basemaps/apikey](https://carto.com/basemaps/apikey/) (llega al correo y no necesita cuenta) y ponla en **Clave de CARTO** del formulario. Sin clave, CARTO pone encima la marca «API key required».

| Opción | Qué hace |
| --- | --- |
| `zone` | Zona de la casa (por defecto `zone.home`) |
| `title` | Título (por defecto, el nombre de la zona) |
| `zoom` | Cuánto se acerca el mapa, de 10 a 19 (por defecto 16, el barrio) |
| `height` | Alto de la tarjeta en píxeles (por defecto 300) |
| `people` | `false` para no mostrar quién está en casa |
| `interactive` | `true` para poder arrastrar y hacer zoom |
| `persons` | Solo estas personas, por ejemplo `[person.ana]`. Por defecto, todas |
| `api_key` | Clave de CARTO, para usar su mapa oscuro en lugar del de Home Assistant |
| `tiles` | Otra dirección de mapa, con `{z}`, `{x}` e `{y}` |

### Quién está en casa

La tarjeta saca a una persona cuando Home Assistant sabe que está dentro de la zona. Hay dos formas de que lo sepa: el GPS del móvil, que es la de por defecto, o Nmap Tracker, que es opcional y menos intrusiva.

Antes de nada, comprueba que la zona **Casa** está de verdad en tu casa, en **Configuración → Sistema → General**. Si está en otro sitio, nadie aparecerá dentro. La casa donde está Home Assistant es siempre la zona **Casa**; no crees otra zona encima de ella. Las demás casas, como un **Apartamento**, son zonas propias.

#### Con el GPS del móvil (por defecto)

Funciona en cualquier zona, así que sirve también para una segunda casa.

1. **Instala la app de Home Assistant** en el móvil ([Android](https://play.google.com/store/apps/details?id=io.homeassistant.companion.android) o [iPhone](https://apps.apple.com/app/home-assistant/id1099568401)) e inicia sesión. La app crea un rastreador con el nombre del móvil.
2. **Dale permiso de ubicación «Permitir todo el tiempo»** y con ubicación precisa. En algunos Android (Xiaomi, Samsung, Huawei…) quita también el ahorro de batería a la app; si no, deja de mandar la ubicación.
3. **Asigna el móvil a su persona.** En **Configuración → Personas**, abre la persona, añade el rastreador del móvil en la lista de dispositivos que la siguen y ponle foto.

Para comprobarlo, en **Herramientas para desarrolladores → Estados** busca la persona: tiene que tener `latitude`, `longitude` y, en `in_zones`, las zonas en las que está. Si estás en varias zonas a la vez, sales en la tarjeta de cada una.

Con el GPS, Home Assistant guarda por dónde se mueve cada persona.

#### Sin GPS: Nmap Tracker (opcional)

Si no quieres que Home Assistant sepa dónde estás, **Nmap Tracker**, una integración oficial, busca los móviles en la wifi de casa: solo mira si el móvil está conectado, no dónde está, y no necesita la app. A cambio, solo funciona en la zona **Casa** (la red donde está Home Assistant); en una segunda casa no ve a nadie.

1. **En cada móvil, usa su MAC real con tu wifi.** Los móviles inventan una MAC distinta para cada red, y así Home Assistant no los reconocería. En Android: **Ajustes → Wi‑Fi →** tu red **→ Privacidad → Usar MAC del dispositivo**. En iPhone: **Ajustes → Wi‑Fi →** la **i** de tu red **→** desactiva **Dirección Wi‑Fi privada**. Apunta la MAC que sale ahí mismo.
2. **Añade Nmap Tracker.** En **Configuración → Dispositivos y servicios → Añadir integración → Nmap Tracker**, pon tu red en **IP address or range to scan**, por ejemplo `192.168.1.0/24`.
3. **Activa los móviles que quieras.** Nmap crea un rastreador por cada dispositivo de la red, todos desactivados. Abre la integración, busca cada móvil por su MAC y activa solo esos.
4. **Asigna cada móvil a su persona.** En **Configuración → Personas**, abre la persona, añade su rastreador en la lista de dispositivos que la siguen y ponle foto.

Si Home Assistant está en Docker, el contenedor tiene que usar la red del equipo (`network_mode: host`); si no, Nmap no ve los móviles.

Algunos móviles se desconectan de la wifi un rato con la pantalla apagada. Home Assistant espera 3 minutos antes de darlos por fuera; si alguien desaparece y vuelve a salir sin moverse, sube ese margen en las opciones de Nmap Tracker (**Seconds to wait till marking a device tracker as not home**), por ejemplo a 600.

Se pueden usar las dos a la vez en una persona: en casa manda la wifi y, fuera, el GPS.

## En el móvil

![Las tarjetas en el móvil](docs/images/movil.png)

<sub>Hora y tiempo, Calendario y Cámara en un móvil.</sub>

## Panel de ejemplo

[`examples/dashboard.yaml`](examples/dashboard.yaml) monta un panel con la hora y el tiempo en una columna y el calendario en dos, como en la primera captura.

1. Ve a **Configuración → Paneles de control → Añadir panel** y crea uno nuevo desde cero.
2. Ábrelo, pulsa el lápiz, abre el menú **⋮** y elige **Editor de configuración**.
3. Pega el contenido del archivo y cambia los `entity_id` por los tuyos.

## Problemas frecuentes

**Al buscar «Monodot» en Añadir tarjeta no sale nada.**
Comprueba que estás en la pestaña **Por tarjeta**: en **Por entidad** no aparecen. Si ahí tampoco salen, abre `http://TU-IP:8123/local/monodot/monodot.js` en el navegador:

- **Da 404 o sale en blanco:** el archivo no está donde toca. Comprueba que `www/monodot` contiene solo `cards`, `vendor` y `monodot.js`. Si ves `README.md`, `.git` o otra carpeta `www` dentro, clonaste el repositorio dentro de `www`. Desde la carpeta de configuración, arréglalo así:
  ```bash
  mv www/monodot ha-monodot-cards
  cp -r ha-monodot-cards/www/monodot www/
  ```
  Si la carpeta está bien y aun así da 404, reinicia Home Assistant: la carpeta `www` no existía cuando arrancó.
- **Se ve el código:** el archivo está bien y el navegador tiene guardada una versión anterior. Sigue en el siguiente caso.

**En la consola del navegador (F12) sale `Failed to load Lovelace resource … monodot.js`.**
El navegador guardó un intento fallido de cargar el recurso, y recargar la página no lo borra. Edita el recurso y sube el número del final (`?v=1` pasa a `?v=2`). Para el navegador es una dirección nueva y la vuelve a pedir.

**En la consola sale `Failed to load Lovelace resource https://fonts.googleapis.com/… (type: module)`.**
El recurso de las fuentes tiene el tipo equivocado. Edítalo y elige **Hoja de estilo**.

**Casa 3D dice «NO SE PUDO CARGAR».**
La ruta del modelo no lleva a ningún archivo. Ábrela en el navegador (`http://TU-IP:8123/local/casa.glb`): si da 404, revisa el nombre y que esté en `www`. Si acabas de crear la carpeta `www`, reinicia Home Assistant.

**La tarjeta dice «No encuentro weather.…» o «falta entities».**
Revisa el `entity_id` en **Herramientas para desarrolladores → Estados** y cópialo tal cual en la tarjeta.

## Actualizar y desinstalar

**Actualizar.** Desde la carpeta de configuración:

```bash
git -C ha-monodot-cards pull
cp -r ha-monodot-cards/www/monodot www/
```

Después sube el número del recurso (`?v=1` pasa a `?v=2`) para que el navegador no use la versión guardada.

**Desinstalar.** Quita las tarjetas de tus paneles, borra el recurso en **Configuración → Paneles de control → ⋮ → Recursos** y borra `www/monodot` (y `ha-monodot-cards` si lo clonaste).

## Estructura del repositorio

```
ha-monodot-cards/
├── www/monodot/
│   ├── monodot.js              recurso que se añade en Home Assistant; carga todas las tarjetas
│   ├── cards/
│   │   ├── shared.js           base común: estilo, iconos, formularios y registro de tarjetas
│   │   ├── sun.js              cálculo del amanecer y el atardecer
│   │   ├── weather-card.js     Hora y tiempo
│   │   ├── calendar-card.js    Calendario
│   │   ├── camera-card.js      Cámara
│   │   ├── home-card.js        Casa 3D
│   │   ├── home-scene.js       escena de Casa 3D: carga el modelo, la cámara y las luces
│   │   ├── jellyfin-card.js    Jellyfin
│   │   ├── qbittorrent-card.js Descargas
│   │   └── map-card.js         Mapa
│   └── vendor/                 three.js para Casa 3D y Leaflet para Mapa, con sus licencias
├── examples/dashboard.yaml     panel de ejemplo
└── docs/images/                capturas del README
```

Cada tarjeta vive en su archivo y solo comparte `shared.js` (y `sun.js` la del tiempo). three.js y Leaflet solo se descargan cuando un panel tiene Casa 3D o Mapa. Una tarjeta nueva es un archivo más en `cards/` y una línea en `monodot.js`.

## Licencia

[GPL-3.0-or-later](LICENSE). Copyright © 2026 Ahmed Allouch Beghiel (@itsmedd).

three.js y Leaflet, en `www/monodot/vendor`, son de sus autores y van con sus propias licencias (`three-LICENSE`, MIT, y `leaflet-LICENSE`, BSD).

Puedes usarlo, modificarlo y compartirlo. Si distribuyes una versión modificada, tiene que seguir bajo la misma licencia, mantener el aviso de autoría e indicar qué cambiaste.
