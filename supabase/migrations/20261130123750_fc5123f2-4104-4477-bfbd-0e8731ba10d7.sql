BEGIN;
CREATE TYPE public.app_role AS ENUM ('admin','it_manager','technician','staff');

CREATE TABLE public.departments (
 id text PRIMARY KEY, school_id uuid NOT NULL, name_en text NOT NULL, name_ar text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(school_id,id)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY departments_read ON public.departments FOR SELECT TO authenticated USING (false);

CREATE TABLE public.locations (
 id text PRIMARY KEY, school_id uuid NOT NULL, name_en text NOT NULL, name_ar text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(school_id,id)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.locations TO authenticated;
GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY locations_read ON public.locations FOR SELECT TO authenticated USING (false);

CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, school_id uuid NOT NULL,
 full_name text NOT NULL, email text NOT NULL, department_id text,
 job_title_en text NOT NULL DEFAULT '', job_title_ar text NOT NULL DEFAULT '', active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(school_id,id),
 FOREIGN KEY(school_id,department_id) REFERENCES public.departments(school_id,id)
);
GRANT SELECT,UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (false);

CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL DEFAULT 'staff',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,UPDATE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_roles_read ON public.user_roles FOR SELECT TO authenticated USING (false);

CREATE OR REPLACE FUNCTION public.current_role() RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT r.role FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE p.id=(SELECT auth.uid()) AND p.active
$$;
CREATE OR REPLACE FUNCTION public.current_school_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT p.school_id FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND p.active
$$;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS(SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.user_id=_user_id AND r.role=_role AND p.active AND p.school_id=public.current_school_id())
$$;

ALTER POLICY departments_read ON public.departments USING (school_id=(SELECT public.current_school_id()));
CREATE POLICY departments_insert ON public.departments FOR INSERT TO authenticated WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
CREATE POLICY departments_update ON public.departments FOR UPDATE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin') WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
CREATE POLICY departments_delete ON public.departments FOR DELETE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
ALTER POLICY locations_read ON public.locations USING (school_id=(SELECT public.current_school_id()));
CREATE POLICY locations_insert ON public.locations FOR INSERT TO authenticated WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
CREATE POLICY locations_update ON public.locations FOR UPDATE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin') WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
CREATE POLICY locations_delete ON public.locations FOR DELETE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
ALTER POLICY profiles_read ON public.profiles USING (school_id=(SELECT public.current_school_id()) AND (id=(SELECT auth.uid()) OR (SELECT public.current_role()) IN ('admin','it_manager')));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin') WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role())='admin');
ALTER POLICY user_roles_read ON public.user_roles USING (user_id=(SELECT auth.uid()) OR ((SELECT public.current_role())='admin' AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=user_id AND p.school_id=(SELECT public.current_school_id()))));
CREATE POLICY user_roles_update ON public.user_roles FOR UPDATE TO authenticated USING ((SELECT public.current_role())='admin' AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=user_id AND p.school_id=(SELECT public.current_school_id()))) WITH CHECK ((SELECT public.current_role())='admin' AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=user_id AND p.school_id=(SELECT public.current_school_id())));

CREATE TABLE public.assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL, tag text NOT NULL, name text NOT NULL,
 category text NOT NULL, brand text NOT NULL, model text NOT NULL, serial_number text NOT NULL,
 department_id text NOT NULL, location_id text NOT NULL, assigned_user_id uuid,
 status text NOT NULL CHECK(status IN ('in_use','in_stock','in_repair','retired')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(school_id,tag), UNIQUE(school_id,id),
 FOREIGN KEY(school_id,department_id) REFERENCES public.departments(school_id,id),
 FOREIGN KEY(school_id,location_id) REFERENCES public.locations(school_id,id),
 FOREIGN KEY(school_id,assigned_user_id) REFERENCES public.profiles(school_id,id)
);
GRANT SELECT,INSERT,UPDATE ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY assets_read ON public.assets FOR SELECT TO authenticated USING (school_id=(SELECT public.current_school_id()));
CREATE POLICY assets_insert ON public.assets FOR INSERT TO authenticated WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role()) IN ('admin','it_manager','technician'));
CREATE POLICY assets_update ON public.assets FOR UPDATE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role()) IN ('admin','it_manager','technician')) WITH CHECK (school_id=(SELECT public.current_school_id()) AND (SELECT public.current_role()) IN ('admin','it_manager','technician'));

