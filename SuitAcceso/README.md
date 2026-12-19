# SuitAcceso

Módulo copiable de autenticación para apps vanilla de SuitOrg (sin build, sin npm).
Autenticación con Supabase Auth: correo+contraseña, Google OAuth, registro y recuperación.

## Archivos

| Archivo | Contenido |
|---|---|
| `supabase.js` | `getSupabase()` — cliente a partir de `window.SUIT_CONFIG` y `window.supabase` |
| `authService.js` | `signInWithEmail`, `signInWithGoogle`, `register`, `signOut`, `getSession`, `resetPassword`, `updatePassword`, `onAuthChange` |
| `loginView.js` | `renderLogin(root, {onSuccess, modo})` — pantalla de entrar / crear / restablecer |
| `guards.js` | `currentUser`, `requireUser`, `requireMember` |
| `rls.sql` | Plantilla de políticas por tabla (`{{tabla}}`) |

## Cómo usarlo en un módulo

1. El servidor del módulo sirve esta carpeta y dos rutas:
   ```js
   app.use('/SuitAcceso', express.static(path.join(__dirname, '..', 'SuitAcceso')));
   app.get('/config.js', (_req, res) => {
     res.type('application/javascript').set('Cache-Control', 'no-store');
     res.send(`window.SUIT_CONFIG=${JSON.stringify({ supabaseUrl, supabaseAnonKey })};`);
   });
   app.use('/vendor/supabase', express.static(path.join(__dirname, '..', 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd')));
   ```
2. En el HTML, antes del módulo de la app:
   ```html
   <script src="/vendor/supabase/supabase.js"></script>
   <script src="/config.js"></script>
   <script type="module" src="/app.js"></script>
   ```
3. Importar con rutas absolutas:
   ```js
   import { getSupabase } from '/SuitAcceso/supabase.js';
   import { currentUser } from '/SuitAcceso/guards.js';
   import { renderLogin } from '/SuitAcceso/loginView.js';
   ```

## Requisitos que el servidor del módulo debe cumplir

- `POST /api/auth/register` — crea el usuario con `service_role` y `email_confirm: true`
  (evita el muro de confirmación por correo). Valida correo y contraseña (10+, letras y números).
- Variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Notas

- `guards.requireMember()` asume tablas `dn_*` de SuitDiagNegocio; en otro proyecto,
  cámbialo por la tabla de membresías propia.
- La recuperación usa el SMTP por defecto de Supabase (límite bajo). Para volumen,
  configurar SMTP propio en Supabase Auth.
