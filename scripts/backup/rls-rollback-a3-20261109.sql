-- ROLLBACK A3 — sh_* writes restringidos (2026-11-09)
-- Proyecto: egyxgnlnzanxpqyuvmsg
-- Restaura las policies originales reemplazadas/eliminadas en la Fase A3.
-- Uso: pegar en Supabase SQL Editor y ejecutar.

-- sh_orders: se eliminaron2 policies "true" (quedaban las scoped Clients/Technicians/service_role)
CREATE POLICY "Insert orders" ON public.sh_orders AS PERMISSIVE FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Update orders" ON public.sh_orders AS PERMISSIVE FOR UPDATE TO public USING (true);

-- sh_messages: with_check true -> auth.uid() is not null
CREATE POLICY "Messages insert for participants" ON public.sh_messages AS PERMISSIVE FOR INSERT TO public WITH CHECK (true);

-- sh_feedback: with_check true -> auth.uid() = user_id
CREATE POLICY "feedback_insert_own" ON public.sh_feedback AS PERMISSIVE FOR INSERT TO public WITH CHECK (true);

-- sh_coupons: system manages true -> is_admin_by_email
CREATE POLICY "Coupons: system manages" ON public.sh_coupons AS PERMISSIVE FOR ALL TO public USING (true) WITH CHECK (true);
