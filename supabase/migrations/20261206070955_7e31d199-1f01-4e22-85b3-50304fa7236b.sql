BEGIN;

CREATE TABLE public.ticket_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 school_id uuid NOT NULL,
 ticket_id text NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
 actor_id uuid REFERENCES public.profiles(id),
 action text NOT NULL CHECK (action IN ('created','assigned','status_changed','priority_changed')),
 from_status text, to_status text,
 from_assignee_id uuid, to_assignee_id uuid,
 from_priority text, to_priority text,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (school_id,ticket_id) REFERENCES public.tickets(school_id,id) ON DELETE CASCADE,
 FOREIGN KEY (school_id,actor_id) REFERENCES public.profiles(school_id,id),
 FOREIGN KEY (school_id,from_assignee_id) REFERENCES public.profiles(school_id,id),
 FOREIGN KEY (school_id,to_assignee_id) REFERENCES public.profiles(school_id,id)
);
GRANT SELECT,INSERT ON public.ticket_events TO authenticated;
GRANT ALL ON public.ticket_events TO service_role;
ALTER TABLE public.ticket_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY ticket_events_read ON public.ticket_events FOR SELECT TO authenticated
 USING (school_id=(SELECT public.current_school_id()) AND public.can_view_ticket(ticket_id));
CREATE POLICY ticket_events_insert ON public.ticket_events FOR INSERT TO authenticated
 WITH CHECK (school_id=(SELECT public.current_school_id()) AND actor_id=(SELECT auth.uid()) AND public.can_view_ticket(ticket_id));
CREATE INDEX ticket_events_ticket_created_idx ON public.ticket_events(ticket_id,created_at DESC,id DESC);
CREATE UNIQUE INDEX ticket_events_one_created_idx ON public.ticket_events(ticket_id) WHERE action='created';

INSERT INTO public.ticket_events(school_id,ticket_id,actor_id,action,created_at)
 SELECT school_id,id,requester_id,'created',created_at FROM public.tickets
 ON CONFLICT (ticket_id) WHERE action='created' DO NOTHING;

