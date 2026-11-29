-- Security advisor fixes: pin search_path on trigger functions and limit who can call
-- SECURITY DEFINER helpers through the API.

alter function public.set_updated_at() set search_path = '';
alter function public.apply_attempt_to_mistakes() set search_path = '';

-- Only fired by the auth.users trigger; never callable over the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Ownership checks are used by RLS policies for signed-in users; they only answer
-- "is this row mine?", so signed-in users keep EXECUTE but anonymous callers lose it.
revoke execute on function public.owns_unit(uuid) from public, anon;
revoke execute on function public.owns_chapter(uuid) from public, anon;
revoke execute on function public.owns_question(uuid) from public, anon;
revoke execute on function public.owns_flashcard(uuid) from public, anon;
grant execute on function public.owns_unit(uuid) to authenticated;
grant execute on function public.owns_chapter(uuid) to authenticated;
grant execute on function public.owns_question(uuid) to authenticated;
grant execute on function public.owns_flashcard(uuid) to authenticated;
