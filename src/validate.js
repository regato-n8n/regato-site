import { HttpError } from './util.js';

export const MATERIAIS = ['Catalisadores', 'Sucatas eletrônicas', 'Catalisadores e sucatas eletrônicas', 'Outros materiais'];
const DDD = new Set('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '));

/** Devolve o telefone formatado ou null se for inválido. */
export function parsePhone(raw) {
  const v = String(raw ?? '').trim();
  if (!/^\+?[\d\s().-]{8,24}$/.test(v)) return null;
  let d = v.replace(/\D/g, '');
  const intl = v.startsWith('+');
  if (intl && !d.startsWith('55')) return d.length >= 8 && d.length <= 15 && d[0] !== '0' ? `+${d}` : null;
  if (intl) d = d.slice(2);
  if (!DDD.has(d.slice(0, 2)) || !/^\d{2}(9\d{8}|[2-5]\d{7})$/.test(d)) return null;
  const n = d.slice(2);
  return `${intl ? '+55 ' : ''}(${d.slice(0, 2)}) ${n.slice(0, -4)}-${n.slice(-4)}`;
}

export const validEmail = v => v.length <= 160 && /^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[a-z]{2,}$/i.test(v);
// Remove caracteres de controle; quebras de linha só onde fazem sentido.
const clean = (v, max, multi) => String(v ?? '').replace(multi ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

export function parseLead(b) {
  const errors = {};
  const lead = {
    nome: clean(b.nome, 80), sobrenome: clean(b.sobrenome, 80), telefone: parsePhone(b.telefone),
    email: clean(b.email, 160), tipo_material: clean(b.tipo_material, 60),
    quantidade: clean(b.quantidade, 120), descricao: clean(b.descricao, 2000, true),
  };
  if (lead.nome.length < 2) errors.nome = 'Informe seu nome.';
  if (lead.sobrenome.length < 2) errors.sobrenome = 'Informe seu sobrenome.';
  if (!lead.telefone) errors.telefone = 'Informe um telefone válido com DDD, como (11) 99999-9999.';
  if (lead.email && !validEmail(lead.email)) errors.email = 'Confira o e-mail ou deixe o campo em branco.';
  if (!MATERIAIS.includes(lead.tipo_material)) errors.tipo_material = 'Escolha o tipo de material.';
  if (b.consentimento !== true) errors.consentimento = 'Marque a autorização para podermos entrar em contato.';
  if (Object.keys(errors).length) throw new HttpError(422, 'Confira os campos destacados.', { errors });
  return lead;
}
