const express = require('express');
const app = express();
app.get('/test', (req, res) => res.json({ ok: true }));
app.listen(3001, '127.0.0.1', () => console.log('Test server running on 3001'));