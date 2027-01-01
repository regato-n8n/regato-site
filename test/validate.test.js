import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePhone, parseLead } from '../src/validate.js';

test('telefones aceitos', () => {
  assert.equal(parsePhone('(11) 99999-9999'), '(11) 99999-9999'); // exemplo do briefing
  assert.equal(parsePhone('(11) 98765-4321'), '(11) 98765-4321');
  assert.equal(parsePhone('2133334444'), '(21) 3333-4444');
  assert.equal(parsePhone('+55 11 98765-4321'), '+55 (11) 98765-4321');
  assert.equal(parsePhone('+351 912 345 678'), '+351912345678');
});
test('telefones recusados', () => {
  for (const v of ['', '98765-4321', '(20) 98765-4321', '(11) 88765-4321', '(11) 9876-54', 'abc', '+1']) assert.equal(parsePhone(v), null, v);
});
const ok = { nome: 'Ana', sobrenome: 'Silva', telefone: '11987654321', tipo_material: 'Catalisadores', consentimento: true };
test('e-mail é opcional, mas validado quando preenchido', () => {
  assert.equal(parseLead(ok).email, '');
  assert.throws(() => parseLead({ ...ok, email: 'x@' }), e => !!e.extra.errors.email);
});
test('campos obrigatórios', () => {
  assert.throws(() => parseLead({}), e => ['nome', 'sobrenome', 'telefone', 'tipo_material', 'consentimento'].every(k => e.extra.errors[k]));
});
