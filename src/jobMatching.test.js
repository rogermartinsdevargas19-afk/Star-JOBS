import test from 'node:test';
import assert from 'node:assert/strict';
import { ageFromDate, getAge, isEligible } from './jobMatching.js';

const today = new Date('2026-11-30T12:00:00');
const apprentice = { type:'Jovem Aprendiz', ageMin:14, ageMax:24, education:0, mode:'Presencial', city:'Porto Alegre, RS' };
const junior = { type:'Júnior', ageMin:18, ageMax:30, education:2, mode:'Presencial', city:'Porto Alegre, RS' };
const base = { education:'Ensino médio completo', onsite:'Sim', remote:'Sim', otherRegion:'Não', city:'Porto Alegre', interests:[], availability:[] };

test('calcula idade usando nascimento e ignora idade digitada', () => {
  assert.equal(ageFromDate('2010-11-30', today), '16');
  assert.equal(getAge({ birthDate:'2010-11-30', age:'25' }, today), 16);
});

test('não recomenda vagas sem data de nascimento válida ou para menores de 14', () => {
  assert.equal(isEligible(apprentice, { ...base, birthDate:'' }, today), false);
  assert.equal(isEligible(apprentice, { ...base, birthDate:'2013-11-30' }, today), false);
});

test('menores de 18 recebem apenas aprendizagem profissional', () => {
  const profile = { ...base, birthDate:'2010-11-30' };
  assert.equal(isEligible(apprentice, profile, today), true);
  assert.equal(isEligible(junior, profile, today), false);
});

test('a partir dos 18 anos considera faixa etária e escolaridade mínima', () => {
  const profile = { ...base, birthDate:'2008-11-30' };
  assert.equal(isEligible(junior, profile, today), true);
  assert.equal(isEligible({ ...junior, education:5 }, profile, today), false);
});

test('respeita preferência de modalidade e localização', () => {
  const profile = { ...base, birthDate:'2005-11-30', onsite:'Não', otherRegion:'Não' };
  assert.equal(isEligible(junior, profile, today), false);
  assert.equal(isEligible({ ...junior, mode:'Remoto', city:'Remoto · Brasil' }, profile, today), true);
});
