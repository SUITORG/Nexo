---
name: wan2gp
description: Drive Wan2GP (WanGP) — generador local de video/imagen/audio de GPU-poor (Wan 2.1/2.2, LTX-2, Hunyuan, Flux, Qwen) — desde opencode. Úsala cuando el usuario diga "genera video wan", "wan2gp", "wan gp", "vídeo con wan", "ltx video", "genera clip", "genera video IA local", o pida crear/configurar/arrancar Wan2GP, un notebook Colab/Kaggle para Wan2GP, o conectar opencode a Wan2GP vía MCP/headless CLI. Cubre: rutas de ejecución (nube vs local), modelo según VRAM, MCP server, batch headless, y prompt tips.
---

# wan2gp

Wan2GP (también llamado **WanGP**) es un "super app" open-source de DeepBeepMeep para generar video, imagen, audio y TTS con modelos abiertos, optimizado para GPU con poca VRAM (desde 6 GB). Fuente única: `https://github.com/deepbeepmeep/Wan2GP`.

**Regla de hardware primero:** antes de instalar o arrancar, verifica la GPU real. Si es una iGPU integrada AMD (no dedicada), el backend local casi nunca vale la pena — usa la nube.

```bash
# Windows: gfx target de la iGPU/GPU AMD
clinfo | findstr gfx
# NVIDIA
nvidia-smi
```

- GPU **NVIDIA dedicada** (RTX 20xx+) → local OK, mejor experiencia.
- GPU **AMD dedicada RDNA2/3/3.5/4** (`gfx10xx`–`gfx12xx`) → local OK vía ROCm Windows (TheRock). Python 3.12.
- **iGPU AMD** (`gfx90c`, Vega, u otras fuera de la matriz) → **no local**. Va en la nube (Colab/Kaggle gratis, RunPod de pago).

## Ruta de ejecución (decide esto primero)

| Situación | Ruta |
|---|---|
| GPU NVIDIA/AMD dedicada decente | Local: clone + `scripts/install.bat` (auto) o venv manual |
| iGPU AMD / sin GPU dedicada | **Nube**: Colab (T4 gratis) o RunPod (calidad real) |
| Solo probar la UI rápido | Colab gratis, modelo FastWan 480p |
| Calidad 1080p / clips largos | RunPod (A40 / RTX 5090) |

### Nube en 3 clics
- **Colab**: `https://colab.research.google.com/github/Square-Zero-Labs/Wan2GP-on-Colab/blob/main/wan2gp-google-colab.ipynb` — Runtime → GPU T4. Modelo `Wan 2.2 TextImage2Video 5B FastWan` a **480p**.
- **Kaggle**: `https://kaggle.com/kernels/welcome?src=https://github.com/Square-Zero-Labs/Wan2GP-on-Kaggle/blob/main/wan2gp-kaggle.ipynb` — verifica teléfono, Internet ON, GPU T4.
- **RunPod**: `https://github.com/ArpitKhurana-ai/wan2gp-template` — CUDA 12.8, modelos grandes.

Notebook Colab pre-configurado (persistencia en Drive ON) incluido con esta skill:
`references/wan2gp-colab.ipynb` → súbelo a Colab o guárdalo en un repo y ábrelo por URL.

## Modelo según VRAM (guía rápida)

| VRAM | Modelo recomendado | Notas |
|---|---|---|
| ~6–8 GB | Wan 2.1 **1.3B**, LTX mini | 480p, clips cortos |
| ~12–16 GB (T4 Colab) | **Wan 2.2 TextImage2Video 5B FastWan** | 480p, ~5s |
| ~24 GB | Wan 2.2 14B, LTX-2.5 | 720p |
| ~48 GB (RunPod A40/5090) | Hunyuan Video, LTX-2.5, MiniMax H3 | 1080p, clips largos |

Regla: empieza **siempre** en 480p y sube resolución solo si la primera generación no falla por memoria.

## Uso profesional desde opencode

