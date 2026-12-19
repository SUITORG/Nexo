alter table {{tabla}} enable row level security;

drop policy if exists {{tabla}}_select on {{tabla}};
create policy {{tabla}}_select on {{tabla}} for select to authenticated
  using (user_id = auth.uid());

drop policy if exists {{tabla}}_insert on {{tabla}};
create policy {{tabla}}_insert on {{tabla}} for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists {{tabla}}_update on {{tabla}};
create policy {{tabla}}_update on {{tabla}} for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists {{tabla}}_delete on {{tabla}};
create policy {{tabla}}_delete on {{tabla}} for delete to authenticated
  using (user_id = auth.uid());
