import { getSupabase } from './supabase.js';

export async function currentUser() {
  const { data } = await getSupabase().auth.getUser();
  return data.user || null;
}

export async function requireUser(redirectTo = '#/entrar') {
  const user = await currentUser();
  if (!user) {
    window.location.hash = redirectTo;
    return null;
  }
  return user;
}

export async function requireMember(companyId) {
  const user = await requireUser();
  if (!user) return null;
  const { data, error } = await getSupabase()
    .from('dn_members')
    .select('id, company_id, rol, nombre, email')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) return null;
  if (!data) return null;
  if (companyId && data.company_id !== companyId) return null;
  return { user, member: data };
}
