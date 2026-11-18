-- Synthetic development data only; local Supabase fixture tenant UUID.
insert into public.departments (id,school_id,name_en,name_ar) values
('dev-it','00000000-0000-4000-8000-000000000001','IT','تقنية المعلومات'),
('dev-science','00000000-0000-4000-8000-000000000001','Science','العلوم') on conflict do nothing;
insert into public.locations (id,school_id,name_en,name_ar) values
('dev-lab','00000000-0000-4000-8000-000000000001','Development Lab','معمل التطوير') on conflict do nothing;
-- Create synthetic dev auth users through the local Supabase dashboard/CLI. The auth trigger
-- creates requester profiles; promote one fixture only from a privileged SQL editor in local dev.
