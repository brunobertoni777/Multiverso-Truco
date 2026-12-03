# Estado del proyecto — Truco Argentino: Multiverso Criollo

**Auditoría de solo lectura**  
- **Fecha:** 2026-12-03  
- **Repo:** `C:\Users\Bruno\Desktop\Multiverso-Truco`  
- **Rama / commit:** `main` @ `c61f328` (`ETAPA 12J: legibilidad de cartas y encuadre 3D`), sincronizada con `origin/main`.  
- **Actualización previa:** `git pull --ff-only` → fast-forward `dd16824..c61f328`, 27 archivos, `+6192 / −380`; working tree limpio al iniciar.  
- **Entorno:** Windows, Node `v22.20.0`, npm `10.9.3`.  
- **Método:** lectura de código, ejecución de los 16 tests y scripts Node ad-hoc para reglas, datos y bus de eventos. No se ejecutó un navegador real ni WebGL.  
- **Alcance:** no se modificó código del juego. El único archivo creado por esta auditoría es `docs/ESTADO.md`.

**Etiquetas usadas:**  
- `[VERIFICADO]` — comprobado en código y/o por ejecución.  
- `[PARCIAL]` — hay evidencia, pero incompleta, indirecta o sin cobertura de integración.  
- `[NO VERIFICADO]` — no hay evidencia suficiente en el repo.

---

## 1. Mapa del proyecto

### 1.1 Árbol (3 niveles)

```text
Multiverso-Truco/
├─ index.html                  # Shell, importmap de Three.js, CDN de Tailwind/Fonts
├─ package.json                # Sólo {"type":"module"}; sin scripts ni dependencias
├─ src/
│  ├─ main.js                  # Router por hash: menú / mesa 2D / mesa 3D / previews
│  ├─ events.js                # Bus de eventos síncrono (Map<Set>)
│  ├─ ai/                      # ia.js (decisión), viveza.js (chamuyos, reputación)
│  ├─ audio/                   # audio.js, audioBodegon.js
│  ├─ cards/                   # cartasSvg.js (vivo), cartasProvisorias.js (sin imports)
│  ├─ data/                    # rivales, escenarios 2D/3D, personajes 3D, bebidas
│  ├─ dialogs/                 # dialogos.js, dialogosBodegon.js
│  ├─ economy/                 # monedas.js
│  ├─ effects/                 # borrachera.js, nivelCabeza.js
│  ├─ engine/                  # motor.js (reglas puras)
│  ├─ modes/                   # bodegon.js, extensiones.js, logros.js, practica.js
│  ├─ ui/                      # menú, mesa 2D, HUD, panel de cartas, barra, bodegón
│  └─ ui3d/                    # escena, cámara, cartas, personajes, efectos, main3d
└─ tests/                      # 16 scripts Node independientes
```

### 1.2 Comandos

| Acción | Comando | Estado |
|---|---|---|
| Ejecutar un test | `node tests/test_etapa10.js` | `[VERIFICADO]` |
| Ejecutar toda la suite | `Get-ChildItem tests -Filter *.js \| ForEach-Object { node $_.FullName }` | `[VERIFICADO]` |
| Servir la app | No hay script npm; requiere un servidor estático (ES modules + importmap) | `[VERIFICADO]` |
| Build / bundler | No existe | `[VERIFICADO]` |
| Lint / CI / e2e | No existe | `[VERIFICADO]` |
| Tests con runner | No hay runner; cada archivo imprime `RESUMEN` y sale con código 1 si falla | `[VERIFICADO]` |

### 1.3 Dependencias y carga

- `index.html` carga **Tailwind CSS por CDN**, **Google Fonts** (Inter, Pacifico, Rye) y un **importmap** que fija **Three.js `0.169.0`** desde jsDelivr. `[VERIFICADO]`
- `package.json` es sólo `{"type":"module"}`: no hay dependencias locales ni scripts npm. `[VERIFICADO]`
- Módulos ES nativos, sin bundler ni transpilador. `[VERIFICADO]`
- La vista 3D requiere WebGL; si falla, `main3d.js` intenta volver a 2D mediante `onFallback`. `[VERIFICADO]`
- No hay assets externos de cartas, escenarios o personajes: se generan por SVG/geometrías/texturas procedurales. `[VERIFICADO]`
- Al depender de CDNs, **sin red no hay Tailwind, Three.js ni fuentes**. `[VERIFICADO]` (dependencia); el impacto visual exacto no se probó en navegador `[PARCIAL]`.

### 1.4 Tamaño

| Ámbito | Archivos | Líneas | Bytes |
|---|---:|---:|---:|
| `src/` | 49 | 12.650 | 488.322 |
| `tests/` | 16 | 2.087 | 92.481 |
| `index.html` + `package.json` | 2 | 30 | 1.258 |
| **Total auditado** | **67** | **14.767** | **582.061** |

- Los conteos excluyen `.git` y `docs/`. `[VERIFICADO]`
- No existía `docs/` antes de esta auditoría. `[VERIFICADO]`

**Archivos de `src/` con más de 400 líneas (11):**

| Archivo | Líneas |
|---|---:|
| `src/data/escenarios3d.js` | 1.177 |
| `src/ui3d/main3d.js` | 1.161 |
| `src/ui3d/personajes.js` | 896 |
| `src/ui3d/escenarios3d.js` | 852 |
| `src/ui3d/cartas3d.js` | 824 |
| `src/data/personajes3d.js` | 782 |
| `src/ui3d/efectos3d.js` | 635 |
| `src/ui3d/escena.js` | 550 |
| `src/ui/estilos.css` | 517 |
| `src/engine/motor.js` | 471 |
| `src/ui/panelCartas.js` | 405 |

---

## 2. Estado por etapa (0–13)

### 2.1 Criterio

- **HECHA:** código presente + test pasante que cubre el núcleo. No implica que esté cableada a la UI; se aclara en cada fila.
- **PARCIAL:** código presente pero sin test dedicado, sin cableado a la UI, con alcance ambiguo o con un bug en el flujo principal.
- **NO HECHA:** sin evidencia en el repo.
- **Correspondencia etapa→contenido inferida:** no hay hoja de ruta ni documentación previa. Los rótulos `12F`, `12I`, `12K`, `12L`, `12M` y `12N` se deducen de comentarios, nombres de archivos y funcionalidad; no son un hecho documentado. `[PARCIAL]` / `[NO VERIFICADO]`
- Las etapas 4–8 no tienen rótulo `ETAPA` ni test propio en el repo; se clasifican `PARCIAL` por funcionalidad presente, no por evidencia de cierre. `[PARCIAL]`

### 2.2 Tabla

