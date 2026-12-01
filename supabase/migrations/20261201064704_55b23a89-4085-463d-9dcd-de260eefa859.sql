BEGIN;
CREATE OR REPLACE FUNCTION public.bootstrap_requester_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
 target_school uuid;
 existing_school uuid;
 provisioned_id uuid;
BEGIN
 -- Only server-controlled app metadata may assign a school.
 target_school := nullif(NEW.raw_app_meta_data ->> 'school_id','')::uuid;
 SELECT p.school_id INTO existing_school FROM public.profiles p WHERE p.id = NEW.id;
 IF FOUND THEN
  -- Reject changes/removal atomically; never relocate a provisioned account.
  IF target_school IS DISTINCT FROM existing_school THEN
   RAISE EXCEPTION 'School assignment cannot be changed or removed after provisioning' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
 END IF;
 -- Auth admin APIs can apply app_metadata after the initial INSERT.
 IF target_school IS NULL THEN RETURN NEW; END IF;
 INSERT INTO public.profiles(id,school_id,full_name,email)
 VALUES(NEW.id,target_school,coalesce(NEW.raw_user_meta_data ->> 'full_name','New requester'),coalesce(NEW.email,''))
 ON CONFLICT (id) DO NOTHING
 RETURNING id INTO provisioned_id;
 IF provisioned_id IS NOT NULL THEN
  INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'staff')
  ON CONFLICT (user_id) DO NOTHING;
 END IF;
 RETURN NEW;
END;
$$;
COMMENT ON FUNCTION public.bootstrap_requester_profile() IS 'Fail-closed INSERT/metadata UPDATE provisioning. Missing school creates nothing. School comes only from app metadata. Existing profiles/roles are never overwritten; school change or removal is rejected atomically.';
CREATE TRIGGER auth_user_profile_bootstrap_metadata
AFTER UPDATE OF raw_app_meta_data ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.bootstrap_requester_profile();
REVOKE EXECUTE ON FUNCTION public.bootstrap_requester_profile() FROM PUBLIC,anon,authenticated;
-- No policies, views or ordinary functions reference this event-trigger-only helper.
-- PostgreSQL invokes registered event triggers independently of caller EXECUTE grants.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC,anon,authenticated;
COMMIT;