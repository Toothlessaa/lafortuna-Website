-- ============================================================================
-- Achievement seed data
-- ============================================================================
-- Populates the achievements table with sample recognitions.
-- Safe to re-run (uses on conflict do nothing).
-- ============================================================================

insert into public.achievements (full_name, category, achievement, year, photo_url, sort_order) values
  ('Maria Santos', 'Student', 'Valedictorian, La Fortuna National High School Class of 2025', '2025', 'https://picsum.photos/seed/maria-santos/300/300', 1),
  ('Juan Dela Cruz', 'Student', 'First Place, Regional Science Fair 2025', '2025', 'https://picsum.photos/seed/juan-dc/300/300', 2),
  ('Roberto Mendoza', 'Athlete', 'Gold Medalist, Palarong Pambansa 2025 - 100m Dash', '2025', 'https://picsum.photos/seed/roberto-mendoza/300/300', 3),
  ('Angela Reyes', 'Athlete', 'Champion, Barangay Basketball League 2025', '2025', 'https://picsum.photos/seed/angela-reyes/300/300', 4),
  ('Lola Carmen Garcia', 'Volunteer', '10 Years of Service - Barangay Feeding Program Coordinator', '2025', 'https://picsum.photos/seed/carmen-garcia/300/300', 5),
  ('Barangay Clean-Up Brigade', 'Volunteer', 'Most Outstanding Volunteer Group, 2025 Peace & Order Awards', '2025', 'https://picsum.photos/seed/cleanup-brigade/300/300', 6),
  ('Capt. Roberto Lim', 'Outstanding Citizen', 'Lifetime Achievement Award for Public Service', '2025', 'https://picsum.photos/seed/roberto-lim/300/300', 7),
  ('Dr. Maria Flores', 'Outstanding Citizen', 'Exemplary Service in Community Health and Medicine', '2024', 'https://picsum.photos/seed/maria-flores/300/300', 8)
on conflict (id) do nothing;