| Etapa | Alcance inferido | Evidencia principal | Estado | Confianza |
|---|---|---|---|---|
| 0 | Base técnica: HTML, importmap, CSS, `package.json` | `index.html`, `package.json`, `src/ui/estilos.css` | PARCIAL | `[VERIFICADO]` código; `[PARCIAL]` sin test |
| 1 | Motor de reglas + mesa 2D base | `src/engine/motor.js`, `src/ui/mesaView.js`; motor cubierto por tests 2/3/10/12A | PARCIAL | `[VERIFICADO]` motor; `[VERIFICADO]` bug 2D; `[PARCIAL]` UI sin tests |
| 2 | IA: decisión, delays, tilt | `src/ai/ia.js`; `test_etapa2.js` (5 OK) | HECHA | `[VERIFICADO]` |
| 3 | Viveza: chamuyos, reputación, memoria | `src/ai/viveza.js`; `test_etapa3.js` (5 OK) | HECHA | `[VERIFICADO]` |
| 4 | Escenarios 2D y diálogos | `src/data/escenarios.js`, `src/dialogs/dialogos.js`, `src/ui/escenariosView.js` | PARCIAL | `[PARCIAL]` sin test/rótulo |
| 5 | Cartas SVG / arte | `src/cards/cartasSvg.js`; cubierto indirectamente por 12J | PARCIAL | `[PARCIAL]` sin test dedicado |
| 6 | Audio y ambientes | `src/audio/audio.js`; sin test de reproducción | PARCIAL | `[PARCIAL]` |
| 7 | Repaso / historial 2D | `src/ui/repasoModal.js`, `src/ui3d/renderHistorialCartas.js`; cubierto indirectamente por 12E | PARCIAL | `[PARCIAL]` |
| 8 | Menú y opciones | `src/ui/menuView.js`, `src/main.js`; sin test | PARCIAL | `[VERIFICADO]` código; `[PARCIAL]` sin test |
| 9 | Arcade, señas y progreso | `src/modes/extensiones.js`; `test_etapa9.js` (3 OK) | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` sin cableado |
| 10 | Práctica, logros, progreso y repaso | `src/modes/practica.js`, `src/modes/logros.js`; `test_etapa10.js` (7 OK) | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` sin cableado |
| 11 | Bodegón y diálogos base | `src/modes/bodegon.js`, `src/dialogs/dialogosBodegon.js`; cubierto por 11C/11D | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` UI no montada |
| 11A | Economía y nivel de cabeza | `src/economy/monedas.js`, `src/effects/nivelCabeza.js`; `test_etapa11a.js` (11 OK) | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` sin cableado |
| 11B | Borrachera y efectos | `src/effects/borrachera.js`; `test_etapa11b.js` (8 OK) | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` sin emisor vivo |
| 11C | Hub del bodegón y variante | `src/modes/bodegon.js`, `src/data/escenariosBodegon.js`; `test_etapa11c.js` (6 OK) | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` UI no montada |
| 11D | Diálogos, audio y logros del bodegón | `src/dialogs/dialogosBodegon.js`, `src/audio/audioBodegon.js`, `src/modes/logros.js`; `test_etapa11.js` (10 OK, rótulo 11D) | HECHA | `[VERIFICADO]` unitario; `[PARCIAL]` integración |
| 12A | Vista 3D híbrida y base Three.js | `src/ui3d/main3d.js`, `escena.js`, `cartas3d.js`; `test_etapa12a.js` (17 OK) | HECHA | `[VERIFICADO]` |
| 12B | Personajes 3D low-poly | `src/ui3d/personajes.js`, `src/data/personajes3d.js`; `test_etapa12b.js` (294 OK) | HECHA | `[VERIFICADO]` |
| 12C | Escenarios 3D y validación | `src/ui3d/escenarios3d.js`, `src/data/escenarios3d.js`; `test_etapa12c.js` (632 OK) | HECHA | `[VERIFICADO]` |
| 12D | Efectos 3D y postproceso | `src/ui3d/efectos3d.js`, `postproceso.js`; `test_etapa12d.js` (40 OK) | HECHA | `[VERIFICADO]` |
| 12E | Cámara, historial, mensajes y ritmo | `src/ui3d/main3d.js`, `mensajes3d.js`, `historialCartas3d.js`; `test_etapa12e.js` (51 OK) | HECHA | `[VERIFICADO]` |
| 12F | Estilo Retro oscuro | `src/ui/manoHud.js`, `src/ui3d/cartas3d.js`, `main3d.js:300`; sin selector de menú; 12J/12G lo tocan indirectamente | PARCIAL | `[VERIFICADO]` código; `[PARCIAL]` no alcanzable desde UI |
| 12G | Corrección de cámara y encuadre | `src/ui3d/camara.js`, `escena.js`; `test_etapa12g.js` (85 OK) | HECHA | `[VERIFICADO]` |
| 12H | Panel aparte “Cartas jugadas” | `src/ui/panelCartas.js`, `panelCartas.css`; `test_etapa12h.js` (32 OK) | HECHA | `[VERIFICADO]` |
| 12I | Cartas completas / sin cortes | `src/ui/manoHud.js` (3 slots, 120×180 / 84×126, hover 14 px + 8%); 12J verifica tamaños | PARCIAL | `[VERIFICADO]` código; `[PARCIAL]` sin test de clipping |
| 12J | Legibilidad de cartas y encuadre | `manoHud.js`, `cartas3d.js`, `camara.js`; `test_etapa12j.js` (60 OK) | HECHA | `[VERIFICADO]` |
| 12K | Globo de la IA anclado | `main3d.js` (`#globo-ia`, `mostrarGlobo`, `actualizarGloboAnclado`), `mensajes3d.js`; 12E cubre cola/duración | PARCIAL | `[VERIFICADO]` código; `[PARCIAL]` sin test de anclaje |
| 12L | Sin evidencia | — | NO HECHA | `[NO VERIFICADO]` |
| 12M | Sin evidencia | — | NO HECHA | `[NO VERIFICADO]` |
| 12N | Sin evidencia | — | NO HECHA | `[NO VERIFICADO]` |
| 13 | QA, CI, lint, e2e | 16 tests Node; sin CI, lint ni e2e | PARCIAL | `[VERIFICADO]` tests; `[PARCIAL]` QA |

### 2.3 Recuento

| Estado | Cantidad | Etapas |
|---|---:|---|
| **HECHAS** | **17** | 2, 3, 9, 10, 11, 11A, 11B, 11C, 11D, 12A, 12B, 12C, 12D, 12E, 12G, 12H, 12J |
| **PARCIALES** | **11** | 0, 1, 4, 5, 6, 7, 8, 12F, 12I, 12K, 13 |
| **NO HECHAS** | **3** | 12L, 12M, 12N |
| **Total** | **31** | — |

> **Lectura importante:** “HECHA” significa núcleo implementado y testeado, no necesariamente disponible para el jugador. Economía, logros, Copa, práctica, bodegón y borrachera tienen tests unitarios, pero no están cableados a la partida real (ver §8).

---

## 3. Reglas del Truco verificadas

### 3.1 Tabla de reglas

