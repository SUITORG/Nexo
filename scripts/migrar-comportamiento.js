// Migra los gates de features de tipo_negocio al 3er segmento canónico.
// Formato viejo:  "Alimentos,si_galeria"                  (keyword dentro del head)
// Formato nuevo:  "Alimentos y Hospitalidad,ALIMENTOS,si_galeria"  (comportamiento = seg 2)
//                 ",ALIMENTOS,si_galeria"                 (sin industria, solo gate)
// No rompe nada: los consumidores usan .includes() sobre el string completo.
// Uso:
//   node scripts/migrar-comportamiento.js           (migra)
//   node scripts/migrar-comportamiento.js --dry     (solo preview, no escribe)
const fs = require('fs');
const path = require('path');

const GAS = 'https://script.google.com/macros/s/AKfycbzlkAI09chbtmf3VX5jKA9N4-6Ka2pcc6P65YqCXHn9amzACDCjuJBpFm2A8tPFyDwrsA/exec';
const COMP_SET = ['MARCA PERSONAL', 'SEGUROS', 'FINANZAS', 'SERVICIOS', 'ALIMENTOS', 'COMIDA', 'RESTAURANTE', 'FOOD', 'SNACK'];
const CANON = { 'MARCA PERSONAL': 'MARCA PERSONAL', 'SEGUROS': 'SEGUROS', 'FINANZAS': 'FINANZAS', 'SERVICIOS': 'SERVICIOS', 'ALIMENTOS': 'ALIMENTOS', 'COMIDA': 'ALIMENTOS', 'RESTAURANTE': 'ALIMENTOS', 'FOOD': 'ALIMENTOS', 'SNACK': 'ALIMENTOS' };
// Si el head es EXACTAMENTE la keyword → se reemplaza por su industria de catálogo
// (preserva el seed de industria del brief, be-010 split(',')[0])
const IND_POR_COMP = {
    'ALIMENTOS': 'Alimentos y Hospitalidad',
    'MARCA PERSONAL': 'Servicios Profesionales',
    'SEGUROS': 'Servicios Profesionales',
    'FINANZAS': 'Servicios Profesionales',
    'SERVICIOS': 'Servicios Profesionales'
};
const DRY = process.argv.includes('--dry');

function parseTipo(raw) {
    const parts = String(raw || '').split(',').map(s => s.trim());
    let gal = '';
    const last = (parts[parts.length - 1] || '').toLowerCase();
    if (last === 'si_galeria' || last === 'no_galeria') { gal = last; parts.pop(); }
    const up = (parts[parts.length - 1] || '').toUpperCase();
    if (parts.length >= 2 && ['MARCA PERSONAL', 'SERVICIOS', 'SEGUROS', 'FINANZAS', 'ALIMENTOS'].includes(up)) {
        return { ind: parts.slice(0, -1).join(','), comp: up, gal };
    }
    return { ind: parts.join(','), comp: '', gal };
}

function detectarComp(head) {
    const up = head.toUpperCase();
    for (const kw of COMP_SET) if (up.includes(kw)) return CANON[kw];
    return '';
}

async function main() {
    const r = await fetch(`${GAS}?action=getAll`);
    const j = await r.json();
    const rows = (j.Config_Empresas || j.data || []).filter(x => x && x.id_empresa);
    console.log(`Filas leídas: ${rows.length}${DRY ? ' [DRY RUN]' : ''}`);

    const cambios = [];
    for (const row of rows) {
        const raw = String(row.tipo_negocio || '');
        const { ind, comp, gal } = parseTipo(raw);
        if (comp) continue; // ya migrado
        const compDetectado = detectarComp(ind);
        if (!compDetectado) continue;
        // Si el head es EXACTAMENTE la keyword → se limpia (va solo al seg de comportamiento)
        const indLimpia = ind.toUpperCase() === compDetectado ? (IND_POR_COMP[compDetectado] || '') : ind;
        const segs = [indLimpia, compDetectado];
        if (gal) segs.push(gal);
        const nuevo = segs.join(',');
        cambios.push({ id: row.id_empresa, antes: raw, despues: nuevo });
    }

    if (cambios.length === 0) { console.log('Nada que migrar.'); return; }
    for (const c of cambios) console.log(`  ${c.id}: "${c.antes}" → "${c.despues}"`);

    const ts = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
    const bakDir = path.join(__dirname, 'backup');
    fs.mkdirSync(bakDir, { recursive: true });
    const bak = path.join(bakDir, `tipo-negocio-${ts}.json`);
    fs.writeFileSync(bak, JSON.stringify(cambios, null, 2));
    console.log(`Backup: ${bak}`);
    if (DRY) { console.log('DRY RUN — no se escribió nada.'); return; }

    let ok = 0, fail = 0;
    for (const c of cambios) {
        try {
            const w = await fetch(GAS, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'updateRow', table: 'Config_Empresas', matchField: 'id_empresa', matchValue: c.id, updates: { tipo_negocio: c.despues } })
            });
            const res = await w.json();
            if (res && (res.success || res.ok)) { ok++; console.log(`  ✅ ${c.id}`); }
            else { fail++; console.log(`  ⚠️ ${c.id}: ${JSON.stringify(res).slice(0, 120)}`); }
        } catch (e) { fail++; console.log(`  ❌ ${c.id}: ${e.message}`); }
        await new Promise(s => setTimeout(s, 350)); // corte amable con GAS
    }
    console.log(`Listo: ${ok} migradas, ${fail} fallos.`);
}

main().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
