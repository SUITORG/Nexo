// Actualiza SuitBoard/data/crypto-risk.json desde GoPlus, RugCheck y DexScreener.
// Reglas: mínimo 2 fuentes de seguridad, comparar contradicciones y verificar nombre + mint.
// Ejecutar manualmente cuando cambie el watchlist o quieras refrescar señales.
const https = require('https');
const fs = require('fs');

const TOKENS = {
  JUP: { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', name: 'Jupiter' },
  RAY: { mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', name: 'Raydium' },
  JTO: { mint: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL', name: 'Jito' },
  BONK: { mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', name: 'Bonk' },
  ORCA: { mint: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE', name: 'Orca' },
  PYTH: { mint: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU8zFqFqW6Gd4Y1D', name: 'Pyth Network' },
  WIF: { mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', name: 'dogwifhat' },
  RENDER: { mint: 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof', name: 'Render' }
};
const BRIEFS = {
  JUP: {
    what: 'Agregador de intercambios de Solana.',
    earns: 'Comisiones por operaciones y productos del ecosistema.',
    token: 'Gobernanza y recompensas de Jupiter.',
    takeaway: 'Agregador grande; el token no es una acción.'
  },
  RAY: {
    what: 'DEX y creador de mercado automatizado en Solana.',
    earns: 'Comisiones de trading que pagan los usuarios.',
    token: 'Gobernanza y staking en Raydium.',
    takeaway: 'Depende del volumen y de la liquidez.'
  },
  JTO: {
    what: 'Protocolo de staking líquido y MEV en Solana.',
    earns: 'Comisiones de staking y MEV.',
    token: 'Gobernanza de Jito; no es el saldo de staking.',
    takeaway: 'No confundas el token con el staking.'
  },
  BONK: {
    what: 'Memecoin de la comunidad de Solana.',
    earns: 'No tiene un modelo de ingresos claro.',
    token: 'Comunidad, propinas y recompensas.',
    takeaway: 'Es una memecoin; depende del sentimiento.'
  },
  ORCA: {
    what: 'DEX de liquidez concentrada en Solana.',
    earns: 'Comisiones de trading.',
    token: 'Gobernanza e incentivos de Orca.',
    takeaway: 'Revisa liquidez y concentración de holders.'
  },
  PYTH: {
    what: 'Red de oráculos de precios.',
    earns: 'Servicios de datos y oráculos; modelo no comprobable con estas fuentes.',
    token: 'Gobernanza y staking.',
    takeaway: 'Depende de la adopción de sus datos.'
  },
  WIF: {
    what: 'Memecoin de Solana.',
    earns: 'No tiene ingresos; depende de la comunidad.',
    token: 'Cultura y comunidad.',
    takeaway: 'Memecoin: riesgo alto y precio volátil.'
  },
  RENDER: {
    what: 'Red descentralizada de renderizado con GPU.',
    earns: 'Pagos por trabajos de renderizado.',
    token: 'Pago por servicios y gobernanza.',
    takeaway: 'Depende de la demanda de GPU.'
  }
};


function get(url, timeout = 20000) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'SuitBoard-Risk/1.0', 'Accept': 'application/json' } }, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve({ code: res.statusCode, body }));
    });
    req.on('error', (err) => resolve({ code: 'ERR', body: err.message }));
    req.setTimeout(timeout, () => { req.destroy(); resolve({ code: 'TIMEOUT', body: '' }); });
  });
}
function json(result) {
  try { return JSON.parse(result.body); } catch (e) { return null; }
}
function active(field) { return !!(field && String(field.status) === '1'); }
function num(value) { const n = Number(value); return Number.isFinite(n) ? n : null; }
function shortAddr(addr) { return typeof addr === 'string' && addr.length > 10 ? addr.slice(0, 4) + '…' + addr.slice(-4) : null; }
function usd(value) { return '$' + Math.round(value).toLocaleString('en-US'); }
function normName(value) {
  return String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}
function namesMatch(expected, actual) {
  const e = normName(expected);
  const a = normName(actual);
  return !!e && !!a && (a === e || a.includes(e) || e.includes(a));
}
function liquidityBand(value) {
  if (value === null) return null;
  return value < 10000 ? 'low' : value < 50000 ? 'mid' : 'ok';
}

const NATIVE_ANSWERS = {
  canSell: { state: 'na', text: 'No aplica: activo nativo sin contrato.' },
  contract: { state: 'na', text: 'No aplica: no hay contrato de token.' },
  holders: { state: 'na', text: 'No aplica al detector de tokens.' },
  liquidity: { state: 'na', text: 'No aplica al detector de tokens.' },
  behind: { state: 'na', text: 'Activo nativo; no hay creador de contrato.' }
};