| Regla | Implementación | Resultado | Evidencia |
|---|---|---|---|
| Mazo español de 40 cartas, sin 8 ni 9 | `VALORES` en `motor.js:4`, `crearMazo()` | OK | `[VERIFICADO]` código |
| Reparto de 3 cartas por jugador | `repartir()` (`motor.js:144-167`) | OK | `[VERIFICADO]` código + tests |
| Jerarquía 14→1 (1 espada, 1 basto, 7 espada, 7 oro, 3, 2, 1 copa/oro, 12, 11, 10, 7 copa/basto, 6, 5, 4) | `poderCarta()` (`motor.js:34-51`) | OK | `[VERIFICADO]` código + script ad-hoc |
| Pardas: 1ª define la 2ª; 2ª parda gana quien ganó la 1ª; 3ª parda gana el mano | `ganadorRonda()` (`motor.js:91-107`) | OK | `[VERIFICADO]` código + script ad-hoc |
| Truco 2, Retruco 3, Vale Cuatro 4; sin saltos | `puntosTruco()` (`motor.js:264-269`), `jugadasLegales()` | OK | `[VERIFICADO]` código + tests |
| Sólo escala quien no cantó el nivel anterior | `jugadasLegales()` (`motor.js:250-256`) | OK | `[VERIFICADO]` código |
| No quiero Truco / Retruco / Vale Cuatro: cobra el nivel anterior | `aplicarJugada()` (`motor.js:395-410`) | OK | `[VERIFICADO]` código |
| Irse al mazo: el rival cobra el nivel de Truco vigente | `aplicarJugada()` (`motor.js:339-345`) | OK | `[VERIFICADO]` código + script ad-hoc |
| Envido 2; Envido+Envido 4; Real Envido 3; Falta = `objetivo − líder` (mínimo 1) | `valorCantoEnvido()` (`motor.js:271-276`), `calcularPuntosEnvidoAcumulados()` | OK | `[VERIFICADO]` código + script ad-hoc |
| No quiero Envido: 1 en el primero; 2 tras Envido; 4 tras Envido+Envido; 7 tras Envido+Envido+Real; 1/2/3/4/5/7 según historial antes de Falta | `estado.envido.puntosNoQuiero` (`motor.js:364-370`) | OK | `[VERIFICADO]` código + script ad-hoc |
| Tanto de Envido: figuras valen 0; dos cartas del mismo palo suman 20 | `calcularEnvido()` (`motor.js:61-78`) | OK | `[VERIFICADO]` código + tests |
| Empate de Envido: gana el mano | `aplicarJugada()` (`motor.js:416`) | OK | `[VERIFICADO]` código |
| Mano alterna 0, 1, 0, 1, 0 | `repartir()` (`motor.js:149`) | OK | `[VERIFICADO]` script ad-hoc |
| Tope de puntos en `config.objetivo` y `FIN_PARTIDA` | `sumarPuntos()` (`motor.js:113-119`) | OK | `[VERIFICADO]` código + script ad-hoc |
| Flor: 20 + suma de valores; Contraflor 6; Contraflor al Resto = Falta | `calcularFlor()` (`motor.js:86-89`), `aplicarJugada()` (`motor.js:436-454`) | OK | `[VERIFICADO]` código + tests |
| No quiero Flor / Contraflor / Contraflor al Resto: 3 / 4 / 6 | `aplicarJugada()` (`motor.js:450-453`) | OK | `[VERIFICADO]` código |
| **Envido y Flor sólo antes de jugar la 1ª carta** | `esPrimeraBaza()` (`motor.js:170-172`) | **DISTINTA** | `[VERIFICADO]` código + reproducción (ver §3.2) |
| Reglas del menú sin implementar | — | **FALTA: 0** | `[VERIFICADO]` no se encontró otra regla del menú sin código |

### 3.2 Desvío detectado: ventana de Envido/Flor

**Código:**

```js
function esPrimeraBaza(estado) {
  return estado.bazas.length === 0;
}
```

`src/engine/motor.js:170-172`

**Qué pasa:** `estado.bazas` recién recibe un elemento cuando ambos jugadores jugaron su carta de la baza (`resolverBazaSiCompleta()`, `motor.js:290-315`). Por lo tanto, después de que el primer jugador tira su carta y antes de que el segundo tire la suya, `esPrimeraBaza()` sigue devolviendo `true`.

**Reproducción verificada:**

- Jugador 0 juega su primera carta.
- `estado.bazas.length === 0`, `estado.mesa === [1, 0]`, turno del jugador 1.
- `jugadasLegales(estado, 1)` incluye `CANTAR_ENVIDO`, `CANTAR_REAL_ENVIDO` y `CANTAR_FALTA_ENVIDO`.
- Si el jugador 1 tuviera Flor, también podría cantar `CANTAR_FLOR` por la misma función.
- `[VERIFICADO]` con script Node ad-hoc.

**Regla tradicional:** el Envido (y la Flor) se cantan antes de jugar la primera carta. El texto del menú dice “Envido: se canta solo en la 1ª baza” (`menuView.js:115`), lo que es ambiguo, pero el código permite cantar después de la primera carta mientras la baza no se resolvió.

**Impacto:** se puede cantar Envido/Flor en un momento no permitido; un jugador puede jugar una carta fuerte y después cantar Envido con información parcial. `[VERIFICADO]` por código; el impacto en partidas reales no se midió.

**Fix sugerido:** exigir además que no haya cartas en la mesa:

```js
return estado.bazas.length === 0 &&
       estado.mesa[0].length === 0 &&
       estado.mesa[1].length === 0;
```

o trackear explícitamente `primerCartaJugada`. Agregar tests para “Envido después de la primera carta debe ser ilegal” y “Envido después de un Truco antes de jugar sigue siendo legal”.

### 3.3 Otras interacciones no especificadas

- **Flor vs Envido:** el código permite cantar Envido teniendo Flor disponible (`puedeCantarEnvido()` sólo bloquea si la Flor ya fue cantada/resuelta) y también permite cantar Flor después de un Envido resuelto. Se reprodujo que, con una mano de Flor, `jugadasLegales()` ofrece Envido y Flor a la vez. Las variantes del Truco difieren en este punto; **no se clasifica como desvío definitivo**. `[NO VERIFICADO]` / depende de la variante.
- **Envido después de Truco:** el código lo permite y conserva `trucoPrevio` para volver a la apuesta de Truco (`motor.js:355-373`, `428-435`). Es una variante habitual; no se marcó como desvío. `[VERIFICADO]` código.

---

## 4. Ejecución de tests

### 4.1 Resultado global

| Métrica | Resultado |
|---|---:|
| Archivos de test | 16 |
| Assertions OK | **1.266** |
| Assertions FALLO | **0** |
| Archivos con exit 0 | **16 / 16** |
| Runner / CI | No hay |
| Cobertura medida | No hay herramienta de cobertura |

Comando usado: `Get-ChildItem tests -Filter *.js | ForEach-Object { node $_.FullName }`. `[VERIFICADO]`

### 4.2 Detalle por archivo

| Archivo | Etapa | OK | FALLO | Exit |
|---|---|---:|---:|---:|
| `tests/test_etapa2.js` | 2 | 5 | 0 | 0 |
| `tests/test_etapa3.js` | 3 | 5 | 0 | 0 |
| `tests/test_etapa9.js` | 9 | 3 | 0 | 0 |
| `tests/test_etapa10.js` | 10 | 7 | 0 | 0 |
| `tests/test_etapa11.js` | 11D | 10 | 0 | 0 |
| `tests/test_etapa11a.js` | 11A | 11 | 0 | 0 |
| `tests/test_etapa11b.js` | 11B | 8 | 0 | 0 |
| `tests/test_etapa11c.js` | 11C | 6 | 0 | 0 |
| `tests/test_etapa12a.js` | 12A | 17 | 0 | 0 |
| `tests/test_etapa12b.js` | 12B | 294 | 0 | 0 |
| `tests/test_etapa12c.js` | 12C | 632 | 0 | 0 |
| `tests/test_etapa12d.js` | 12D | 40 | 0 | 0 |
| `tests/test_etapa12e.js` | 12E | 51 | 0 | 0 |
| `tests/test_etapa12g.js` | 12G | 85 | 0 | 0 |
| `tests/test_etapa12h.js` | 12H | 32 | 0 | 0 |
| `tests/test_etapa12j.js` | 12J | 60 | 0 | 0 |
| **Total** | — | **1.266** | **0** | **16/16** |

### 4.3 Áreas sin tests

- **UI 2D y routing:** `src/main.js`, `src/ui/menuView.js`, `src/ui/mesaView.js`, `src/ui/cartasView.js`, `src/ui/escenariosView.js`, `src/ui/barra.js`, `src/ui/bodegonHub.js`, `src/ui/borracheraOverlay.js`. `[VERIFICADO]` por ausencia de imports en `tests/` y por el bug de §8.
- **Audio real:** `src/audio/audio.js` y `src/audio/audioBodegon.js`; sólo se testea `frecuenciaFiltroNivel()`, no reproducción ni Web Audio. `[VERIFICADO]`
- **Integración/e2e:** economía, logros, Copa, bodegón, borrachera y bus de eventos; no hay test que recorra menú → partida → recompensa → bodegón. `[VERIFICADO]`
- **3D real:** los tests usan un “mini THREE” mock; no hay renderer WebGL, FPS, context loss ni prueba en navegador. `[VERIFICADO]`
- **12F, 12I, 12K:** sin test dedicado; 12L, 12M y 12N sin evidencia; 13 sin CI/lint/e2e. `[VERIFICADO]` / `[NO VERIFICADO]`
- **Persistencia:** no hay `localStorage` ni `sessionStorage`; no se testea guardado. `[VERIFICADO]`
- **Accesibilidad:** 12C verifica contraste; no hay prueba con lector de pantalla ni navegación real por teclado. `[PARCIAL]`

