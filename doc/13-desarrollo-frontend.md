# Desarrollo del frontend
El campus y la portada se **generan** a partir de código fuente modular. Los archivos generados (`frontend/nexora.html` e `index.html`) se versionan porque hacen falta tal cual para alojarlos como sitio estático y para publicarlos como página, pero **no se editan a mano**.

```
frontend/
├── build.py                      script de construcción (solo biblioteca estándar)
├── nexora.html                   GENERADO: campus en un único archivo
└── src/
    ├── campus.template.html      estructura HTML con marcadores __CSS__, __JS__, __DATA__, __ICON__
    ├── css/01…07-*.css           estilos, en orden de cascada
    ├── js/00…10-*.js             código, en orden de ejecución
    ├── data/campus-data.json     wiki, cursos, unidades, juegos y competencias
    ├── assets/icon-96.png        icono (se incrusta en base64)
    └── landing.template.html     plantilla de la portada
index.html                        GENERADO: portada (en la raíz)
```

## Construir y comprobar
- `python frontend/build.py` regenera `frontend/nexora.html` e `index.html`.
- `python frontend/build.py --check` no escribe: falla si los generados no coinciden con `src/`.
- `python frontend/build.py --dist URL` escribe además `dist/landing-publicada.html`, con los enlaces al campus apuntando a `URL` y sin enlaces a la documentación (útil para publicar la portada en otro sitio que el campus).
- La versión que muestra la portada sale del archivo `VERSION`.

## Módulos de JavaScript
Son scripts clásicos concatenados en un único `<script>` (no módulos ES): comparten el ámbito global y **el orden de los archivos importa**.

| Archivo | Contenido |
|---|---|
| `00-datos-y-estado` | datos incrustados, utilidades (`$`, `esc`), iconos, estado `S`, usuario y modo |
| `01-nucleo-api-navegacion` | cliente de la API, preferencias de accesibilidad, avisos, navegación y `render()` |
| `02-acceso` | inicio de sesión, registro y recuperación de contraseña |
| `03-panel-docente-y-gestor` | panel docente y gestor de cursos (importar y exportar) |
| `04-cuenta-y-eventos` | «Mi cuenta» y eventos globales (scroll, cambio de ruta) |
| `05-campus` | portada del alumno |
| `06-academia-lector-y-cuestionarios` | cursos, lecciones, lector del temario y cuestionarios |
| `07-wiki` | wiki y su editor |
| `08-juegos` | quiz relámpago y memoria |
| `09-tutor` | tutor (servidor o búsqueda local) |
| `10-arranque` | arranque: detecta el servidor, carga sesión y cursos, pinta |

## Cómo añadir una vista
1. Escribe la función `miVista(m)` en el módulo que corresponda (o crea `NN-nombre.js` con el número siguiente).
2. Añádela al mapa de `render()` (módulo `01`) y, si es de menú, a `BASE` o a la lista del rol en `setUser()` (módulos `00` y `01`), con su icono en `IC`.
3. Añade estilos en un `.css` (el orden de los archivos es el de la cascada).
4. `python frontend/build.py`, y las pruebas.

## Pruebas
- `python tests/test_build.py`: los generados están al día, no quedan marcadores sin sustituir, la numeración es consecutiva, **cada módulo JS es sintácticamente completo** (los cortes caen entre sentencias), el campus completo es válido y los datos coinciden con `server/data/`.
- `python tests/ui/run_ui.py`: 12 guiones de interfaz con Node y jsdom (acceso y roles, wiki, contraseñas, cuestionarios, gestor, importación, temario editable, diseño y portada). Requiere `npm install` una vez dentro de `tests/ui`. **jsdom es un DOM simulado, no un navegador**: no mide diseño, contraste ni comportamiento táctil.

## Límites
- Los datos del campus viven en dos sitios (`frontend/src/data/` y `server/data/`); una prueba comprueba que no se desvíen, pero hay que editarlos a la vez.
- No hay pruebas unitarias de funciones sueltas ni módulos ES reales; es el siguiente paso si el campus sigue creciendo.
- Al dividir el código apareció un error de cortes por medir en UTF-16 en lugar de en caracteres; lo detectó la comprobación de sintaxis por módulo. Conviene no desactivarla.
