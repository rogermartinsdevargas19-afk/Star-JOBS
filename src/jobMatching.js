export const EDUCATION = [
  'Ensino fundamental incompleto',
  'Ensino fundamental completo',
  'Ensino médio incompleto',
  'Ensino médio completo',
  'Ensino técnico',
  'Ensino superior incompleto',
  'Ensino superior completo'
];

export function ageFromDate(date, today = new Date()) {
  if (!date) return '';
  const born = new Date(date + 'T12:00:00');
  if (Number.isNaN(born.getTime()) || born > today) return '';
  let age = today.getFullYear() - born.getFullYear();
  const month = today.getMonth() - born.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < born.getDate())) age--;
  return age >= 0 && age <= 110 ? String(age) : '';
}

export function getAge(profile, today = new Date()) {
  return Number(ageFromDate(profile?.birthDate, today) || 0);
}

export function isEligible(job, profile, today = new Date()) {
  const age = getAge(profile, today);
  if (!age || age < 14) return false;
  if (age < 18) return job.type === 'Jovem Aprendiz' && age <= 24;
  if (age < job.ageMin || age > job.ageMax) return false;

  const educationIndex = EDUCATION.indexOf(profile?.education);
  if (educationIndex >= 0 && educationIndex < job.education) return false;
  if (job.mode === 'Presencial' && profile?.onsite === 'Não') return false;
  if (job.mode === 'Remoto' && profile?.remote === 'Não') return false;
  if (job.mode === 'Híbrido' && profile?.onsite === 'Não' && profile?.remote === 'Não') return false;
  if (profile?.city && profile?.otherRegion === 'Não' && job.mode !== 'Remoto' &&
      !job.city.toLowerCase().includes(profile.city.toLowerCase())) return false;
  return true;
}

export function compatibility(job, profile, today = new Date()) {
  let score = 35;
  const age = getAge(profile, today);
  if (age >= job.ageMin && age <= job.ageMax) score += 20;
  if (profile?.interests?.some(i => job.interests.includes(i))) score += 20;
  if (profile?.city && job.city.toLowerCase().includes(profile.city.toLowerCase())) score += 10;
  if (profile?.availability?.some(a => job.schedule.includes(a))) score += 10;
  const educationIndex = EDUCATION.indexOf(profile?.education);
  if (educationIndex >= job.education) score += 10;
  if ((job.mode === 'Remoto' && profile?.remote === 'Sim') ||
      (job.mode === 'Presencial' && profile?.onsite === 'Sim') ||
      (job.mode === 'Híbrido' && (profile?.onsite === 'Sim' || profile?.remote === 'Sim'))) score += 5;
  return Math.min(score, 99);
}