---

## 5. Inventario de datos

> Todas las tablas de esta sección se obtuvieron importando los módulos con Node y recorriendo los arrays exportados. Salvo aclaración, cada fila es `[VERIFICADO]`.

### 5.1 Rivales (14)

**Identidad, estilo y habilidad:**

| ID | Categoría | Dif. | Escenario | Estilo | Habilidad | Frases* |
|---|---|---:|---|---|---|---:|
| `san_martin` | Próceres | 5 | `cordillera` | Estratega calculador | Cruce de los Andes | 12 |
| `sarmiento` | Próceres | 4 | `escuela` | Ofensivo directo | Pluma Brava | 10 |
| `guemes` | Próceres | 4 | `salta` | Emboscada en el envido | Gauchos Infernales | 11 |
| `messi` | Deportistas | 5 | `lusail` | Precisión quirúrgica | Zurda Mágica | 10 |
| `dibu` | Deportistas | 4 | `arco` | Intimidación pura | Mirá que te como | 10 |
| `maradona` | Deportistas | 5 | `napoles` | Caos genial | La Mano de Dios | 10 |
| `momo` | Streamers | 2 | `setup_momo` | Historiador de stream | Dato Histórico | 10 |
| `spreen` | Streamers | 4 | `minecraft` | Speedrun agresivo | Speedrun | 10 |
| `davoo` | Streamers | 3 | `bombonera` | Analista futbolero | Análisis Táctico | 10 |
| `pinarello` | YouTubers | 3 | `cine` | Narrador equilibrado | Así nomás | 10 |
| `dross` | YouTubers | 4 | `estudio_oscuro` | Suspenso psicológico | Perturbador | 10 |
| `pombero` | Mitos | 3 | `monte` | Acecho del monte | Silbido del Monte | 10 |
| `luz_mala` | Mitos | 4 | `pampa_nocturna` | Espejismo nocturno | Encandilar | 10 |
| `lobizon` | Mitos | 4 | `luna_llena` | Furia lunar | Luna Llena | 27 |

\* Conteo aproximado de cadenas entre comillas relevadas en `src/dialogs/dialogos.js`; total ≈ **160**. El campo `dialogos` de los 14 objetos en `src/data/rivales.js` está vacío (`{}`); los textos reales viven en `dialogos.js`. `[VERIFICADO]`

**Parámetros:**

| ID | Agr. | Mentira Env. | Mentira Truco | Acepta Truco | Irse al mazo | Impredec. | Lectura | Percep. | Ingenuidad | Tilt | Cons. malas |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `san_martin` | 0,35 | 0,10 | 0,15 | 0,55 | 0,35 | 0,15 | 0,90 | 0,90 | 0,10 | 0,10 | Sí |
| `sarmiento` | 0,90 | 0,40 | 0,50 | 0,65 | 0,25 | 0,40 | 0,50 | 0,50 | 0,20 | 0,70 | — |
| `guemes` | 0,50 | 0,90 | 0,50 | 0,55 | 0,35 | 0,55 | 0,60 | 0,60 | 0,30 | 0,50 | — |
| `messi` | 0,40 | 0,20 | 0,30 | 0,60 | 0,30 | 0,15 | 0,95 | 0,85 | 0,15 | 0,10 | — |
| `dibu` | 0,85 | 0,70 | 0,70 | 0,70 | 0,20 | 0,50 | 0,40 | 0,50 | 0,40 | 0,60 | — |
| `maradona` | 0,80 | 0,70 | 0,60 | 0,75 | 0,15 | 0,90 | 0,50 | 0,40 | 0,50 | 0,90 | — |
| `momo` | 0,40 | 0,30 | 0,30 | 0,50 | 0,40 | 0,35 | 0,40 | 0,50 | 0,70 | 0,30 | — |
| `spreen` | 0,95 | 0,50 | 0,70 | 0,75 | 0,15 | 0,55 | 0,30 | 0,30 | 0,25 | 0,60 | — |
| `davoo` | 0,60 | 0,40 | 0,40 | 0,55 | 0,35 | 0,40 | 0,70 | 0,70 | 0,40 | 0,50 | — |
| `pinarello` | 0,50 | 0,50 | 0,50 | 0,50 | 0,35 | 0,45 | 0,60 | 0,60 | 0,50 | 0,30 | — |
| `dross` | 0,50 | 0,40 | 0,60 | 0,55 | 0,30 | 0,45 | 0,70 | 0,80 | 0,30 | 0,20 | — |
| `pombero` | 0,50 | 0,60 | 0,50 | 0,50 | 0,35 | 0,55 | 0,60 | 0,70 | 0,30 | 0,40 | — |
| `luz_mala` | 0,60 | 0,80 | 0,60 | 0,55 | 0,30 | 0,60 | 0,50 | 0,60 | 0,35 | 0,50 | — |
| `lobizon` | 0,50 | 0,40 | 0,50 | 0,65 | 0,25 | 0,50 | 0,50 | 0,50 | 0,50 | 0,80 | — |

- 13 rivales usan `delayMin: 600`, `delayMax: 1400`; `spreen` usa `200–400 ms`, coherente con su habilidad “Speedrun”. `[VERIFICADO]`
- Sólo `san_martin` define `conservadorEnMalas: true`. `[VERIFICADO]`
- `lobizon` declara en su habilidad “Agresividad 0.95 cuando alguien llega a 25 puntos”; el valor base de `agresividad` es 0.50. `[VERIFICADO]`

### 5.2 Escenarios (15)

| ID | Nombre | Ambiente | Props 3D | Partículas 3D | Variantes |
|---|---|---|---:|---|---:|
| `bodegon` | Bodegón Porteño | `bodegon_murmullo` | 7 | polvo ×90 | 14 |
| `cordillera` | Cordillera de los Andes | `viento_andino` | 4 | nieve ×420 | 0 |
| `escuela` | Salón del Cabildo | `salon_vela` | 5 | chispas ×100 | 0 |
| `salta` | Quebrada Salteña | `fogon_norte` | 4 | brasas ×140 | 0 |
| `lusail` | Estadio de Noche | `estadio_noche` | 7 | flashes ×110 | 0 |
| `arco` | Arco en Penales | `penales_tension` | 6 | flashes ×130 | 0 |
| `napoles` | Potrero Barrial | `potrero_tarde` | 5 | polvo ×160 | 0 |
| `setup_momo` | Estudio de Streaming | `stream_hum` | 8 | leds ×80 | 0 |
| `minecraft` | Cuarto Gamer RGB | `gamer_rgb` | 7 | rgb ×95 | 0 |
| `bombonera` | Vestuario y Palco | `vestuario` | 7 | polvo ×80 | 0 |
| `cine` | Set de YouTube | `set_aro` | 7 | flashes ×70 | 0 |
| `estudio_oscuro` | Cuarto Oscuro | `velas_suspenso` | 5 | niebla ×120 | 0 |
| `monte` | Monte Nocturno | `monte_grillos` | 4 | luciérnagas ×110 | 0 |
| `pampa_nocturna` | Campo Abierto de Noche | `campo_viento` | 4 | estrellas ×120 | 0 |
| `luna_llena` | Rancho en Luna Llena | `luna_aullido` | 5 | niebla ×160 | 0 |

