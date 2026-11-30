-- Allow candidates to withdraw an application they submitted.
ALTER TABLE job_applications DROP CONSTRAINT IF EXISTS job_applications_status_check;
ALTER TABLE job_applications ADD CONSTRAINT job_applications_status_check
  CHECK (status IN ('Enviada','Em análise','Entrevista','Aprovada','Recusada','Cancelada'));
