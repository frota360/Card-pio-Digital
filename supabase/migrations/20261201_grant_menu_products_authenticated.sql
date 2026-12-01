-- Applied to existing Ementa360 Supabase project bscfydioobfchbfjhjki.
-- Table-level access was missing and caused 42501 on menu product edits.
-- Existing RLS policies products_staff_insert and products_manager_update remain in force,
-- restricting changes to restaurant_admin or manager of the same restaurant.
GRANT INSERT, UPDATE ON TABLE public.menu_products TO authenticated;