- Los 15 escenarios 2D y los 15 3D comparten los mismos IDs. `[VERIFICADO]`
- Los 15 escenarios 3D tienen 3 luces cada uno y animaciones de ambiente. `[VERIFICADO]`
- `validarEscenarios3d()` devuelve `{ ok: true, errores: [], total: 15 }`; `validarLegibilidadEscenarios()` devuelve `{ ok: true, errores: [] }`. `[VERIFICADO]`
- Las 14 variantes de bodegón corresponden a los 14 rivales; el detalle está en `src/data/escenariosBodegon.js`. `[VERIFICADO]`
- Hay 14 personajes 3D, uno por rival, con paleta, cuerpo, animaciones, accesorios y `tell`. `[VERIFICADO]`

### 5.3 Logros (16)

| ID | Nombre | Condición declarada |
|---|---|---|
| `caza_mentiras` | Cazador de Mentiras | Descubrir 3 mentiras en una partida |
| `ganar_con_4` | Milagro del 4 | Ganar una ronda cerrando con un 4 |
| `sin_mentir` | Palabra Santa | Ganar una partida sin que te descubran mintiendo |
| `copa_streamers` | Rey del Chat | Vencer Streamers en la Copa |
| `copa_youtubers` | Tendencia #1 | Vencer YouTubers en la Copa |
| `copa_deportistas` | Campeón del Mundo | Vencer Deportistas en la Copa |
| `copa_proceres` | Padre de la Patria | Vencer Próceres en la Copa |
| `copa_mitos` | Leyenda Criolla | Vencer Mitos en la Copa |
| `falta_envido` | A Todo o Nada | Ganar una Falta Envido |
| `multiverso` | Viajero del Multiverso | Ganar en al menos 5 escenarios distintos |
| `primer_trago` | Primer trago | Pedir la primera bebida en la barra |
| `mozo_vip` | Mozo VIP | Gastar 100 monedas en la barra |
| `sobrio_de_ley` | Sobrio de ley | Ganar una partida sin pedir bebida con alcohol |
| `cabeza_fria` | Cabeza fría | Ganar una partida en nivel 5 o más |
| `se_la_banca` | Se la banca | Llegar a nivel 8 y ganar la ronda siguiente |
| `abstemio` | Abstemio | Ganar 3 partidas seguidas en modo sin alcohol |

- `desbloquearLogro(progreso, id)` es idempotente y valida que el ID exista. `[VERIFICADO]`
- Los logros están testeados a nivel unitario, pero **no hay UI ni integración** que los desbloquee en la partida real. `[VERIFICADO]`

### 5.4 Bebidas (12) y borrachera

| ID | Nombre | Precio | Alcohol | Pega | Baja |
|---|---|---:|---|---:|---:|
| `cerveza` | Cerveza tirada | 6 | Sí | 1 | 0 |
| `vino` | Vino tinto de la casa | 6 | Sí | 1 | 0 |
| `vermu` | Vermú con soda | 7 | Sí | 1 | 0 |
| `clerico` | Clericó | 8 | Sí | 1 | 0 |
| `fernet` | Fernet con coca | 9 | Sí | 2 | 0 |
| `amargo` | Amargo con pomelo | 10 | Sí | 2 | 0 |
| `cana` | Caña con ruda | 12 | Sí | 3 | 0 |
| `agua` | Agua | 1 | No | 0 | 1 |
| `soda` | Soda de sifón | 2 | No | 0 | 1 |
| `cafe` | Café | 3 | No | 0 | 2 |
| `limonada` | Limonada | 3 | No | 0 | 0 |
| `mate_cocido` | Mate cocido | 2 | No | 0 | 1 |

**Niveles de borrachera:**

| Nivel | Nombre | Efectos principales |
|---:|---|---|
| 0 | Sobrio | Sin tinte, sin blur, sin temporizador |
| 1–2 | Alegre | Tinte cálido, viñeta, bonus de chamuyo +10% |
| 3–4 | Entonado | Balanceo de cartas 1°, oscilación 0,25°, chamuyo arrastrado leve |
| 5–6 | Pasado | Doble visión 3 px, blur 1 px, hipo, temporizador 14 s / 10 s, oscilación 0,6° |
| 7–8 | Hecho pelota | Doble visión 5 px, blur 2 px, hipo, temporizador 7 s / 5 s, balanceo 2°, oscilación 1,2°, chamuyo ilegible, café gratis; a nivel 8 se cierra el bodegón |

- `prefers-reduced-motion` desactiva balanceo, oscilación y doble visión. `[VERIFICADO]`
- `efectosTiempo: false` deja el temporizador en 0. `[VERIFICADO]`
- `pedirBebida()`: máximo 1 por ronda, sólo entre rondas, control de 18+, modo sin alcohol, saldo, tope 8 y cierre del bodegón. `[VERIFICADO]`
- `avanzarRondaNivel()` baja un nivel cada 2 rondas sin pedir y emite `nivel_cabeza_cambiado`. `[VERIFICADO]`
- `arrastrarTextoChamuyo()`: nivel <3 deja el texto; 3–6 quita `d`, `s` final y duplica `o`; 7+ reemplaza vocales por `~` y corta a 18 caracteres. `[VERIFICADO]`

### 5.5 Desbloqueables y Copa

| Categoría | Reverso | Paño |
|---|---|---|
| Streamers | RGB Gamer | Neoprene LED |
| YouTubers | Aro de Luz | Terciopelo Oscuro |
| Deportistas | Celeste y Blanca | Césped Lusail |
| Próceres | Granaderos | Manta de Campamento |
| Mitos | Fosforescente | Musgo Nocturno |

- Escalera de Copa: `Streamers → YouTubers → Deportistas → Próceres → Mitos`. `[VERIFICADO]`
- `crearProgreso()` devuelve `categoriasVencidas: []`, `reversoActivo: 'Clásico'`, `panoActivo: 'Bodegón'`. `[VERIFICADO]`
- `exportarProgreso()` / `importarProgreso()` usan base64; `exportarProgresoConMonedas()` agrega `version: 2`, `saldo` y `logrosPagados`; el importador acepta códigos viejos. `[VERIFICADO]`
- **No hay persistencia automática** (`localStorage`/`sessionStorage`) ni UI de exportar/importar. `[VERIFICADO]`
- El modo Copa del menú se guarda en `config.modo`, pero `mesaView` y `main3d` lo ignoran; `main3d` sólo lo usa para inferir estilo retro si el string contiene `"retro"`, y los valores del menú son `"clasico"`/`"copa"`. `[VERIFICADO]`

### 5.6 Bus de eventos

`src/events.js` implementa un bus síncrono con `Map<string, Set<fn>>`; no hay wildcard, async ni aislamiento de errores. Si un listener lanza, los siguientes no se ejecutan. `[VERIFICADO]`

**Eventos clave:**