-- Invoker rights retain all existing ticket policies and validation triggers.
-- Ticket and history inserts share a single transaction: either both persist or neither does.
CREATE FUNCTION public.save_ticket_with_events(
 p_ticket_id text, p_values jsonb,
 p_expected_updated_at timestamptz DEFAULT NULL,
 p_expected_status text DEFAULT NULL,
 p_expected_assignee_id uuid DEFAULT NULL
) RETURNS public.tickets
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE before_row public.tickets; after_row public.tickets;
BEGIN
 IF auth.uid() IS NULL OR public.current_school_id() IS NULL THEN
  RAISE EXCEPTION 'Authentication and active school profile required';
 END IF;
 IF p_ticket_id IS NULL THEN
  INSERT INTO public.tickets(school_id,subject,description,requester_id,department_id,location_id,category,priority,status,assignee_id,asset_id,due_at,resolved_at)
  VALUES(public.current_school_id(),p_values->>'subject',p_values->>'description',auth.uid(),p_values->>'department_id',p_values->>'location_id',p_values->>'category',p_values->>'priority','open',NULL,(p_values->>'asset_id')::uuid,(p_values->>'due_at')::timestamptz,NULL)
  RETURNING * INTO after_row;
  INSERT INTO public.ticket_events(school_id,ticket_id,actor_id,action,created_at)
  VALUES(after_row.school_id,after_row.id,auth.uid(),'created',after_row.created_at);
 ELSE
  SELECT * INTO before_row FROM public.tickets
  WHERE id=p_ticket_id AND school_id=public.current_school_id() FOR UPDATE;
  IF NOT FOUND OR before_row.updated_at IS DISTINCT FROM p_expected_updated_at
    OR before_row.status IS DISTINCT FROM p_expected_status
    OR before_row.assignee_id IS DISTINCT FROM p_expected_assignee_id THEN
   RAISE EXCEPTION 'Ticket changed. Reload it before trying again.';
  END IF;
  UPDATE public.tickets SET
   status=CASE WHEN p_values ? 'status' THEN p_values->>'status' ELSE status END,
   assignee_id=CASE WHEN p_values ? 'assignee_id' THEN (p_values->>'assignee_id')::uuid ELSE assignee_id END,
   priority=CASE WHEN p_values ? 'priority' THEN p_values->>'priority' ELSE priority END,
   resolved_at=CASE WHEN p_values ? 'resolved_at' THEN (p_values->>'resolved_at')::timestamptz ELSE resolved_at END,
   updated_at=now()
  WHERE id=p_ticket_id AND school_id=public.current_school_id() RETURNING * INTO after_row;
  IF NOT FOUND THEN RAISE EXCEPTION 'Could not save the ticket'; END IF;
  IF before_row.assignee_id IS DISTINCT FROM after_row.assignee_id THEN
   INSERT INTO public.ticket_events(school_id,ticket_id,actor_id,action,from_assignee_id,to_assignee_id)
   VALUES(after_row.school_id,after_row.id,auth.uid(),'assigned',before_row.assignee_id,after_row.assignee_id);
  END IF;
  IF before_row.status IS DISTINCT FROM after_row.status THEN
   INSERT INTO public.ticket_events(school_id,ticket_id,actor_id,action,from_status,to_status)
   VALUES(after_row.school_id,after_row.id,auth.uid(),'status_changed',before_row.status,after_row.status);
  END IF;
  IF before_row.priority IS DISTINCT FROM after_row.priority THEN
   INSERT INTO public.ticket_events(school_id,ticket_id,actor_id,action,from_priority,to_priority)
   VALUES(after_row.school_id,after_row.id,auth.uid(),'priority_changed',before_row.priority,after_row.priority);
  END IF;
 END IF;
 RETURN after_row;
END;
$$;
REVOKE ALL ON FUNCTION public.save_ticket_with_events(text,jsonb,timestamptz,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_ticket_with_events(text,jsonb,timestamptz,text,uuid) TO authenticated;

-- Name-only joins are limited to an already-visible ticket, including historical actors.
CREATE FUNCTION public.read_ticket_events(p_ticket_id text,p_offset integer DEFAULT 0)
RETURNS TABLE(id uuid,school_id uuid,ticket_id text,actor_id uuid,action text,
 from_status text,to_status text,from_assignee_id uuid,to_assignee_id uuid,
 from_priority text,to_priority text,created_at timestamptz,
 actor_name text,from_assignee_name text,to_assignee_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT e.id,e.school_id,e.ticket_id,e.actor_id,e.action,e.from_status,e.to_status,
 e.from_assignee_id,e.to_assignee_id,e.from_priority,e.to_priority,e.created_at,
 actor.full_name,previous.full_name,following.full_name
 FROM public.ticket_events e
 LEFT JOIN public.profiles actor ON actor.id=e.actor_id AND actor.school_id=e.school_id
 LEFT JOIN public.profiles previous ON previous.id=e.from_assignee_id AND previous.school_id=e.school_id
 LEFT JOIN public.profiles following ON following.id=e.to_assignee_id AND following.school_id=e.school_id
 WHERE e.ticket_id=p_ticket_id AND e.school_id=public.current_school_id()
 AND public.can_view_ticket(e.ticket_id)
 ORDER BY e.created_at DESC,e.id DESC LIMIT 51 OFFSET greatest(p_offset,0);
$$;
REVOKE ALL ON FUNCTION public.read_ticket_events(text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.read_ticket_events(text,integer) TO authenticated;
COMMENT ON FUNCTION public.read_ticket_events(text,integer) IS 'School- and ticket-scoped audit history with display names only; 50 events plus one pagination sentinel.';

COMMIT;