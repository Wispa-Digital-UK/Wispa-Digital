-- The company inbox is info@. Site settings still held the old hello@ address, which went out
-- in email footers and as the reply-to. Only the old value is replaced, so a later edit stays.
update site_settings
   set contact_email = 'info@wispadigital.com', updated_at = now()
 where id = 1 and contact_email = 'hello@wispadigital.com';
