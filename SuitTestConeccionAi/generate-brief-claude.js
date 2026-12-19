// Demo: generar un Brief completo usando SOLO Claude (Anthropic directo),
// sin tocar la app real ni Google Sheets/GAS — empresa de ejemplo fija.
// Mismo prompt/formato que scripts/brief-generate.js (buildBriefGeneratorPrompt),
// copiado aquí para que este proyecto quede autocontenido.

const SYSTEM_PROMPT = `Eres un Director de Marketing experto. Genera campos faltantes de un Brief de Marketing de 20 campos.

# REGLAS
- Responde EXCLUSIVAMENTE con JSON válido, sin texto extra.
- Nunca sobrescribas datos del cliente (campos ya presentes en "existente").
- Campos vacíos/vacíos se generan; campos con valor se respetan.
- Cada campo inferido lleva confianza: "A" (cliente), "B" (inferido con fuente), "C" (creativo).
- Si no puedes generar un campo, escribe "[PENDIENTE - razón]".
- Idioma: español (México).

# CAMPOS DEL BRIEF (orden fijo)
1. industria - De catálogo Supabase (ya resuelto en taxonomia.industria)
2. nicho - De catálogo Supabase (ya resuelto en taxonomia.nicho)
3. especializacion - De catálogo Supabase (ya resuelto en taxonomia.especializacion)
4. vendes - Producto(s) o Servicio. UNO solo.
5. audiencia - Demografía + geografía + psicografía + poder adquisitivo, en una frase densa.
6. dolor - 3-5 dolores reales del cliente ideal, en su lenguaje.
7. PBP - Promesa + Beneficio + Prueba. Prueba: evidencia de categoría, jamás inventes testimonios.
8. lograr - Uno solo: Ventas | Leads | Awareness | Contenido.
9. vivir - Plataforma(s) con justificación de 1 línea.
10. LAPVTFU - 7 posiciones: logo,avatar,fotoPersonal,videos,testimonios,fotos,ugc. Vacías = [PENDIENTE].
11. PM - Precio,margen. Formato: 0000.00,00%. Si falta: sugiere rango de mercado (confianza C).
12. objecion - 4-6 objeciones en primera persona del avatar.
13. competidores - Competidores directos y referentes/inspiración.
14. tono - Tono de marca (profesional, cercano, divertido, directo, premium, etc.)
15. PS - Prueba social. Si no hay: [PENDIENTE - Prueba social].
16. RLP - Restricciones legales: regulador + políticas de plataformas + disclosure IA.
17. slogan - Si existe en cliente, copiar. Si no, propone 3 opciones (confianza C).
18. oferta - Si existe en cliente, copiar. Si no, arma oferta: qué incluye + garantía + facilidad.
19. cta - Hook + copy alineado a #8. Ventas=imperativo; Leads=bajo riesgo; Awareness=curiosidad; Contenido=suscripción.
20. tipografia - Par display+texto coherente con #14. Catálogo: moderna/audaz/elegante/amigable/corporativa.

# FORMATO DE SALIDA
{
  "campos": {
    "vendes": { "valor": "...", "confianza": "A|B|C" },
    "audiencia": { "valor": "...", "confianza": "B" },
    "dolor": { "valor": "...", "confianza": "B" },
    "PBP": { "valor": "...", "confianza": "B|C" },
    "lograr": { "valor": "...", "confianza": "A" },
    "vivir": { "valor": "...", "confianza": "B" },
    "PM": { "valor": "...", "confianza": "C" },
    "objecion": { "valor": "...", "confianza": "B" },
    "competidores": { "valor": "...", "confianza": "B" },
    "tono": { "valor": "...", "confianza": "C" },
    "PS": { "valor": "...", "confianza": "A|B" },
    "RLP": { "valor": "...", "confianza": "B" },
    "slogan": { "valor": "...", "confianza": "A|C" },
    "oferta": { "valor": "...", "confianza": "C" },
    "descripcion": { "valor": "...", "confianza": "A" },
    "cta": { "valor": "...", "confianza": "C" },
    "tipografia": { "valor": "...", "confianza": "C" }
  }
}`;

// Empresa de ejemplo fija (no viene de Sheets/GAS) — solo para ver el vector funcionar.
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

async function generateBriefWithClaude(empresa = EMPRESA_EJEMPLO) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY no configurada en el entorno del sistema');
    const model = process.env.CLAUDE_MODEL || 'claude-sonnet-5';

    const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
            model,
            max_tokens: 4096,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: buildUserContent(empresa) }]
        }),
        signal: AbortSignal.timeout(60000)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message || `HTTP ${res.status}`);

    const text = json.content?.[0]?.text || '';
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error(`Claude no devolvió JSON reconocible: ${text.slice(0, 200)}`);

    return JSON.parse(text.slice(start, end + 1));
}

if (require.main === module) {
    (async () => {
        console.log(`=== Generando Brief para "${EMPRESA_EJEMPLO.nombre}" usando SOLO Claude ===\n`);
        const start = Date.now();
        try {
            const brief = await generateBriefWithClaude();
            const ms = Date.now() - start;
            const campos = brief.campos || {};
            console.log(`✅ Brief generado en ${ms}ms — ${Object.keys(campos).length} campos\n`);
            for (const [campo, { valor, confianza }] of Object.entries(campos)) {
                console.log(`  [${confianza}] ${campo}: ${valor}`);
            }
        } catch (e) {
            console.log(`❌ Falló: ${e.message}`);
        }
    })();
}

module.exports = { generateBriefWithClaude, EMPRESA_EJEMPLO };
