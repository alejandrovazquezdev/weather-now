# Weather Now

Aplicación web del clima en tiempo real que permite consultar las condiciones meteorológicas actuales de cualquier ciudad del mundo. Construida con HTML, CSS y JavaScript vanilla, sin frameworks ni dependencias externas.

Consume la API pública de [Open-Meteo](https://open-meteo.com/), que no requiere API key ni autenticación.

---

## Funcionalidades principales

- **Búsqueda por ciudad** — Escribe el nombre de cualquier ciudad y obtén el clima actual.
- **Geocodificación automática** — Convierte el nombre de la ciudad en coordenadas geográficas usando la API de geocodificación de Open-Meteo.
- **Datos meteorológicos en tiempo real** — Temperatura, humedad, velocidad y dirección del viento, descripción del clima y zona horaria.
- **Descripciones en español** — Los códigos meteorológicos de Open-Meteo se mapean a descripciones legibles en español (despejado, nublado, lluvia, tormenta, etc.).
- **Interfaz responsive** — Diseño adaptable a desktop y móvil con tema oscuro.
- **Estados visuales claros** — Indicador de carga, mensajes de error descriptivos, y tarjeta de resultados con animación de entrada.
- **Búsqueda con Enter o clic** — El usuario puede presionar Enter o hacer clic en el botón "Buscar".
- **Búsquedas consecutivas** — Se pueden realizar múltiples búsquedas sin recargar la página; cada nueva consulta limpia los resultados anteriores.

---

## Tecnologías usadas

| Tecnología | Uso |
|---|---|
| HTML5 | Estructura semántica de la aplicación |
| CSS3 | Estilos, layout responsive, animaciones y tema visual oscuro |
| JavaScript (vanilla) | Lógica de la app, llamadas a APIs con `fetch` y `async/await` |
| [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) | Conversión de nombre de ciudad a coordenadas (latitud/longitud) |
| [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | Obtención de datos meteorológicos actuales por coordenadas |

---

## Cómo ejecutarla localmente

### Opción 1 — Abrir directamente

Abre el archivo `index.html` con doble clic en tu navegador. La app funciona sin servidor porque consume APIs públicas sin restricciones CORS.

### Opción 2 — Servidor local

```bash
cd weather-now

# Con npx (Node.js)
npx serve .

# Con Python 3
python3 -m http.server 8000

# Con PHP
php -S localhost:8000
```

Luego abre `http://localhost:8000` en tu navegador.

---

## Flujo principal

```
┌─────────────┐     ┌────────────────────────┐     ┌──────────────────────┐     ┌────────────────┐
│  Usuario     │     │  Geocoding API         │     │  Forecast API        │     │  Renderizado   │
│  escribe     │────▶│  nombre → lat/lon      │────▶│  lat/lon → clima     │────▶│  en pantalla   │
│  ciudad      │     │  geocoding-api.open-   │     │  api.open-meteo.com  │     │                │
│              │     │  meteo.com/v1/search   │     │  /v1/forecast        │     │                │
└─────────────┘     └────────────────────────┘     └──────────────────────┘     └────────────────┘
```

### Paso a paso

1. **Entrada del usuario** — El usuario escribe el nombre de una ciudad (ej: "Buenos Aires") y presiona Enter o hace clic en "Buscar".
2. **Geocodificación** — Se llama a `geocoding-api.open-meteo.com/v1/search` con el nombre de la ciudad. Se toma el primer resultado, que incluye `latitude`, `longitude`, `name` y `country`.
3. **Consulta del clima** — Con las coordenadas obtenidas se llama a `api.open-meteo.com/v1/forecast` solicitando los campos `temperature_2m`, `relative_humidity_2m`, `weather_code`, `wind_speed_10m` y `wind_direction_10m` en el bloque `current`, con `timezone=auto`.
4. **Renderizado** — Se extraen los datos del JSON de respuesta, se mapea el `weather_code` a una descripción en español y un icono SVG representativo, y se actualizan los elementos del DOM con los valores formateados. Si algún campo no viene en la respuesta, se muestra "No disponible".

---

## Estructura de archivos

```
weather-now/
├── index.html      Estructura HTML de la app (input, botón, tarjeta de clima, estados)
├── styles.css      Estilos: tema oscuro, layout responsive, animaciones, estados visuales
├── script.js       Lógica: búsqueda, geocodificación, fetch del clima, renderizado, errores
└── README.md       Documentación del proyecto
```

### Descripción de cada archivo

#### `index.html`
Define la estructura de la interfaz: campo de búsqueda con input y botón, contenedor de estado de carga (spinner), contenedor de error, y la tarjeta de resultados (`<section id="result">`) con los slots para cada dato meteorológico.

#### `styles.css`
Estilos organizados en secciones:
- **Reset y base** — Box-sizing, fondo con gradiente, tipografía del sistema.
- **Búsqueda** — Input y botón con bordes redondeados, foco visual en violeta.
- **Estados** — Clase `.hidden` para ocultar elementos; estilos para loading (spinner animado) y error (fondo rojo semitransparente).
- **Tarjeta del clima** — Fondo con glassmorphism (`backdrop-filter: blur`), grid de detalles, temperatura con gradiente de texto.
- **Responsive** — Media query a 480px que apila el input y botón en columna y convierte el grid de detalles a una sola columna.

#### `script.js`
Contiene toda la lógica de la app, organizada en funciones:

| Función | Responsabilidad |
|---|---|
| `handleSearch()` | Orquesta el flujo completo: validación, geocodificación, consulta del clima y renderizado |
| `geocodeCity(name)` | Llama a la API de geocodificación y retorna el primer resultado o `null` |
| `fetchWeather(lat, lon)` | Llama a la API de pronóstico con las coordenadas y retorna el JSON de respuesta |
| `renderWeather(location, weather)` | Extrae los datos de la respuesta y actualiza el DOM |
| `showState(state)` | Gestiona los estados visuales: oculta todos y muestra el indicado (`loading`, `success`, `error`) |
| `showError(message)` | Establece el texto de error y activa el estado de error |
| `weatherCodeToDescription(code)` | Mapea un weather code numérico de Open-Meteo a su descripción en español |
| `weatherCodeToSVG(code)` | Mapea un weather code a un icono SVG inline representativo |
| `degreesToCardinal(deg)` | Convierte grados (0–360) a dirección cardinal en español (N, NE, S, SO, etc.) |
| `formatDateTime(isoString)` | Formatea una fecha ISO a formato legible en español (ej: "17 de abril de 2026, 14:30") |

---

## Manejo de errores

La app contempla los siguientes escenarios de error:

| Escenario | Comportamiento |
|---|---|
| **Campo vacío** | No se realiza ninguna acción (validación silenciosa) |
| **Ciudad no encontrada** | Se muestra: _"No se encontró la ciudad 'X'. Verifica el nombre e intenta de nuevo."_ |
| **Error de red / API caída** | Se muestra: _"Error al consultar el clima. Verifica tu conexión a internet e intenta de nuevo."_ |
| **Respuesta HTTP no exitosa** | Se lanza una excepción que es capturada por el bloque `catch` del handler principal |
| **Campo faltante en la respuesta** | Se muestra "No disponible" como fallback para cualquier dato ausente |

Todos los errores se muestran en una caja visual de color rojo con texto descriptivo. Al realizar una nueva búsqueda, el estado de error se limpia automáticamente.

---

## APIs utilizadas

### Geocoding API
```
GET https://geocoding-api.open-meteo.com/v1/search
    ?name={ciudad}
    &count=1
    &language=es
    &format=json
```
Retorna un array `results` con objetos que incluyen `name`, `latitude`, `longitude`, `country`, `timezone`, entre otros.

### Forecast API
```
GET https://api.open-meteo.com/v1/forecast
    ?latitude={lat}
    &longitude={lon}
    &current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m
    &timezone=auto
```
Retorna un objeto con `current` (valores actuales), `current_units` (unidades de cada campo) y `timezone`.

Ninguna de las dos APIs requiere API key.

---

## Mejoras futuras

- **Pronóstico extendido** — Mostrar pronóstico para los próximos días usando el campo `daily` de la API.
- **Geolocalización del navegador** — Detectar la ubicación del usuario automáticamente con `navigator.geolocation`.
- **Modo claro/oscuro** — Alternar entre temas con un botón.
- **Historial de búsquedas** — Guardar las últimas ciudades consultadas en `localStorage`.
- **Selector de resultados** — Cuando la geocodificación retorna múltiples coincidencias, permitir al usuario elegir cuál ciudad desea.
- **PWA** — Convertir la app en Progressive Web App con `manifest.json` y service worker para uso offline.
