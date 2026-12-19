-- ROLLBACK RLS hardening 2026-11-09 (Fase A2)
-- Proyecto Supabase: egyxgnlnzanxpqyuvmsg
-- Restaura las 50 policies permissivas (UPDATE/DELETE, qual=true) en 23 tablas
-- que fueron eliminadas. sh_orders NO se tocó (escribe el browser SuitServiHogar).
-- Uso: pegar en Supabase SQL Editor y ejecutar.
-- Fuente: pg_policies (generado antes del DROP, verificado 1:1).

CREATE POLICY "Catalogo_delete" ON public."Catalogo" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Catalogo_update" ON public."Catalogo" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Dashboard_delete" ON public."Config_Dashboard" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Dashboard_update" ON public."Config_Dashboard" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Empresas_delete" ON public."Config_Empresas" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Empresas_update" ON public."Config_Empresas" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Flujo_Proyecto_delete" ON public."Config_Flujo_Proyecto" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Flujo_Proyecto_update" ON public."Config_Flujo_Proyecto" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Galeria_delete" ON public."Config_Galeria" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Galeria_update" ON public."Config_Galeria" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Paginas_delete" ON public."Config_Paginas" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Paginas_update" ON public."Config_Paginas" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Reportes_delete" ON public."Config_Reportes" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Reportes_update" ON public."Config_Reportes" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_Roles_delete" ON public."Config_Roles" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_Roles_update" ON public."Config_Roles" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Config_SEO_delete" ON public."Config_SEO" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Config_SEO_update" ON public."Config_SEO" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Cuotas_Pagos_delete" ON public."Cuotas_Pagos" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Cuotas_Pagos_update" ON public."Cuotas_Pagos" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Empresa_Documentos_delete" ON public."Empresa_Documentos" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Empresa_Documentos_update" ON public."Empresa_Documentos" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Logs_delete" ON public."Logs" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Logs_update" ON public."Logs" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Logs_Chat_IA_delete" ON public."Logs_Chat_IA" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Logs_Chat_IA_update" ON public."Logs_Chat_IA" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Memoria_IA_Snapshots_delete" ON public."Memoria_IA_Snapshots" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Memoria_IA_Snapshots_update" ON public."Memoria_IA_Snapshots" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Pagos_delete" ON public."Pagos" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Pagos_update" ON public."Pagos" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Update temporal" ON public."Pagos" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Prompts_IA_delete" ON public."Prompts_IA" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Prompts_IA_update" ON public."Prompts_IA" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Proyectos_delete" ON public."Proyectos" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Proyectos_update" ON public."Proyectos" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Update temporal" ON public."Proyectos" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Proyectos_Bitacora_delete" ON public."Proyectos_Bitacora" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Proyectos_Bitacora_update" ON public."Proyectos_Bitacora" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Update temporal" ON public."Proyectos_Bitacora" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Proyectos_Etapas_delete" ON public."Proyectos_Etapas" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Proyectos_Etapas_update" ON public."Proyectos_Etapas" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Update temporal" ON public."Proyectos_Etapas" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Solo backend actualiza materiales" ON public."Proyectos_Materiales" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Update temporal" ON public."Proyectos_Materiales" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Proyectos_Pagos_delete" ON public."Proyectos_Pagos" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Proyectos_Pagos_update" ON public."Proyectos_Pagos" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY "Update temporal" ON public."Proyectos_Pagos" AS PERMISSIVE FOR UPDATE TO public USING (true);
CREATE POLICY "Reservaciones_delete" ON public."Reservaciones" AS PERMISSIVE FOR DELETE TO public USING (true);
CREATE POLICY "Reservaciones_update" ON public."Reservaciones" AS PERMISSIVE FOR UPDATE TO public USING (true) WITH CHECK (true);
CREATE POLICY campanas_update ON public.campanas AS PERMISSIVE FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
