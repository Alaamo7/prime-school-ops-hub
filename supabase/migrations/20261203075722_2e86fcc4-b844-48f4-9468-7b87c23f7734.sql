BEGIN;

CREATE OR REPLACE FUNCTION public.ticket_participant_names()
RETURNS TABLE(user_id uuid, full_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
 SELECT p.id, p.full_name
 FROM public.profiles p
 WHERE p.active
   AND p.school_id = public.current_school_id()
   AND (
     p.id = (SELECT auth.uid())
     OR EXISTS (
       SELECT 1
       FROM public.tickets t
       WHERE t.school_id = p.school_id
         AND (t.requester_id = p.id OR t.assignee_id = p.id)
         AND public.can_view_ticket(t.id)
     )
   );
$$;

COMMENT ON FUNCTION public.ticket_participant_names() IS
 'Read-only directory for ticket display: the caller plus the requesters and assignees of tickets the caller can view, scoped to the caller school. Returns id and display name only - no email, role, job title or other profile field.';

REVOKE ALL ON FUNCTION public.ticket_participant_names() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ticket_participant_names() TO authenticated;

COMMIT;