### 1. MCP server — opencode controla Wan2GP (lo "pro")
Wan2GP expone MCP server nativo (API v2.1). Arranca Wan2GP sin UI y opencode lo usa como backend de generación:

```bash
# stdio (un solo proceso)
python wgp.py --mcp --mcp-transport stdio

# o en red (para instancia nube remota)
python wgp.py --mcp --mcp-transport streamable-http --mcp-port 8000 --profile 4 --attention sdpa
```

Luego registra el server MCP en `opencode.json` del proyecto. Tools disponibles: validar settings, gestionar workspaces, inspeccionar imágenes/videos/3D, transferir archivos, encolar generaciones. La actividad del agente se ve en la UI Gradio si también levantas la web (`--mcp-webui`).

Flags útiles del MCP: `--mcp-api-version {1,2,2.1}` (default 2.1), `--mcp-async` (permite `wait=false`), `--mcp-allow-read-file-system` (lee paths arbitrarios del server, off por defecto).

### 2. Headless CLI — batch sin UI
```bash
python wgp.py --process my_queue.zip --dry-run          # validar sin generar
python wgp.py --process my_queue.zip --output-dir ./renders --verbose 2
```
Creas la cola en la web → botón "Save Queue" (`.zip`) o "Export Settings" (`.json`) → la procesas por CLI. Exit codes: `0` OK, `1` error, `130` interrumpido.

### 3. Inverso — opencode como LLM de Wan2GP (Deepy)
Wan2GP puede usar OpenCode como su motor LLM para Deepy y Prompt Enhancer (docs/REMOTE_LLMS.md). Instala OpenCode fuera de Wan2GP, autentica providers (`/connect`), luego en Wan2GP: `Configuration → Prompt Enhancer/Deepy LLM Engine` → **OpenCode**, URL `http://127.0.0.1:4096`. Deepy arranca `opencode serve` solo. Requiere **Deepy Prime**.

## Perfiles de rendimiento (memoria)

| Perfil | Comportamiento | Cuándo |
|---|---|---|
| 1 | Modelo entero en VRAM, todo en RAM reservada | Máxima velocidad, mucha VRAM |
| 2 | Modelos en RAM, se envían por partes a GPU | Modelos más grandes que tu VRAM |
| 4 (default) | Main models en RAM, por partes a GPU | **Más versátil** — empieza aquí |
| 5 | Casi nada en RAM, todo por partes | Failsafe, poca RAM/VRAM |

Atención: `--attention sdpa` (default, compatible) → `sage` (~30% más rápido, requiere Triton) → `sage2` (~40%, requiere RTX 30xx+). En AMD/iGPU usa `sdpa`.

## Prompt tips

- Wan entiende lenguaje natural y tiene **Prompt Enhancer** por modelo (mejora el prompt automáticamente). Actívalo para mejores resultados.
- Controla duración con comandos tipo `[\duration=5s]`.
- Imágenes como prompt: adjunta imagen de inicio/fin/control para img2video o estructura.
- Para VACE (control de video) y LoRA, ver `docs/VACE.md` y `docs/LORAS.md` upstream.

## Docs upstream clave
- `docs/INSTALLATION.md` — NVIDIA; `docs/AMD-INSTALLATION.md` — AMD ROCm Windows
- `docs/CLI.md` — todos los flags, MCP, headless
- `docs/REMOTE_LLMS.md` — OpenCode/Claude/Codex como motor LLM
- `docs/GETTING_STARTED.md`, `docs/MODELS.md`, `docs/PROMPTS.md`

## Gotchas
- Colab free = T4 15GB → solo FastWan 5B 480p. Modelos grandes necesitan RunColab Pro o RunPod.
- En iGPU AMD `gfx90c` el wheel ROCm existe pero **no está sanity-tested**; no instales local sin GPU dedicada RDNA2+.
- `--share` en Colab crea un link público temporal; cierra la celda para matar el server.
- La cola/outputs viven en la UI; el CLI procesa `.zip` guardados, no la cola en vivo.
