#!/usr/bin/env node
// Estado rápido de los servicios locales de SuitOrg — reemplaza el netstat/tasklist
// manual. Uso: node scripts/system-status.js
'use strict';
const net = require('net');

const SERVICES = [
    { name: 'SuitOrg (brief + submódulos)', port: 3001 },
    { name: 'SuitAI (router IA)', port: 3010 },
    { name: 'Ollama (modelos locales)', port: 11434 },
    { name: 'OmniRoute (gateway IA)', port: 20128 },
    { name: 'SuitComfy', port: 3012 },
    { name: 'ComfyUI', port: 8188 },
    { name: 'SuitCampanas (CMS)', port: 8000 },
];

function checkPort(port, timeoutMs = 800) {
    return new Promise((resolve) => {
        const socket = net.createConnection({ port, host: '127.0.0.1' });
        const done = (ok) => { socket.destroy(); resolve(ok); };
        socket.setTimeout(timeoutMs);
        socket.once('connect', () => done(true));
        socket.once('timeout', () => done(false));
        socket.once('error', () => done(false));
    });
}

(async () => {
    const results = await Promise.all(SERVICES.map(s => checkPort(s.port)));
    console.log('\nEstado de servicios locales (SuitOrg)\n' + '-'.repeat(45));
    SERVICES.forEach((s, i) => {
        const status = results[i] ? '✅ arriba' : '⬜ abajo';
        console.log(`${status.padEnd(11)} :${String(s.port).padEnd(6)} ${s.name}`);
    });
    console.log('-'.repeat(45));
    console.log('Nota: "abajo" para SuitComfy/ComfyUI/SuitCampanas es normal — no se auto-arrancan.\n');
})();