CREATE TABLE public.tickets (
 id text PRIMARY KEY DEFAULT ('TCK-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))), school_id uuid NOT NULL,
 subject text NOT NULL CHECK(char_length(subject) BETWEEN 5 AND 120), description text NOT NULL CHECK(char_length(description) BETWEEN 10 AND 2000),
 requester_id uuid NOT NULL, department_id text NOT NULL, location_id text NOT NULL, category text NOT NULL,
 priority text NOT NULL CHECK(priority IN ('low','medium','high','critical')),
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','pending','resolved','closed')),
 assignee_id uuid, asset_id uuid,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), due_at timestamptz NOT NULL, resolved_at timestamptz,
 UNIQUE(school_id,id),
 FOREIGN KEY(school_id,requester_id) REFERENCES public.profiles(school_id,id),
 FOREIGN KEY(school_id,department_id) REFERENCES public.departments(school_id,id),
 FOREIGN KEY(school_id,location_id) REFERENCES public.locations(school_id,id),
 FOREIGN KEY(school_id,assignee_id) REFERENCES public.profiles(school_id,id),
 FOREIGN KEY(school_id,asset_id) REFERENCES public.assets(school_id,id)
);
GRANT SELECT,INSERT,UPDATE ON public.tickets TO authenticated;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY tickets_read ON public.tickets FOR SELECT TO authenticated USING (school_id=(SELECT public.current_school_id()) AND ((SELECT public.current_role()) IN ('admin','it_manager') OR requester_id=(SELECT auth.uid()) OR ((SELECT public.current_role())='technician' AND assignee_id=(SELECT auth.uid()))));
CREATE POLICY tickets_insert ON public.tickets FOR INSERT TO authenticated WITH CHECK (school_id=(SELECT public.current_school_id()) AND requester_id=(SELECT auth.uid()) AND (SELECT public.current_role()) IS NOT NULL AND status='open' AND resolved_at IS NULL AND (assignee_id IS NULL OR (SELECT public.current_role()) IN ('admin','it_manager')));
CREATE POLICY tickets_update ON public.tickets FOR UPDATE TO authenticated USING (school_id=(SELECT public.current_school_id()) AND ((SELECT public.current_role()) IN ('admin','it_manager') OR ((SELECT public.current_role())='technician' AND assignee_id=(SELECT auth.uid())))) WITH CHECK (school_id=(SELECT public.current_school_id()) AND ((SELECT public.current_role()) IN ('admin','it_manager') OR ((SELECT public.current_role())='technician' AND assignee_id=(SELECT auth.uid()))));

CREATE OR REPLACE FUNCTION public.can_view_ticket(target_ticket text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS(SELECT 1 FROM public.tickets t WHERE t.id=target_ticket AND t.school_id=public.current_school_id() AND (public.current_role() IN ('admin','it_manager') OR t.requester_id=(SELECT auth.uid()) OR (public.current_role()='technician' AND t.assignee_id=(SELECT auth.uid()))))
$$;

CREATE TABLE public.ticket_comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ticket_id text NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES public.profiles(id), body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 10000),
 internal boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON public.ticket_comments TO authenticated;
GRANT ALL ON public.ticket_comments TO service_role;
ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY ticket_comments_read ON public.ticket_comments FOR SELECT TO authenticated USING (public.can_view_ticket(ticket_id) AND (NOT internal OR (SELECT public.current_role()) IN ('admin','it_manager','technician')));
CREATE POLICY ticket_comments_insert ON public.ticket_comments FOR INSERT TO authenticated WITH CHECK (author_id=(SELECT auth.uid()) AND public.can_view_ticket(ticket_id) AND (NOT internal OR (SELECT public.current_role()) IN ('admin','it_manager','technician')));

CREATE TABLE public.ticket_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ticket_id text NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
 actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, event_type text NOT NULL,
 changes jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT ON public.ticket_history TO authenticated;
GRANT ALL ON public.ticket_history TO service_role;
ALTER TABLE public.ticket_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY ticket_history_read ON public.ticket_history FOR SELECT TO authenticated USING (public.can_view_ticket(ticket_id));
CREATE POLICY ticket_history_insert ON public.ticket_history FOR INSERT TO authenticated WITH CHECK (actor_id=(SELECT auth.uid()) AND public.can_view_ticket(ticket_id));

