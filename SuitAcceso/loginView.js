import { signInWithEmail, signInWithGoogle, register, resetPassword, updatePassword } from './authService.js';

function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderLogin(root, { onSuccess, modo = 'login' } = {}) {
  if (modo === 'reset-password') {
    root.innerHTML = `
      <div class="acceso">
        <h2>Nueva contraseña</h2>
        <form data-form="nueva">
          <label>Contraseña nueva<input type="password" name="password" autocomplete="new-password" required></label>
          <label>Repite la contraseña<input type="password" name="password2" autocomplete="new-password" required></label>
          <button type="submit" class="btn-primary">Guardar contraseña</button>
        </form>
        <p class="acceso-msg" data-msg></p>
      </div>`;
    const form = root.querySelector('[data-form="nueva"]');
    const msg = root.querySelector('[data-msg]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      if (fd.get('password') !== fd.get('password2')) {
        msg.textContent = 'Las contraseñas no coinciden';
        msg.dataset.tipo = 'error';
        return;
      }
      try {
        msg.textContent = 'Guardando...';
        await updatePassword(String(fd.get('password')));
        msg.textContent = 'Contraseña actualizada. Ya puedes entrar.';
        msg.dataset.tipo = 'ok';
        setTimeout(() => { window.location.hash = '#/panel'; }, 1200);
      } catch (err) {
        msg.textContent = err.message;
        msg.dataset.tipo = 'error';
      }
    });
    return;
  }

  root.innerHTML = `
    <div class="acceso">
      <div class="acceso-tabs">
        <button type="button" data-tab="entrar" class="activo">Entrar</button>
        <button type="button" data-tab="crear">Crear cuenta</button>
      </div>

      <form data-form="entrar">
        <label>Correo<input type="email" name="email" autocomplete="email" required></label>
        <label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>
        <button type="submit" class="btn-primary">Entrar</button>
      </form>

      <form data-form="crear" hidden>
        <label>Nombre<input type="text" name="nombre" autocomplete="name" required></label>
        <label>Correo<input type="email" name="email" autocomplete="email" required></label>
        <label>Contraseña<input type="password" name="password" autocomplete="new-password" required>
          <span class="hint">Mínimo 10 caracteres, con letras y números</span>
        </label>
        <button type="submit" class="btn-primary">Crear cuenta</button>
      </form>

      <div class="acceso-sep"><span>o</span></div>
      <button type="button" class="btn-google" data-google>Continuar con Google</button>
      <button type="button" class="btn-link" data-forgot>Olvidé mi contraseña</button>
      <p class="acceso-msg" data-msg></p>
    </div>`;

  const msg = root.querySelector('[data-msg]');
  const entrar = root.querySelector('[data-form="entrar"]');
  const crear = root.querySelector('[data-form="crear"]');

  function say(text, tipo = 'error') {
    msg.textContent = text;
    msg.dataset.tipo = tipo;
  }

  root.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('activo', b === btn));
      const isEntrar = btn.dataset.tab === 'entrar';
      entrar.hidden = !isEntrar;
      crear.hidden = isEntrar;
      say('');
    });
  });

  entrar.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(entrar);
    try {
      say('Entrando...', 'ok');
      await signInWithEmail(String(fd.get('email')), String(fd.get('password')));
      onSuccess?.();
    } catch (err) {
      say(err.message);
    }
  });

  crear.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(crear);
    try {
      say('Creando cuenta...', 'ok');
      await register(String(fd.get('email')), String(fd.get('password')), String(fd.get('nombre') || ''));
      onSuccess?.();
    } catch (err) {
      say(err.message);
    }
  });

  root.querySelector('[data-google]').addEventListener('click', async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      say(err.message);
    }
  });

  root.querySelector('[data-forgot]').addEventListener('click', async () => {
    const email = entrar.querySelector('[name="email"]').value || window.prompt('Tu correo:') || '';
    try {
      await resetPassword(email);
      say('Te enviamos un enlace para restablecer la contraseña. Revisa tu correo.', 'ok');
    } catch (err) {
      say(err.message);
    }
  });

  return { say, email: () => esc(entrar.querySelector('[name="email"]').value) };
}