| Evento | Emisor | Receptor | Estado |
|---|---|---|---|
| `motor:reparto` | `motor.js:166` | `panelCartas`, `historialCartas3d`, `efectos3d` | OK |
| `motor:jugada` | `motor.js:469` | `audio.js:167` | OK (sólo audio) |
| `carta_jugada` | `main3d.js:618` | `panelCartas`, `historialCartas3d` | OK |
| `baza_resuelta` | `main3d.js:632` | `panelCartas`, `historialCartas3d` | OK |
| `ronda_terminada` | `main3d.js:567` | `panelCartas`, `historialCartas3d`, `efectos3d`, `bodegon` | PARCIAL: el bodegón no está montado |
| `partida_nueva` | `main3d.js:502`, `:783` | `panelCartas` | OK para el panel; **la economía escucha `partida:nueva`** |
| `partida:nueva` | — | `economy/monedas.js:113` | **SIN EMISOR** |
| `partida_terminada` | — | `modes/bodegon.js:52` | **SIN EMISOR** |
| `nivel_cabeza_cambiado` | `effects/nivelCabeza.js:23`, `:58` (módulo muerto) | `borrachera.js`, `efectos3d.js` | **SIN EMISOR VIVO** |
| `bebida_pedida` | `effects/nivelCabeza.js:56` (módulo muerto) | `audioBodegon.js:91` | **SIN EMISOR VIVO** |
| `copa:categoria_ganada` | — | `economy/monedas.js:112`, `modes/bodegon.js:58` | **SIN EMISOR** |
| `logro:desbloqueado` | — | `economy/monedas.js:111` | **SIN EMISOR** |
| `gano_monedas` | — | `efectos3d.js:533` | **SIN EMISOR** |
| `monedas_cambiadas` | `economy/monedas.js:32`, `:39`, `:46` | `main3d.js:322`, `audioBodegon.js:87`, `efectos3d.js:532` | OK sólo si se llama a la economía; no se llama |
| `monedas3d` | `efectos3d.js:258` | — | **SIN RECEPTOR** |
| `bodegon_cerrado` | `nivelCabeza.js:35`, `:61` | — | **SIN RECEPTOR** |
| `borrachera3d`, `borrachera_temporizador_tick`, `borrachera_temporizador_vence`, `destello_dorado` | `efectos3d.js` | — | **SIN RECEPTOR** |

**Pares desparejados (nombre distinto):**

- `cacharMentira` (listener) vs. `cachar_mentira` (emisor).
- `azotar_carta` (listener) vs. `efecto_azotar` / `carta_azotada` (emisores).
- `nieve` y `rafaga_nieve` (listeners) vs. `nieve_rafaga` (emisor).
- `luz_mala_parpadeo` (listener) vs. `luz_mala_pulso` (emisor).
- `lobizon_aullido` (listener) vs. `lobizon_aullar` (emisor).
- `luna_lobizon` (listener) vs. `luna_activada` (emisor).
- `mentira_detectada` y `mintiendo` (listeners) sin emisor.
- `ronda_nueva` (listener) sin emisor; `panelCartas` usa `motor:reparto` como fallback.

**Impacto:** la economía nunca reinicia contadores, el bodegón nunca aparece al terminar una partida, los logros/Copa nunca pagan monedas, la borrachera nunca se dispara desde la partida real y varios efectos visuales 3D quedan sin evento. `[VERIFICADO]` por mapeo de emisores/receptores.

---

## 6. Arquitectura

### 6.1 Motor puro

- `src/engine/motor.js` sólo importa `../events.js`; no importa DOM, Three.js, audio, economía ni UI. `[VERIFICADO]`
- `nuevaPartida()` sanitiza `objetivo` (`15` o `30`) y `flor` (`Boolean`). `[VERIFICADO]`
- `aplicarJugada()` clona el estado con `JSON.parse(JSON.stringify(...))`, valida contra `jugadasLegales()` y lanza `Error` si la jugada es ilegal. `[VERIFICADO]`
- El motor emite `motor:reparto` y `motor:jugada`; no depende de suscriptores. `[VERIFICADO]`
- Las reglas están centralizadas en `motor.js`; no hay una copia en IA/UI. `[VERIFICADO]`

### 6.2 IA y UI derivan de `jugadasLegales`

- `src/ai/ia.js` importa `jugadasLegales`, `poderCarta`, `calcularEnvido` y `FASES`; `decidirJugada()` elige entre las jugadas legales. `[VERIFICADO]`
- `src/ui/mesaView.js` construye los botones contextuales desde `legalesJ0 = jugadasLegales(estado, 0)` y ejecuta con `aplicarJugada()`; la IA usa `decidirJugada()`. `[VERIFICADO]`
- `src/ui3d/main3d.js` usa `jugadasLegales` en 5 puntos (`:305`, `:310`, `:514`, `:705`, `:1070`); el HUD de mano valida índice legal antes de jugar. `[VERIFICADO]`
- `MOTOR_3D` reexporta `nuevaPartida`, `repartir`, `jugadasLegales`, `aplicarJugada` y `FASES` para los tests; es la misma implementación, no una copia. `[VERIFICADO]`
- `src/ui3d/cartas3d.js` no importa el motor; es capa visual. `[VERIFICADO]` (también lo verifica `test_etapa12j.js`).
- `src/modes/practica.js` usa `jugadasLegales()` y `calcularEnvido()`; no reimplementa reglas. `[VERIFICADO]`

### 6.3 Duplicaciones y acoplamientos

| Tipo | Archivos | Observación |
|---|---|---|
| Datos 2D/3D en paralelo | `data/escenarios.js` (15) y `data/escenarios3d.js` (15) | Mismos IDs; hay que mantenerlos sincronizados a mano. `[VERIFICADO]` |
| Dos renderers de cartas | `cards/cartasSvg.js` (vivo) y `cards/cartasProvisorias.js` (sin imports) | `cartasProvisorias.js` es código muerto. `[VERIFICADO]` |
| Dos capas de “cartas jugadas” | `ui/panelCartas.js` (12H) y `ui3d/historialCartas3d.js` + `ui/repasoModal.js` (12E) | Ambos se suscriben a `carta_jugada`, `baza_resuelta` y `ronda_terminada`, y mantienen estado paralelo. `[VERIFICADO]` |
| Bloques duplicados en la mesa 2D | `ui/mesaView.js:267-281` y `:314-328` | Copia del bloque de `ejecutarAccion()` dentro de `render()`; usa `quien`/`jugada` fuera de alcance. `[VERIFICADO]` |
| Diálogos vacíos vs. reales | `data/rivales.js` (`dialogos: {}`) y `dialogs/dialogos.js` | El campo de `rivales.js` no se usa; los textos están centralizados en `dialogos.js`. `[VERIFICADO]` |
| Orquestador 3D grande | `ui3d/main3d.js` (1.161 líneas) | Importa motor, IA, audio, economía, diálogos, panel, historial, HUD, cámara y efectos. `[VERIFICADO]` |
| Cadena de módulos muertos | `modes/logros.js`, `modes/extensiones.js`, `modes/practica.js`, `ui/barra.js`, `ui/bodegonHub.js`, `effects/nivelCabeza.js` | Sólo tests o sólo módulos no montados. `[VERIFICADO]` |
| Bus sin aislamiento | `events.js:14-20` | Un listener que lanza corta la cadena de los siguientes. `[VERIFICADO]` |

### 6.4 Archivos >400 líneas

Ver §1.4. Los de mayor riesgo de mantenimiento son `main3d.js` (1.161), `escenarios3d.js` (1.177), `personajes.js` (896) y `escenarios3d.js` de UI (852). `[VERIFICADO]`

---

## 7. Opciones y configuración

### 7.1 Defaults de la partida

| Opción | Valores | Default | Dónde se aplica |
|---|---|---|---|
| Rival | 14 IDs | `san_martin` | `main.js:9`, `menuView.js` |
| Puntos | 15 / 30 | 30 | `main.js:10`, `menuView.js:48-51`; `nuevaPartida()` fuerza 15 o 30 |
| Flor | on/off | off | `main.js:11`, `menuView.js:55`; `nuevaPartida()` |
| Sonido | on/off | on | `main.js:12`, `menuView.js:59`; `mesaView`/`main3d` |
| Modo | `clasico` / `copa` | `clasico` | `main.js:13`, `menuView.js:63-66`; **Copa no implementada** |
| Vista | 2D / 3D | 2D | `main.js:14`, `menuView.js:70-73` |
| Calidad 3D | `alta` / `media` / `baja` | `media` si `<640 px`, si no `alta` | `main.js:15`, `menuView.js:77-81`; `normalizarCalidad()` |
| Ritmo | `lento` / `normal` / `rapido` | `normal` | `menuView.js:85-89`, `main3d.js:170`; **sólo 3D** |
| Texto grande | on/off | off | `menuView.js:93`, `main3d.js:171`; **sólo 3D** |
| Arcade | — | deshabilitado | `menuView.js:95-98` (“próximamente”) |
| Práctica | — | deshabilitado | `menuView.js:99-102` (“próximamente”) |