CREATE OR REPLACE FUNCTION public.update_updated_at_column() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END;
$$;
CREATE OR REPLACE FUNCTION public.protect_profile_identity() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF NEW.id IS DISTINCT FROM OLD.id OR NEW.school_id IS DISTINCT FROM OLD.school_id THEN RAISE EXCEPTION 'Profile identity and school cannot be changed'; END IF;
 RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.protect_user_role_identity() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF NEW.id IS DISTINCT FROM OLD.id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'Role identity and user cannot be changed'; END IF;
 RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.validate_ticket_update() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF NEW.due_at <= NEW.created_at THEN RAISE EXCEPTION 'Ticket due date must be after its creation date'; END IF;
 IF NEW.resolved_at IS NOT NULL AND NEW.resolved_at < NEW.created_at THEN RAISE EXCEPTION 'Resolution date cannot precede creation date'; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.school_id IS DISTINCT FROM OLD.school_id OR NEW.requester_id IS DISTINCT FROM OLD.requester_id OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Ticket identity, requester, school and creation date cannot be changed'; END IF;
  IF public.current_role()='technician' AND (NEW.assignee_id IS DISTINCT FROM OLD.assignee_id OR NEW.priority IS DISTINCT FROM OLD.priority OR NEW.due_at IS DISTINCT FROM OLD.due_at) THEN RAISE EXCEPTION 'Only Admin or IT Manager may change assignment, priority or due date'; END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.bootstrap_requester_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE target_school uuid;
BEGIN
 target_school := nullif(NEW.raw_app_meta_data ->> 'school_id','')::uuid;
 IF target_school IS NULL THEN RAISE EXCEPTION 'Invite must set school_id in app_metadata'; END IF;
 INSERT INTO public.profiles(id,school_id,full_name,email) VALUES(NEW.id,target_school,coalesce(NEW.raw_user_meta_data ->> 'full_name','New requester'),coalesce(NEW.email,''));
 INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'staff');
 RETURN NEW;
END;
$$;

CREATE TRIGGER departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER locations_updated_at BEFORE UPDATE ON public.locations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER user_roles_updated_at BEFORE UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER assets_updated_at BEFORE UPDATE ON public.assets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER tickets_updated_at BEFORE UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER ticket_comments_updated_at BEFORE UPDATE ON public.ticket_comments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER ticket_history_updated_at BEFORE UPDATE ON public.ticket_history FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER profiles_protect_identity BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_identity();
CREATE TRIGGER user_roles_protect_identity BEFORE UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.protect_user_role_identity();
CREATE TRIGGER tickets_validate BEFORE INSERT OR UPDATE ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.validate_ticket_update();
CREATE TRIGGER auth_user_profile_bootstrap AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.bootstrap_requester_profile();

CREATE INDEX profiles_school_department_idx ON public.profiles(school_id,department_id);
CREATE INDEX assets_school_department_idx ON public.assets(school_id,department_id);
CREATE INDEX assets_school_location_idx ON public.assets(school_id,location_id);
CREATE INDEX assets_school_assigned_idx ON public.assets(school_id,assigned_user_id);
CREATE INDEX tickets_school_created_idx ON public.tickets(school_id,created_at DESC);
CREATE INDEX tickets_school_status_priority_idx ON public.tickets(school_id,status,priority);
CREATE INDEX tickets_school_requester_idx ON public.tickets(school_id,requester_id);
CREATE INDEX tickets_school_department_idx ON public.tickets(school_id,department_id);
CREATE INDEX tickets_school_location_idx ON public.tickets(school_id,location_id);
CREATE INDEX tickets_school_assignee_idx ON public.tickets(school_id,assignee_id);
CREATE INDEX tickets_school_asset_idx ON public.tickets(school_id,asset_id);
CREATE INDEX comments_ticket_created_idx ON public.ticket_comments(ticket_id,created_at);
CREATE INDEX comments_author_idx ON public.ticket_comments(author_id);
CREATE INDEX history_ticket_created_idx ON public.ticket_history(ticket_id,created_at DESC);
CREATE INDEX history_actor_idx ON public.ticket_history(actor_id);

REVOKE ALL ON public.departments,public.locations,public.profiles,public.user_roles,public.assets,public.tickets,public.ticket_comments,public.ticket_history FROM anon;
REVOKE EXECUTE ON FUNCTION public.current_role(),public.current_school_id(),public.has_role(uuid,public.app_role),public.can_view_ticket(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.current_role(),public.current_school_id(),public.has_role(uuid,public.app_role),public.can_view_ticket(text) TO authenticated,service_role;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column(),public.protect_profile_identity(),public.protect_user_role_identity(),public.validate_ticket_update(),public.bootstrap_requester_profile() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column(),public.protect_profile_identity(),public.protect_user_role_identity(),public.validate_ticket_update(),public.bootstrap_requester_profile() TO service_role;
COMMIT;