const NATIVE_BRIEF = {
  what: 'Activo nativo de la red.',
  earns: 'No aplica: no es un token con contrato.',
  token: 'No aplica: no hay contrato de token.',
  takeaway: 'No hay ficha de token para este activo.'
};
const NATIVE_VERIFICATION = {
  name: { state: 'na', short: 'No aplica', text: 'Activo nativo sin nombre de token.' },
  address: { state: 'na', short: 'No aplica', text: 'Activo nativo sin contrato.' },
  sources: { state: 'na', short: 'No aplica', text: 'No hay fuentes de token.' },
  contradictions: []
};

(async () => {
  const tokens = {};
  tokens.BTC = { level: 'na', color: '#94a3b8', label: 'Nativo · no aplica', short: 'Activo nativo; el detector es para tokens con contrato.', answers: NATIVE_ANSWERS, verification: NATIVE_VERIFICATION, brief: NATIVE_BRIEF };
  tokens.SOL = { level: 'na', color: '#94a3b8', label: 'Nativo · no aplica', short: 'Activo nativo; el detector es para tokens con contrato.', answers: NATIVE_ANSWERS, verification: NATIVE_VERIFICATION, brief: NATIVE_BRIEF };

  for (const [symbol, meta] of Object.entries(TOKENS)) {
    try {
      const [gpRes, rugRes, dexRes] = await Promise.all([
        get('https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=' + encodeURIComponent(meta.mint)),
        get('https://api.rugcheck.xyz/v1/tokens/' + encodeURIComponent(meta.mint) + '/report'),
        get('https://api.dexscreener.com/latest/dex/tokens/' + encodeURIComponent(meta.mint))
      ]);
      const gpDoc = json(gpRes);
      const gp = gpDoc && gpDoc.result && gpDoc.result[meta.mint];
      const rugDoc = json(rugRes);
      const rug = rugDoc && !rugDoc.error && rugDoc.mint ? rugDoc : null;
      const dex = json(dexRes);
      const reasons = [];
      const contradictions = [];
      let level = 'green';
      let top10 = null;
      let holderCount = null;
      let feeRate = null;
      let gpTop10 = null;
      let rugTop10 = null;
      let dexLiquidity = null;
      let rugLiquidity = null;
      const authorities = [];
      let sellState = 'unknown';
      let sellText = 'No comprobable: falta GoPlus';

      function bump(next) {
        const rank = { green: 0, amber: 1, red: 2 };
        if (rank[next] > rank[level]) level = next;
      }
      function add(next, text) { bump(next); reasons.push(text); }
      function recordContradiction(text) {
        if (!contradictions.includes(text)) {
          contradictions.push(text);
          add('amber', 'Contradicción: ' + text);
        }
      }

      if (!gp && !rug) add('amber', 'No comprobable: faltan fuentes de seguridad');
      if (rug && rug.rugged) add('red', 'Rugcheck marca el token como rugged');
      if (rug && Array.isArray(rug.risks)) {
        rug.risks.forEach((risk) => {
          const name = String(risk && risk.name || '').toLowerCase();
          if (/honeypot|scam|rugged/.test(name)) add('red', 'Riesgo: ' + risk.name);
          else if (/freeze|mint authority|mutable metadata|low liquidity|top 10|holder/.test(name)) add('amber', 'Riesgo: ' + risk.name);
        });
      }

      if (gp) {
        if (active(gp.freezable)) { authorities.push('congelar cuentas'); add('red', 'El contrato puede congelar cuentas'); }
        if (active(gp.mintable)) { authorities.push('acuñar tokens'); add('amber', 'El contrato puede acuñar más tokens'); }
        if (active(gp.closable)) { authorities.push('cerrar contrato'); add('amber', 'El contrato puede cerrarse'); }
        if (active(gp.balance_mutable_authority)) { authorities.push('modificar balances'); add('amber', 'El balance puede modificarse'); }
        if (active(gp.metadata_mutable)) { authorities.push('actualizar metadata'); add('amber', 'La metadata puede modificarse'); }
        if (String(gp.non_transferable) === '1') add('red', 'El token no se puede transferir');

        gpTop10 = (gp.holders || []).slice(0, 10).reduce((sum, h) => {
          const p = num(h.percent);
          return sum + (p === null ? 0 : p * 100);
        }, 0);
        holderCount = num(gp.holder_count);

        const fee = gp.transfer_fee || {};
        feeRate = num(fee.fee_rate || fee.transfer_fee || 0);
        if (feeRate !== null && feeRate > 0) {
          if (feeRate > 0.30) add('red', 'Impuesto de venta ' + (feeRate * 100).toFixed(0) + '%');
          else if (feeRate > 0.10) add('amber', 'Impuesto de venta ' + (feeRate * 100).toFixed(0) + '%');
        }
      } else {
        add('amber', 'No comprobable: falta GoPlus');
      }

      if (rug && Array.isArray(rug.topHolders)) {
        rugTop10 = rug.topHolders.slice(0, 10).reduce((sum, h) => sum + (num(h.pct) || 0), 0);
      }
      if (!gp && rug) {
        if (rug.token && rug.token.mintAuthority) authorities.push('acuñar tokens');
        if (rug.token && rug.token.freezeAuthority) authorities.push('congelar cuentas');
        if (rug.tokenMeta && rug.tokenMeta.updateAuthority) authorities.push('actualizar metadata');
        if (holderCount === null) holderCount = num(rug.totalHolders);
      }
      top10 = gpTop10 !== null ? gpTop10 : rugTop10;
      if (top10 !== null) {
        if (top10 > 50) add('red', 'Top 10 concentra ' + top10.toFixed(1) + '%');
        else if (top10 > 20) add('amber', 'Top 10 concentra ' + top10.toFixed(1) + '%');
      }
      if (!rug) add('amber', 'No comprobable: falta RugCheck');

      if (dex && Array.isArray(dex.pairs)) {
        dexLiquidity = dex.pairs.reduce((sum, pair) => sum + (num(pair.liquidity && pair.liquidity.usd) || 0), 0);
      }
      rugLiquidity = rug ? num(rug.totalMarketLiquidity) : null;
      const liquidity = dexLiquidity !== null ? dexLiquidity : rugLiquidity;
      if (liquidity !== null) {
        if (liquidity < 10000) add('red', 'Liquidez real baja: ' + Math.round(liquidity) + ' USD');
        else if (liquidity < 50000) add('amber', 'Liquidez real moderada: ' + Math.round(liquidity) + ' USD');
      } else {
        add('amber', 'No comprobable: falta liquidez');
      }

      const rugMint = rug && typeof rug.mint === 'string' ? rug.mint : null;
      const rugAddressOk = !!rug && (!rugMint || rugMint === meta.mint);
      const addressMismatch = !!rugMint && rugMint !== meta.mint;
      const dexPairs = dex && Array.isArray(dex.pairs) ? dex.pairs : [];
      const matchingPairs = dexPairs.filter((pair) => pair && (
        (pair.baseToken && pair.baseToken.address === meta.mint) ||
        (pair.quoteToken && pair.quoteToken.address === meta.mint)
      ));
      const dexTokenInfo = matchingPairs.map((pair) => {
        if (pair.baseToken && pair.baseToken.address === meta.mint) return pair.baseToken;
        if (pair.quoteToken && pair.quoteToken.address === meta.mint) return pair.quoteToken;
        return null;
      }).find(Boolean);

      const addressSources = [];
      const nameSources = [];
      const nameMismatches = [];
      if (gp) addressSources.push('GoPlus');
      if (rugAddressOk && rugMint === meta.mint) addressSources.push('RugCheck');
      if (matchingPairs.length) addressSources.push('DexScreener');

      function recordName(source, actual) {
        if (!actual) return;
        if (namesMatch(meta.name, actual)) nameSources.push(source);
        else nameMismatches.push(source + ' dice "' + actual + '"');
      }
      recordName('GoPlus', gp && (gp.token_name || gp.tokenName || gp.name));
      recordName('RugCheck', rug && rug.tokenMeta && rug.tokenMeta.name);
      recordName('DexScreener', dexTokenInfo && dexTokenInfo.name);

      if (addressMismatch) recordContradiction('La dirección devuelta por RugCheck no coincide con el mint pedido');
      if (nameMismatches.length) recordContradiction('Nombre no coincide: ' + nameMismatches.join(' · '));

      if (gp && rug) {
        const gpFreeze = active(gp.freezable);
        const rugFreeze = !!(rug.token && rug.token.freezeAuthority);
        if (gpFreeze !== rugFreeze) recordContradiction('Freeze: GoPlus dice ' + (gpFreeze ? 'activo' : 'inactivo') + '; RugCheck dice ' + (rugFreeze ? 'activo' : 'inactivo') + '.');
        const gpMint = active(gp.mintable);
        const rugMint = !!(rug.token && rug.token.mintAuthority);
        if (gpMint !== rugMint) recordContradiction('Mint: GoPlus dice ' + (gpMint ? 'activo' : 'inactivo') + '; RugCheck dice ' + (rugMint ? 'activo' : 'inactivo') + '.');
        if (gpTop10 !== null && rugTop10 !== null && Math.abs(gpTop10 - rugTop10) > 15) {
          recordContradiction('Top 10: GoPlus ' + gpTop10.toFixed(1) + '%; RugCheck ' + rugTop10.toFixed(1) + '%.');
        }
      }
      if (dexLiquidity !== null && rugLiquidity !== null) {
        const dexBand = liquidityBand(dexLiquidity);
        const rugBand = liquidityBand(rugLiquidity);
        if (dexBand && rugBand && dexBand !== rugBand) {
          recordContradiction('Liquidez: DexScreener ' + usd(dexLiquidity) + '; RugCheck ' + usd(rugLiquidity) + '.');
        }
      }

      const creator = rug && (typeof rug.creator === 'string' ? rug.creator : (rug.token && rug.token.creator));
      if (!creator) reasons.push('Historial del creador no comprobable');

      if (gp) {
        if (String(gp.non_transferable) === '1') { sellState = 'bad'; sellText = 'No: el token no se puede transferir.'; }
        else if (rug && (rug.rugged || (Array.isArray(rug.risks) && rug.risks.some((r) => /honeypot/i.test(String(r && r.name || '')))))) { sellState = 'bad'; sellText = 'No comprobable: hay señal de honeypot/rug.'; }
        else if (active(gp.freezable)) { sellState = 'warn'; sellText = 'Revisar: el contrato puede congelar cuentas.'; }
        else if (feeRate !== null && feeRate > 0.30) { sellState = 'bad'; sellText = 'Revisar: impuesto de venta muy alto (' + (feeRate * 100).toFixed(0) + '%).'; }
        else if (feeRate !== null && feeRate > 0.10) { sellState = 'warn'; sellText = 'Revisar: impuesto de venta ' + (feeRate * 100).toFixed(0) + '%.'; }
        else { sellState = 'ok'; sellText = 'Sí, sin bloqueo detectado (no es garantía).'; }
      } else if (rug && (rug.rugged || (Array.isArray(rug.risks) && rug.risks.some((r) => /honeypot/i.test(String(r && r.name || '')))))) {
        sellState = 'bad'; sellText = 'No comprobable: hay señal de honeypot/rug.';
      } else if (rug) {
        if (rug.token && rug.token.freezeAuthority) { sellState = 'warn'; sellText = 'Revisar: el contrato puede congelar cuentas (RugCheck).'; }
        else { sellState = 'ok'; sellText = 'Sin bloqueo detectado en RugCheck (no es garantía).'; }
      }

      const controlAvailable = !!(gp || (rug && rug.token));
      const freezeActive = gp ? active(gp.freezable) : !!(rug && rug.token && rug.token.freezeAuthority);
      const controlState = controlAvailable ? (authorities.length ? (freezeActive ? 'bad' : 'warn') : 'ok') : 'unknown';
      const controlText = controlAvailable
        ? (authorities.length ? 'Poderes activos: ' + [...new Set(authorities)].join(', ') + '.' : 'Sin autoridades activas (' + (gp ? 'GoPlus' : 'RugCheck') + ').')
        : 'No comprobable: faltan fuentes.';
      const holdersState = top10 === null ? 'unknown' : top10 > 50 ? 'bad' : top10 > 20 ? 'warn' : 'ok';
      const holdersText = top10 === null
        ? 'No comprobable: falta GoPlus.'
        : 'Top 10: ' + top10.toFixed(1) + '%' + (holderCount !== null ? ' · ' + holderCount.toLocaleString('en-US') + ' holders' : '') + '.';
      const liquidityState = liquidity === null ? 'unknown' : liquidity < 10000 ? 'bad' : liquidity < 50000 ? 'warn' : 'ok';
      const liquidityText = liquidity === null ? 'No comprobable: falta DexScreener.' : usd(liquidity) + ' en pares de liquidez.';
      const creatorAddr = shortAddr(creator);
      const behind = creatorAddr
        ? { state: 'unknown', text: 'Creador: ' + creatorAddr + '; historial no verificado.' }
        : { state: 'unknown', text: 'No comprobable con estas fuentes.' };
      const answers = {
        canSell: { state: sellState, text: sellText },
        contract: { state: controlState, text: controlText },
        holders: { state: holdersState, text: holdersText },
        liquidity: { state: liquidityState, text: liquidityText },
        behind
      };

      const securitySources = [gp ? 'GoPlus' : null, rug ? 'RugCheck' : null].filter(Boolean);
      const sourceState = securitySources.length >= 2 ? 'ok' : securitySources.length === 1 ? 'warn' : 'unknown';
      const sourceShort = securitySources.length + '/2';
      const sourceText = securitySources.length >= 2
        ? securitySources.length + ' fuentes de seguridad: ' + securitySources.join(' + ') + '.'
        : securitySources.length === 1
          ? 'Solo 1 fuente de seguridad: ' + securitySources[0] + '.'
          : 'Sin fuentes de seguridad.';
      const nameState = nameMismatches.length ? 'bad' : nameSources.length ? 'ok' : 'unknown';
      const nameShort = nameState === 'ok' ? 'Coincide' : nameState === 'bad' ? 'No coincide' : 'No comprobable';
      const nameText = nameState === 'ok'
        ? 'Coincide en ' + [...new Set(nameSources)].join(' + ') + '.'
        : nameState === 'bad'
          ? 'No coincide: ' + nameMismatches.join(' · ')
          : 'No comprobable: las fuentes no dieron un nombre útil.';
      const addressState = addressMismatch ? 'bad' : addressSources.length >= 2 ? 'ok' : addressSources.length === 1 ? 'warn' : 'unknown';
      const addressShort = addressState === 'ok' ? addressSources.length + ' fuentes' : addressState === 'warn' ? '1 fuente' : addressState === 'bad' ? 'No coincide' : 'No comprobable';
      const addressText = addressState === 'ok'
        ? 'Mint coincide en ' + [...new Set(addressSources)].join(' + ') + '.'
        : addressState === 'warn'
          ? 'Solo una fuente confirmó el mint.'
          : addressState === 'bad'
            ? 'La dirección no coincide con el mint pedido.'
            : 'No comprobable.';
      const verification = {
        name: { state: nameState, short: nameShort, text: nameText },
        address: { state: addressState, short: addressShort, text: addressText },
        sources: { state: sourceState, short: sourceShort, text: sourceText },
        contradictions
      };

      const label = level === 'red' ? 'Rojo · señales críticas' : level === 'amber' ? 'Ámbar · revisar' : 'Verde · sin alertas graves';
      const color = level === 'red' ? '#ef4444' : level === 'amber' ? '#f59e0b' : '#22c55e';
      const short = reasons.length ? reasons.slice(0, 2).join(' · ') : 'Sin alertas graves en dos fuentes. No es garantía.';
      tokens[symbol] = {
        level, color, label, short,
        reasons: [...new Set(reasons)],
        sources: ['GoPlus', 'RugCheck', 'DexScreener'].filter((source) => (source === 'GoPlus' ? !!gp : source === 'RugCheck' ? !!rug : !!dex)),
        answers,
        verification,
        brief: BRIEFS[symbol] || null,
        mint: meta.mint,
        name: meta.name,
        scannedAt: new Date().toISOString()
      };
      console.log(symbol, level, sellState, controlState, holdersState, liquidityState, behind.state, '| fuentes', sourceShort, '| nombre', nameShort, '| mint', addressShort, '| contradicciones', contradictions.length);
    } catch (e) {
      const unknown = { state: 'unknown', text: 'No comprobable.' };
      tokens[symbol] = {
        level: 'amber', color: '#f59e0b', label: 'Ámbar · no comprobable', short: 'No se pudo completar la revisión.',
        reasons: ['Error de revisión'], sources: [],
        answers: { canSell: unknown, contract: unknown, holders: unknown, liquidity: unknown, behind: unknown },
        brief: BRIEFS[symbol] || null,
        verification: {
          name: { state: 'unknown', short: 'No comprobable', text: 'No comprobable.' },
          address: { state: 'unknown', short: 'No comprobable', text: 'No comprobable.' },
          sources: { state: 'unknown', short: '0/2', text: 'Sin fuentes de seguridad.' },
          contradictions: []
        },
        mint: meta.mint, name: meta.name, scannedAt: new Date().toISOString()
      };
      console.log(symbol, 'ERROR', e.message);
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  const out = { updated: new Date().toISOString(), note: 'Señales de riesgo, no una garantía. Activos nativos no tienen contrato de token.', tokens };
  fs.writeFileSync('C:/Users/rojo-/Downloads/SuitOrg/SuitBoard/data/crypto-risk.json', JSON.stringify(out, null, 2) + '\n', 'utf8');
})();