- `nuevaPartida({ objetivo })` sólo acepta 15; cualquier otro valor cae en 30 (`motor.js:122`). `[VERIFICADO]`
- `normalizarCalidad()` devuelve `alta` para cualquier valor desconocido (`escena.js:60-62`). `[VERIFICADO]`
- `normalizarRitmo()` devuelve `normal` para cualquier valor desconocido (`ritmo3d.js:12-14`). `[VERIFICADO]`
- No hay persistencia de opciones: al recargar se vuelve a los defaults de `main.js`. `[VERIFICADO]` (no hay `localStorage`).

### 7.2 Opciones dentro de la mesa 3D

| Control | Función |
|---|---|
| `#btn-silencio` | Alterna sonido |
| `#btn-log-toggle` | Muestra/oculta historial de ronda |
| `#btn-cartas-toggle` | Muestra/oculta panel “Cartas jugadas” (12H) |
| `#btn-texto-grande` | Alterna `texto-grande` |
| `#opt-ritmo` | Cambia ritmo en caliente |
| `#opt-camara-preset` | `equilibrada` / `cercana` / `cenital` |
| `#opt-calidad-3d` | `alta` / `media` / `baja` |
| `#btn-vista2d` | Vuelve a 2D |
| `#btn-reiniciar` | Reinicia partida |
| `#btn-cambiar-rival` | Vuelve al menú |
| `#camara-debug` | Tecla `C` o `?debug=1`; sliders pitch/altura/distancia/FOV y “Copiar valores” |

- La mesa 2D sólo usa `sonido`, `objetivo`, `flor` y `rivalId`; `ritmo`, `textoGrande`, `calidad3d` y `modo` no tienen efecto en 2D. `[VERIFICADO]`
- El modo Copa se guarda, pero no cambia el flujo de la partida. `[VERIFICADO]`

---

## 8. Problemas conocidos priorizados

| ID | Prioridad | Problema | Evidencia | Impacto | Tag |
|---|---|---|---|---|---|
| P0-1 | **Crítica** | `ReferenceError` al clickear “Revancha” o usar un chamuyo en la vista 2D | `src/ui/mesaView.js:267-281` y `:314-328`: `quien` y `jugada` sólo existen en `ejecutarAccion()` (`:143`), no en el callback de `render()` | La vista 2D es la default; Revancha rompe y el chamuyo lanza excepción al usarse | `[VERIFICADO]` por alcance estático; comportamiento en navegador no ejecutado |
| P0-2 | **Crítica** | Economía, logros, Copa, práctica, bodegón y borrachera no están cableados a la partida real | `modes/logros.js`, `modes/extensiones.js`, `modes/practica.js` sólo son importados por tests; `ui/barra.js` y `ui/bodegonHub.js` no tienen importadores; `modes/bodegon.js` sólo es importado por esos dos; `effects/nivelCabeza.js` sólo por `ui/barra.js`; `main3d` importa `crearEconomia` pero no llama a `registrarPremioPartida`/`registrarVivezaMonedas`/`conectarEconomiaBus` | Funciones implementadas y testeadas, pero invisibles/inalcanzables para el jugador | `[VERIFICADO]` por grafo de imports/grep |
| P0-3 | **Crítica** | El bus de eventos no cierra el circuito de economía/logros/borrachera | `partida_nueva` vs. `partida:nueva`; `partida_terminada`, `copa:categoria_ganada`, `logro:desbloqueado` y `gano_monedas` sin emisor; `nivel_cabeza_cambiado` sólo lo emite el módulo muerto `nivelCabeza.js` | Contadores que no reinician, recompensas que no se pagan, bodegón que no aparece, borrachera que no se dispara | `[VERIFICADO]` por mapeo emisor/receptor |
| P0-4 | **Crítica** | Envido/Flor se pueden cantar después de jugar la primera carta mientras la baza no se resolvió | `esPrimeraBaza()` en `motor.js:170-172` usa sólo `estado.bazas.length === 0`; reproducido con `jugadasLegales()` tras la primera carta | Se permite un canto fuera de la ventana tradicional; puede dar ventaja informativa | `[VERIFICADO]` código + script |
| P1-1 | Alta | Fuga de listener `keydown` y estado global al desmontar la vista 3D | `main3d.js:905` agrega `window.addEventListener('keydown', onKey)`; `desmontar()` (`:1119-1153`) no lo remueve; `window._repasoUltimaRonda` (`:774`) no se limpia | Al remontar la escena se acumulan listeners y queda un closure con estado viejo | `[VERIFICADO]` por código |
| P1-2 | Alta | No hay persistencia de progreso, monedas, logros ni opciones | No hay `localStorage`/`sessionStorage`; `exportarProgreso*`/`importarProgreso*` existen pero no tienen UI | Todo se pierde al recargar; la economía no puede acumular entre sesiones | `[VERIFICADO]` |
| P1-3 | Alta | Copa, Arcade y Práctica no funcionan como se ofrece en el menú | `config.modo` se guarda pero `mesaView`/`main3d` lo ignoran; `main3d.js:300` sólo busca `"retro"`; Arcade/Práctica están `disabled` | El menú promete modos que no existen; Copa no tiene flujo de categorías | `[VERIFICADO]` |
| P1-4 | Alta | La UI 2D y el routing no tienen tests | No hay tests para `main.js`, `menuView.js`, `mesaView.js`, `barra.js`, `bodegonHub.js`; P0-1 es un ejemplo de regresión no detectada | Los flujos más visibles para el jugador quedan sin red de seguridad | `[VERIFICADO]` |
| P1-5 | Alta | `rivales.js` tiene `dialogos: {}` en los 14 rivales | `src/data/rivales.js`; los textos reales están en `src/dialogs/dialogos.js` | Dato vacío/confuso; riesgo de que una UI futura no encuentre diálogos | `[VERIFICADO]` |
| P1-6 | Alta | 12L, 12M y 12N no tienen evidencia; 13 no tiene CI/lint/e2e | `git log` sólo llega a 12J; no hay archivos/rótulos 12L/M/N; 16 tests sin runner | El cierre de la hoja de ruta no es verificable; QA manual | `[VERIFICADO]` ausencia; `[NO VERIFICADO]` alcance |
| P2-1 | Media | 11 archivos superan 400 líneas; `main3d.js` y `escenarios3d.js` superan 1.100 | §1.4 | Dificulta revisión, tests y cambios | `[VERIFICADO]` |
| P2-2 | Media | Código muerto o sólo testeado | `cartasProvisorias.js` sin imports; `ui/barra.js`, `ui/bodegonHub.js` sin importadores; cadena `nivelCabeza.js` sin uso real; `modes/logros/extensiones/practica` sólo tests | Mantenimiento engañoso; parece integrado pero no lo está | `[VERIFICADO]` |
| P2-3 | Media | Duplicación de la capa “cartas jugadas” | `ui/panelCartas.js` vs. `ui3d/historialCartas3d.js` + `renderHistorialCartas.js`; ambos escuchan los mismos eventos | Dos fuentes de verdad y doble costo de mantenimiento | `[VERIFICADO]` |
| P2-4 | Media | `emit()` no aísla errores de listeners | `events.js:14-20` | Un listener que lanza impide que los siguientes reciban el evento | `[VERIFICADO]` |

---

## 9. Rendimiento y compatibilidad

