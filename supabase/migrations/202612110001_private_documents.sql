-- Authenticated users own the documents under their own UUID prefix.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'account-documents', 'account-documents', false, 5242880,
  array['application/pdf', 'image/jpeg', 'image/png']::text[]
)
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Read own ValueSpot documents" on storage.objects;
create policy "Read own ValueSpot documents"
on storage.objects for select to authenticated
using (
  bucket_id = 'account-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Upload own ValueSpot documents" on storage.objects;
create policy "Upload own ValueSpot documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'account-documents'
  and array_length(storage.foldername(name), 1) = 1
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and storage.filename(name) ~ '^(identity|address|other)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png)$'
);

drop policy if exists "Delete own ValueSpot documents" on storage.objects;
create policy "Delete own ValueSpot documents"
on storage.objects for delete to authenticated
using (
  bucket_id = 'account-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
