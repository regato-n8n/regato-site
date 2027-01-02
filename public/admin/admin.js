// Painel: elementos criados com textContent, sem HTML vindo de dados.
const app = document.getElementById('app'), toastEl = document.getElementById('toast');
let S, tab = location.hash.slice(1) || 'cadastros', dirty = false;

function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v; else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return el;
}
let tt;
const toast = (m, bad) => { toastEl.textContent = m; toastEl.className = `on${bad ? ' bad' : ''}`; clearTimeout(tt); tt = setTimeout(() => { toastEl.className = ''; }, bad ? 7000 : 3500); };

async function api(method, path, body) {
  const file = body instanceof Blob;
  const r = await fetch(`/api/admin/${path}`, { method, headers: { 'X-Regato': '1', ...(body && !file && { 'Content-Type': 'application/json' }) }, body: file ? body : body && JSON.stringify(body) }).catch(() => { throw new Error('Sem conexão com o servidor.'); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && !/^(login|setup)$/.test(path)) boot();
  if (!r.ok) throw new Error(d.error || 'Algo deu errado.');
  return d;
}
/** Executa a ação do botão, trava durante o processo e mostra o resultado. */
const act = (fn, ok) => async e => {
  e.preventDefault?.();
  const b = e.submitter || e.currentTarget; if (b instanceof HTMLButtonElement) b.disabled = true;
  try { const r = await fn(e); const m = typeof ok === 'function' ? ok(r) : ok; if (m) toast(m); } catch (x) { toast(x.message, true); } finally { b.disabled = false; }
};
const save = (path, get, msg = 'Alterações salvas.') => act(async () => { S = await api('PUT', path, get()); dirty = false; render(); }, msg);

const field = (label, value, set, { type = 'line', help, attrs = {} } = {}) => {
  const input = type === 'text' ? h('textarea', { value, ...attrs }) : h('input', { type: 'text', value, ...attrs });
  input.addEventListener('input', () => { dirty = true; set(input.value); });
  return h('label.f', {}, h('span', {}, label), input, help && h('small', {}, help));
};
const check = (label, value, set) => h('label.chk', {}, h('input', { type: 'checkbox', checked: value, onchange: e => { dirty = true; set(e.target.checked); } }), h('span', {}, label));
const button = (t, onclick, cls = 'btn') => h(`button.${cls.replaceAll(' ', '.')}`, { type: 'button', onclick }, t);
const head = (t, p) => [h('h1', {}, t), h('p.lead', {}, p)];
const pick = (label, accept, onfile) => h('label.btn.alt.small.pick', {}, label, h('input', { type: 'file', accept, 'aria-label': label, onchange: act(async e => { const f = e.target.files[0]; if (!f) return; e.target.value = ''; await onfile(f); }) }));

// ---------- telas ----------
const views = {
  cadastros: ['Cadastros', async () => {
    const { leads, mailReady } = await api('GET', 'leads');
    const pend = leads.filter(l => l.mail !== 'enviado').length;
    const rows = [['tipo_material', 'Material'], ['telefone', 'Telefone'], ['email', 'E-mail'], ['quantidade', 'Quantidade'], ['descricao', 'Descrição']];
    const csv = () => {
      const q = v => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`;
      const text = '\ufeff' + [['Data', 'Nome', 'Sobrenome', ...rows.map(r => r[1])], ...leads.map(l => [new Date(l.created).toLocaleString('pt-BR'), l.nome, l.sobrenome, ...rows.map(r => l[r[0]])])].map(r => r.map(q).join(';')).join('\r\n');
      const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: 'cadastros-regato.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    return [...head('Cadastros', 'Tudo o que chega pelo formulário fica guardado aqui, mesmo se o e-mail falhar.'),
      !mailReady && h('div.warn', {}, h('b', {}, 'O envio por e-mail ainda não está ligado. '), 'Os cadastros estão sendo guardados e serão enviados assim que você configurar a conta.', h('br'), button('Configurar o e-mail', () => go('email'), 'btn small')),
      mailReady && pend > 0 && h('div.warn', {}, `${pend} cadastro(s) aguardando envio por e-mail. O sistema tenta de novo sozinho.`, h('br'), button('Tentar agora', act(async () => { const r = await api('POST', 'resend'); await render(); return r; }, r => `${r.sent} enviado(s), ${r.left} pendente(s).`), 'btn small')),
      h('div.box', {}, leads.length ? leads.map(l => h('article.lead-item', {},
        h('h3', {}, `${l.nome} ${l.sobrenome}`, h(`span.tag${l.mail === 'enviado' ? '' : '.p'}`, {}, `${new Date(l.created).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}, e-mail ${l.mail}`)),
        h('dl', {}, rows.filter(r => l[r[0]]).map(r => [h('dt', {}, r[1]), h('dd', {}, l[r[0]])])),
        button('Excluir', act(async () => { if (!confirm(`Excluir o cadastro de ${l.nome}? Não dá para desfazer.`)) return false; await api('DELETE', `leads/${l.id}`); await render(); return true; }, r => r && 'Cadastro excluído.'), 'btn red small')))
        : h('p', {}, 'Nenhum cadastro ainda.')),
      leads.length > 0 && button('Baixar planilha (CSV)', csv, 'btn alt')];
  }],

  textos: ['Textos', () => {
    const v = { ...S.texts };
    return [...head('Textos', 'Abra a seção, edite e salve. A página muda na hora.'),
      S.groups.map(g => h('details.box', {}, h('summary', {}, g.title), g.fields.map(f => field(f.label, v[f.key], x => { v[f.key] = x; }, { type: f.type })),
        button('Voltar esta seção ao texto original', () => { g.fields.forEach(f => { v[f.key] = S.defaults.texts[f.key]; }); S.texts = v; dirty = true; render(); toast('Texto original carregado. Salve para publicar.'); }, 'btn alt small'))),
      bar(save('settings/texts', () => v))];
  }],

  perguntas: ['Perguntas', () => {
    const list = S.faq;
    const move = (i, d) => { [list[i], list[i + d]] = [list[i + d], list[i]]; dirty = true; render(); };
    return [...head('Perguntas frequentes', 'Edite, reordene, inclua ou remova perguntas.'),
      list.map((x, i) => h('div.box', {}, field('Pergunta', x.q, t => { x.q = t; }), field('Resposta', x.a, t => { x.a = t; }, { type: 'text' }),
        h('div.acts', {}, i > 0 && button('Subir', () => move(i, -1), 'btn alt small'), i < list.length - 1 && button('Descer', () => move(i, 1), 'btn alt small'), button('Remover', () => { list.splice(i, 1); dirty = true; render(); }, 'btn red small')))),
      button('Adicionar pergunta', () => { list.push({ q: '', a: '' }); dirty = true; render(); }, 'btn alt'),
      bar(save('settings/faq', () => list))];
  }],

  imagens: ['Logo e imagens', () => {
    const up = async (path, f) => { S = await api('PUT', path, f); render(); toast('Imagem publicada.'); };
    const del = (path, m) => act(async () => { S = await api('DELETE', path); render(); }, m);
    return [...head('Logo e imagens', 'A troca é publicada assim que o envio termina.'),
      h('div.box', {}, h('h2', {}, 'Logo'), h('p', {}, 'PNG, SVG ou WebP, de preferência com fundo transparente. Ela aparece sobre fundo escuro.'),
        h('div.logo-box', {}, S.logo.url ? h('img', { src: S.logo.url, alt: 'Logo atual' }) : h('b', {}, 'Regato Minérios')),
        h('div.acts', {}, pick('Enviar nova logo', '.png,.svg,.webp', f => up('logo', f)), S.logo.mode !== 'padrao' && button('Usar a logo original', del('logo/padrao', 'Logo original de volta.'), 'btn alt small'), S.logo.mode !== 'texto' && button('Usar só o nome em texto', del('logo/texto', 'Nome em texto ativado.'), 'btn alt small'))),
      h('div.box', {}, h('h2', {}, 'Fotos'), h('p', {}, 'PNG, JPG ou WebP, até 15 MB. O site reduz o peso automaticamente.'),
        h('div.imgs', {}, S.slots.map(s => h('figure', {}, h('img', { src: s.url, alt: '', loading: 'lazy' }), h('figcaption', {}, s.label, h('small', {}, s.ratio)),
          h('div.acts', {}, pick('Trocar', '.png,.jpg,.jpeg,.webp', f => up(`image/${s.key}`, f)), s.custom && button('Original', del(`image/${s.key}`, 'Foto original de volta.'), 'btn alt small'))))))];
  }],

  email: ['E-mail', () => {
    const m = S.mail, c = { ...S.smtp, pass: '' }, env = S.smtp.source === 'env';
    const frame = h('iframe', { title: 'Prévia do e-mail' }), subj = h('b');
    let last = null, timer;
    const preview = async () => { try { const r = await api('POST', 'mail-preview', m); subj.textContent = r.subject; frame.src = r.url; } catch (e) { subj.textContent = e.message; } };
    const ch = k => x => { m[k] = x; clearTimeout(timer); timer = setTimeout(preview, 500); };
    const txt = (label, k, type, help) => { const el = field(label, m[k], ch(k), { type, help }); const i = el.querySelector('input,textarea'); i.addEventListener('focus', () => { last = i; }); return el; };
    const insert = v => { if (!last) return toast('Clique primeiro no campo onde a variável deve entrar.', true); last.setRangeText(v, last.selectionStart, last.selectionEnd, 'end'); last.dispatchEvent(new Event('input')); last.focus(); };
    const order = h('ul.order');
    const drawOrder = () => order.replaceChildren(...m.fields.map((f, i) => h('li', {},
      h('input', { type: 'checkbox', checked: f.show, 'aria-label': `Mostrar ${f.label}`, onchange: e => { f.show = e.target.checked; ch('fields')(m.fields); } }),
      h('input', { type: 'text', value: f.label, 'aria-label': 'Nome do campo no e-mail', oninput: e => { f.label = e.target.value; ch('fields')(m.fields); } }),
      ...[[-1, 'Subir'], [1, 'Descer']].map(([d, t]) => h('button.btn.alt.small', { type: 'button', disabled: !m.fields[i + d], onclick: () => { [m.fields[i], m.fields[i + d]] = [m.fields[i + d], m.fields[i]]; drawOrder(); ch('fields')(m.fields); } }, t)))));
    drawOrder(); preview();
    const color = (l, k) => field(l, m[k], ch(k), { attrs: { type: 'color' } });
    return [...head('E-mail', 'Ligue a conta que envia e personalize a mensagem que você recebe a cada cadastro.'),
      h('details.box', { open: !S.mailReady }, h('summary', {}, S.mailReady ? 'Conta de envio: ligada' : 'Conta de envio: falta configurar'),
        env ? h('p', {}, 'A conta vem das variáveis de ambiente do servidor (SMTP_USER e SMTP_PASS). Para alterar, edite as variáveis na VPS.') : h('form', { onsubmit: act(async () => { S = await api('PUT', 'smtp', c); dirty = false; render(); }, 'Conta salva. Envie um teste para confirmar.') },
          h('p.lead', {}, 'No Gmail: ative a verificação em duas etapas e crie uma ', h('a', { href: 'https://myaccount.google.com/apppasswords', target: '_blank', rel: 'noopener' }, 'senha de app'), '. Use essa senha aqui, não a senha normal da conta. Ela fica cifrada e não volta a ser exibida.'),
          h('div.row', {}, field('E-mail que envia', c.user, x => { c.user = x; }, { attrs: { type: 'email', required: true, autocomplete: 'off' } }), field('Senha de app', '', x => { c.pass = x; }, { attrs: { type: 'password', autocomplete: 'new-password', placeholder: S.smtp.hasPass ? 'Salva. Preencha só para trocar.' : '' } })),
          h('div.row', {}, field('Servidor SMTP', c.host, x => { c.host = x; }), field('Porta', c.port, x => { c.port = x; }, { attrs: { inputmode: 'numeric' } })),
          h('button.btn', { type: 'submit' }, 'Salvar conta')),
        S.mailReady && h('div.acts', {}, h('p'), button('Enviar e-mail de teste', act(() => api('POST', 'mail-test'), r => `Teste enviado para ${r.to}.`), 'btn alt'))),
      h('div.mail', {}, h('div', {},
        h('div.box', {}, h('h2', {}, 'Mensagem'), h('p', {}, 'Clique em um campo e depois na variável para inserir. {{dados}} coloca a tabela completa.'),
          h('div.chips', {}, ['nome', 'sobrenome', 'telefone', 'email', 'tipo_material', 'quantidade', 'descricao', 'dados'].map(v => button(`{{${v}}}`, () => insert(`{{${v}}}`), 'chip'))),
          txt('Nome do remetente', 'fromName'), txt('Destinatário', 'to', 'line', 'Para mais de um, separe por vírgula.'), txt('Assunto', 'subject'), txt('Título da mensagem', 'title'), txt('Texto de apresentação', 'intro', 'text'), txt('Corpo do e-mail', 'body', 'text'), txt('Mensagem de encerramento', 'closing', 'text'), txt('Assinatura', 'signature', 'text')),
        h('div.box', {}, h('h2', {}, 'Ordem das informações'), h('p', {}, 'Vale para a tabela inserida por {{dados}}.'), order),
        h('div.box', {}, h('h2', {}, 'Aparência'), h('div.row', {}, color('Cor do topo', 'headerColor'), color('Cor de destaque', 'accentColor')), check('Mostrar a logo no topo', m.showLogo, ch('showLogo')))),
        h('div.box.prev', {}, h('h2', {}, 'Prévia'), h('p', {}, 'Dados de exemplo. Atualiza enquanto você edita.'), subj, frame)),
      bar(save('settings/mail', () => m, 'Modelo de e-mail salvo.'), button('Carregar modelo original', () => { S.mail = structuredClone(S.defaults.mail); dirty = true; render(); }, 'btn alt'))];
  }],

  config: ['Contato e integrações', () => {
    const v = S.site, set = k => x => { v[k] = x; };
    return [...head('Contato e integrações', 'Campos vazios não aparecem na página.'),
      h('div.box', {}, h('h2', {}, 'Contato'),
        field('Número do WhatsApp', v.whatsapp, set('whatsapp'), { help: 'Código do país, DDD e número. Exemplo: 55 11 99999-9999. O botão flutuante aparece depois de salvar.', attrs: { inputmode: 'tel' } }),
        field('Mensagem inicial do WhatsApp', v.whatsappMsg, set('whatsappMsg')), field('E-mail exibido no rodapé', v.contactEmail, set('contactEmail'), { attrs: { type: 'email' } })),
      h('div.box', {}, h('h2', {}, 'Redes sociais'), h('p', {}, 'Os ícones aparecem no rodapé. Deixe o campo vazio para esconder o ícone.'),
        h('div.row', {}, field('Instagram', v.instagram, set('instagram'), { help: 'Link do perfil ou só o nome de usuário.', attrs: { placeholder: '@usuario' } }), field('Facebook', v.facebook, set('facebook'), { help: 'Link da página ou só o nome de usuário.', attrs: { placeholder: 'facebook.com/pagina' } }))),
      h('div.box', {}, h('h2', {}, 'Medição'), h('p', {}, 'Ao preencher um dos IDs, o aviso de cookies passa a aparecer. Nada é medido sem o aceite do visitante.'),
        h('div.row', {}, field('Google Analytics 4', v.ga4, set('ga4'), { attrs: { placeholder: 'G-XXXXXXXXXX' } }), field('Meta Pixel', v.pixel, set('pixel'), { attrs: { placeholder: 'Somente números' } }))),
      h('div.box', {}, h('h2', {}, 'Google e dados'), check('Permitir que o site apareça no Google. Deixe desligado enquanto estiver no endereço de testes.', v.indexable, set('indexable')),
        field('Guardar cadastros por quantos dias', v.retentionDays, set('retentionDays'), { help: 'Depois desse prazo eles são excluídos. A política de privacidade mostra este número.', attrs: { inputmode: 'numeric' } })),
      bar(save('settings/site', () => v))];
  }],

  senha: ['Senha', () => {
    const v = {};
    return [...head('Senha do painel', 'Ao trocar, todos os acessos abertos são encerrados, menos o seu.'),
      h('form.box', { onsubmit: act(async () => { await api('POST', 'password', v); dirty = false; render(); }, 'Senha alterada.') },
        field('Senha atual', '', x => { v.current = x; }, { attrs: { type: 'password', autocomplete: 'current-password', required: true } }),
        field('Nova senha', '', x => { v.next = x; }, { help: 'Mínimo de 10 caracteres.', attrs: { type: 'password', autocomplete: 'new-password', minLength: 10, required: true } }),
        h('button.btn', { type: 'submit' }, 'Trocar senha'))];
  }],
};
const bar = (onsave, ...more) => h('div.bar', {}, button('Salvar alterações', onsave), ...more, h('a', { href: '/', target: '_blank' }, 'Ver a página'));

function go(t) {
  if (dirty && !confirm('Há alterações não salvas. Sair sem salvar?')) return;
  const reload = dirty; dirty = false; tab = t; history.replaceState(null, '', `#${t}`); scrollTo(0, 0);
  if (reload) api('GET', 'state').then(s => { S = s; render(); }); else render();
}
async function render() {
  if (!views[tab]) tab = 'cadastros';
  const keep = scrollY, openSet = new Set([...document.querySelectorAll('details[open] summary')].map(s => s.textContent));
  const content = await views[tab][1]();
  const main = h('main.main', {}, content);
  main.querySelectorAll('details').forEach(d => { if (openSet.has(d.querySelector('summary').textContent)) d.open = true; });
  app.replaceChildren(h('div.shell', {}, h('nav.side', { 'aria-label': 'Painel' }, h('strong', {}, 'Regato Minérios'),
    Object.entries(views).map(([k, [l]]) => h('button', { type: 'button', 'aria-current': k === tab ? 'page' : null, onclick: () => go(k) }, l)),
    h('button.end', { type: 'button', onclick: act(async () => { await api('POST', 'logout', {}); dirty = false; boot(); }) }, 'Sair')), main));
  scrollTo(0, keep);
}
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

async function boot() {
  const s = await api('GET', 'session');
  if (s.authed) { S = await api('GET', 'state'); return render(); }
  const v = {}, first = s.setup;
  const pw = (l, k, ac, help) => field(l, '', x => { v[k] = x; }, { help, attrs: { type: 'password', autocomplete: ac, required: true } });
  app.replaceChildren(h('main.gate', {}, h('form', { onsubmit: act(async () => { await api('POST', first ? 'setup' : 'login', v); dirty = false; await boot(); }) },
    h('h1', {}, first ? 'Primeiro acesso' : 'Painel da Regato Minérios'),
    first && h('p', {}, 'Digite o código que aparece no log do servidor e crie a senha do painel.'),
    first && field('Código de primeiro acesso', '', x => { v.code = x; }, { attrs: { required: true, autocomplete: 'off' } }),
    pw(first ? 'Crie uma senha' : 'Senha', 'password', first ? 'new-password' : 'current-password', first && 'Mínimo de 10 caracteres. Só você deve conhecê-la.'),
    h('button.btn', { type: 'submit' }, first ? 'Criar senha e entrar' : 'Entrar'))));
  dirty = false;
}
boot().catch(e => toast(e.message, true));