### 9.1 Rendimiento

- **Sin build:** el navegador carga módulos ES nativos y Three.js desde CDN; no hay árbol de dependencias local. `[VERIFICADO]`
- **3D con calidades:** `alta` (pixelRatio 2, sombras 2048, textura 384), `media` (1,5 / 1024 / 288), `baja` (1 / sin sombras / 192). `[VERIFICADO]`
- **Móvil:** `main.js` elige `media` si `window.innerWidth < 640`; el HUD de mano usa 84×126. `[VERIFICADO]`
- **Memoria:** hay registro de recursos y `dispose()` en escena/cartas/personajes; los tests 12A/12B/12C/12D verifican liberación con un mock. `[VERIFICADO]` en tests; `[PARCIAL]` en WebGL real.
- **FPS / GPU real:** no hay benchmark ni prueba en dispositivo; no se midió el costo de postproceso, partículas o sombras. `[NO VERIFICADO]`
- **Clonado de estado:** `aplicarJugada()` clona con JSON en cada jugada; con 3 cartas es trivial, pero no se midió en partidas largas. `[PARCIAL]`
- **Fuga conocida:** el listener de `keydown` de la vista 3D no se remueve (P1-1); puede acumular trabajo en remontajes. `[VERIFICADO]`

### 9.2 Compatibilidad

- **Requisitos:** navegador moderno con ES modules, `importmap`, WebGL y Web Audio. No hay transpilación ni polyfills. `[VERIFICADO]`
- **Fallback 3D → 2D:** `main3d.js` captura errores de inicio y llama `onFallback`; `main.js` cambia `render3d` a `false` y muestra un aviso. `[VERIFICADO]`
- **CDNs:** Tailwind, Google Fonts y Three.js son dependencias de red; sin conexión la app no se ve/carga correctamente. `[VERIFICADO]` dependencia; impacto exacto `[PARCIAL]`.
- **Audio:** Web Audio requiere gesto del usuario; `desbloquearAudio()` se llama desde la UI. No hay archivos de audio externos. `[VERIFICADO]`
- **Accesibilidad:** hay `aria-label`, roles, foco, teclado y `prefers-reduced-motion`; 12C verifica contraste AA en cartas/botones. No hay auditoría con lector de pantalla ni prueba real de teclado. `[PARCIAL]`
- **Navegadores probados:** ninguno de forma automatizada; los tests corren en Node con mocks. `[NO VERIFICADO]`

---

## 10. Desvíos y decisiones

| Tema | Situación | Tag |
|---|---|---|
| Correspondencia de etapas | No hay hoja de ruta ni docs; 12F/12I/12K/12L/12M/12N se infieren de comentarios/funcionalidad | `[PARCIAL]` / `[NO VERIFICADO]` |
| Etapas 4–8 | No tienen rótulo `ETAPA` ni test propio; se clasifican por funcionalidad presente | `[PARCIAL]` |
| Envido/Flor después de la primera carta | `esPrimeraBaza()` usa sólo `bazas.length === 0`; desvío confirmado | `[VERIFICADO]` |
| `rivales.js` con `dialogos: {}` | Los textos reales están en `dialogos.js`; el campo vacío es redundante | `[VERIFICADO]` |
| `renderFosforos` resta 15 en partidas a 30 | Es una convención de visualización (“Buenas/Malas”), no un bug del motor | `[VERIFICADO]` |
| `partida_nueva` vs. `partida:nueva` | Es un bug de integración, no una decisión | `[VERIFICADO]` |
| Modo Copa | Se guarda en `config.modo`, pero no se implementa el flujo; `main3d` sólo busca `"retro"` en el string | `[VERIFICADO]` |
| 12F/12I/12K | Código presente, pero sin selector de menú/test dedicado; 12F no es alcanzable desde la UI | `[PARCIAL]` |
| 12L/12M/12N | Sin evidencia en repo | `[NO VERIFICADO]` |
| Sin `docs/` previo | No había documentación de estado; este archivo es el primero | `[VERIFICADO]` |
| `package.json` mínimo | Sólo `"type":"module"`; no hay scripts ni dependencias | `[VERIFICADO]` |
| Tests standalone | No hay runner, CI, lint ni e2e; cada test se ejecuta con `node` | `[VERIFICADO]` |
| Sin persistencia | No hay `localStorage`/`sessionStorage`; el progreso vive en memoria | `[VERIFICADO]` |
| `cartasProvisorias.js` | Sin importadores; código muerto | `[VERIFICADO]` |

---

## 11. Próximos pasos (máximo 10)

| # | Acción | Riesgo | Esfuerzo | Referencia |
|---:|---|---|---|---|
| 1 | Corregir el `ReferenceError` de `mesaView.js`: eliminar los bloques duplicados de Revancha/chamuyo o mover la lógica a `ejecutarAccion()`; agregar un test de regresión | Bajo | Bajo | P0-1 |
| 2 | Cerrar el circuito de eventos/economía: emitir `partida_terminada`, `gano_monedas`, `logro:desbloqueado` y `copa:categoria_ganada`; unificar `partida_nueva`/`partida:nueva`; llamar `conectarEconomiaBus()`, `registrarPremioPartida()` y `registrarVivezaMonedas()` | Medio | Medio | P0-2, P0-3 |
| 3 | Montar bodegón/barra/borrachera entre rondas: `renderBodegonHub`, `renderBarraRapida`, `avanzarRondaNivel`, `pedirBebida`, y emitir `nivel_cabeza_cambiado` desde la partida real | Medio | Alto | P0-2, P0-3 |
| 4 | Corregir la ventana de Envido/Flor en `esPrimeraBaza()` y agregar tests “después de la primera carta es ilegal” / “antes de jugar sigue siendo legal” | Medio | Bajo | P0-4 |
| 5 | Remover el listener `keydown` en `desmontar()` y limpiar `window._repasoUltimaRonda`; agregar test de remount | Bajo | Bajo | P1-1 |
| 6 | Agregar CI y smoke tests 2D: GitHub Actions con los 16 tests + ESLint; Playwright para menú → 2D → jugar → Revancha y fallback 3D → 2D | Bajo | Medio | P1-4, 13 |
| 7 | Cablear el selector Toon/Retro desde el menú (`estiloCarta`) y sumar tests de 12F; agregar test de clipping de 12I y de anclaje de 12K | Bajo | Medio | 12F, 12I, 12K |
| 8 | Implementar Copa o quitar/deshabilitar la opción del menú; mantener Arcade/Práctica deshabilitados hasta tener flujo | Medio | Alto | P1-3 |
| 9 | Persistir economía/progreso/logros con `localStorage` versionado, reutilizando `exportarProgresoConMonedas()`/`importarProgresoConMonedas()` | Medio | Medio | P1-2 |
| 10 | Definir alcance de 12L/12M/12N y 13; dividir `main3d.js`, `escenarios3d.js`, `personajes.js` y `cartas3d.js` en módulos más chicos | Medio | Alto | P1-6, P2-1 |

---

## Cierre

- **Tests:** 16 archivos, **1.266 OK**, **0 FALLO**, 16/16 exit 0. `[VERIFICADO]`
- **Etapas:** **17 HECHAS**, **11 PARCIALES**, **3 NO HECHAS** (12L, 12M, 12N), sobre 31 filas.
- **Estado real para el jugador:** el núcleo 2D/3D y las reglas funcionan; la economía, los logros, la Copa, la práctica, el bodegón y la borrachera están implementados y testeados, pero **no cableados**. La vista 2D default tiene un `ReferenceError` en Revancha/chamuyo.
- **Prioridad inmediata:** P0-1 (bug 2D), P0-2/P0-3 (integración de economía/eventos), P0-4 (ventana de Envido/Flor).
