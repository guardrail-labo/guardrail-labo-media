-- Submissions received before the form collected an address retain NULL.
ALTER TABLE experiment_requests ADD COLUMN email TEXT
  CHECK (email IS NULL OR length(email) BETWEEN 3 AND 254);
