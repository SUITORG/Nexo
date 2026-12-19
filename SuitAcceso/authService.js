import { getSupabase } from './supabase.js';

export function validPassword(password) {
  return typeof password === 'string' && password.length >= 10 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export function validEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export async function signInWithGoogle() {
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/` },
  });
  if (error) throw error;
}

export async function signInWithEmail(email, password) {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error('Correo o contraseña incorrectos');
  return data;
}

export async function register(email, password, nombre) {
  if (!validEmail(email)) throw new Error('Correo inválido');
  if (!validPassword(password)) throw new Error('La contraseña debe tener 10+ caracteres, letras y números');
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password, nombre: (nombre || '').trim() }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'No se pudo crear la cuenta');
  return signInWithEmail(email, password);
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data } = await getSupabase().auth.getSession();
  return data.session || null;
}

export async function resetPassword(email) {
  if (!validEmail(email)) throw new Error('Escribe tu correo para enviarte el enlace');
  const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/#/reset`,
  });
  if (error) throw error;
}

export async function updatePassword(password) {
  if (!validPassword(password)) throw new Error('La contraseña debe tener 10+ caracteres, letras y números');
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw error;
}

export function onAuthChange(handler) {
  const { data } = getSupabase().auth.onAuthStateChange((event, session) => handler(event, session));
  return () => data.subscription.unsubscribe();
}
