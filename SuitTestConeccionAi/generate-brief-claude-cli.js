// Misma demo que generate-brief-claude.js pero vía el CLI de Claude Code
// (suscripción del usuario) en vez de la API de pago — ver claude-cli.js.
// --json-schema fuerza salida válida: no hace falta parsear texto libre.
const { runClaudeCli } = require('./claude-cli');

const SYSTEM_PROMPT = `Eres un Director de Marketing experto. Genera campos faltantes de un Brief de Marketing.

# REGLAS
- Nunca sobrescribas datos del cliente (campos ya presentes en "existente").
- Cada campo inferido lleva confianza: "A" (cliente), "B" (inferido con fuente), "C" (creativo).
- Si no puedes generar un campo, escribe "[PENDIENTE - razón]".
- Idioma: español (México).

# CAMPOS A GENERAR
vendes (producto/servicio, uno solo) | audiencia (demografía+geo+psicografía+poder adquisitivo, una frase densa) |
dolor (3-5 dolores reales, lenguaje del cliente) | PBP (Promesa+Beneficio+Prueba, prueba real de categoría) |
lograr (uno: Ventas|Leads|Awareness|Contenido) | vivir (plataforma(s) + justificación) |
PM (precio,margen formato 0000.00,00% o rango de mercado si falta) | objecion (4-6, primera persona) |
competidores (directos + referentes) | tono (de marca) | PS (prueba social, o [PENDIENTE]) |
RLP (restricciones legales: regulador + políticas de plataformas + disclosure IA) |
slogan (si no hay cliente, propone) | oferta (qué incluye + garantía + facilidad) |
descripcion (del producto/servicio) | cta (hook + copy alineado a "lograr") |
tipografia (par display+texto coherente con el tono)`;

const CAMPO_FIELDS = ['vendes', 'audiencia', 'dolor', 'PBP', 'lograr', 'vivir', 'PM', 'objecion',
    'competidores', 'tono', 'PS', 'RLP', 'slogan', 'oferta', 'descripcion', 'cta', 'tipografia'];

const BRIEF_SCHEMA = {
    type: 'object',
    properties: {
        campos: {
            type: 'object',
            properties: Object.fromEntries(CAMPO_FIELDS.map(f => [f, {
                type: 'object',
                properties: { valor: { type: 'string' }, confianza: { type: 'string', enum: ['A', 'B', 'C'] } },
                required: ['valor', 'confianza']
            }])),
            required: CAMPO_FIELDS
        }
    },
    required: ['campos']
};

const EMPRESA_EJEMPLO = {
    nombre: 'Café Altura',
    taxonomia: { industria: 'Alimentos y Bebidas', nicho: 'Café de especialidad', especializacion: 'Tostado artesanal en pequeños lotes' },
    existente: { descripcion: 'Café de especialidad tostado en Oaxaca, venta por suscripción mensual' }
};

function buildUserContent(empresa) {
    return `# TAXONOMÍA (ya resuelta)
${JSON.stringify(empresa.taxonomia, null, 2)}

# DATOS EXISTENTES DEL CLIENTE (no sobrescribir)
${JSON.stringify(empresa.existente, null, 2)}

# EMPRESA
${empresa.nombre}

Genera el JSON completo de "campos" siguiendo el formato de salida indicado.`;
}

async function generateBriefWithClaudeCli(empresa = EMPRESA_EJEMPLO) {
    const result = await runClaudeCli(buildUserContent(empresa), {
        systemPrompt: SYSTEM_PROMPT,
        jsonSchema: BRIEF_SCHEMA
    });
    if (!result.structured_output) throw new Error(`Sin structured_output — raw result: ${result.result}`);
    return { brief: result.structured_output, costUsd: result.total_cost_usd, model: Object.keys(result.modelUsage || {})[0] };
}

if (require.main === module) {
    (async () => {
        console.log(`=== Generando Brief para "${EMPRESA_EJEMPLO.nombre}" vía CLI de Claude (suscripción) ===\n`);
        const start = Date.now();
        try {
            const { brief, costUsd, model } = await generateBriefWithClaudeCli();
            const ms = Date.now() - start;
            const campos = brief.campos || {};
            console.log(`✅ Brief generado en ${ms}ms (modelo: ${model}, costo equivalente: $${costUsd} — cubierto por suscripción) — ${Object.keys(campos).length} campos\n`);
            for (const [campo, { valor, confianza }] of Object.entries(campos)) {
                console.log(`  [${confianza}] ${campo}: ${valor}`);
            }
        } catch (e) {
            console.log(`❌ Falló: ${e.message}`);
        }
    })();
}

module.exports = { generateBriefWithClaudeCli, EMPRESA_EJEMPLO };
