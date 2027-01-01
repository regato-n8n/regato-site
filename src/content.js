// Única fonte dos textos editáveis: alimenta a página e monta os campos do painel.
// tipo: 'line' (uma linha) ou 'text' (várias linhas)
const f = (key, label, value, type = 'line') => ({ key, label, value, type });

export const GROUPS = [
  { id: 'abertura', title: 'Abertura', fields: [
    f('hero.titulo1', 'Título, primeira frase', 'Seu material tem valor.'),
    f('hero.titulo2', 'Título, segunda frase', 'Nós queremos negociar com você.'),
    f('hero.texto', 'Apresentação', 'A Regato Minérios negocia catalisadores usados e sucatas eletrônicas com pessoas físicas e empresas. Conte o que você tem e fale com a nossa equipe.', 'text'),
    f('hero.botao', 'Botão principal', 'Quero vender meus materiais'),
  ] },
  { id: 'materiais', title: 'Materiais', fields: [
    f('mat.titulo', 'Título', 'Materiais que negociamos'),
    f('mat.texto', 'Texto', 'Da peça que sobrou na oficina ao lote de equipamentos que a empresa aposentou.', 'text'),
    f('mat.cat.titulo', 'Catalisadores: título', 'Catalisadores'),
    f('mat.cat.texto', 'Catalisadores: texto', 'O catalisador automotivo usado ainda concentra materiais que podem ser recuperados. Se você tem peças guardadas, informe o tipo e a quantidade aproximada para iniciarmos a conversa.', 'text'),
    f('mat.cat.botao', 'Catalisadores: botão', 'Oferecer catalisadores'),
    f('mat.ele.titulo', 'Sucatas: título', 'Sucatas eletrônicas'),
    f('mat.ele.texto', 'Sucatas: texto', 'Não só placas. Equipamentos completos que saíram de uso também entram na negociação.', 'text'),
    f('mat.ele.1t', 'Sucatas, item 1', 'Placas eletrônicas'),
    f('mat.ele.1d', 'Sucatas, item 1: descrição', 'Placas de computadores, de equipamentos de rede e de aparelhos em geral.', 'text'),
    f('mat.ele.2t', 'Sucatas, item 2', 'Computadores completos'),
    f('mat.ele.2d', 'Sucatas, item 2: descrição', 'Gabinetes, servidores e estações de trabalho, avulsos ou em lote.', 'text'),
    f('mat.ele.3t', 'Sucatas, item 3', 'Notebooks'),
    f('mat.ele.3d', 'Sucatas, item 3: descrição', 'Aparelhos usados, antigos ou que sobraram de uma renovação.', 'text'),
    f('mat.ele.4t', 'Sucatas, item 4', 'Outros equipamentos'),
    f('mat.ele.4d', 'Sucatas, item 4: descrição', 'Fontes, discos rígidos, celulares, cabos e periféricos. Descreva o que você tem.', 'text'),
    f('mat.ele.botao', 'Sucatas: botão', 'Oferecer sucatas eletrônicas'),
  ] },
  { id: 'carrossel', title: 'Carrossel', fields: [
    f('car.titulo', 'Título', 'Reciclagem industrial de perto'),
    f('car.1', 'Legenda 1', 'Processamento de materiais'),
    f('car.2', 'Legenda 2', 'Sucatas eletrônicas'),
    f('car.3', 'Legenda 3', 'Catalisadores usados'),
  ] },
  { id: 'sustentabilidade', title: 'Sustentabilidade', fields: [
    f('sus.titulo', 'Título', 'O que volta para a indústria não precisa sair da natureza.'),
    f('sus.1t', 'Tópico 1', 'Catalisadores têm segunda vida'),
    f('sus.1d', 'Tópico 1: texto', 'Catalisadores automotivos costumam conter metais como platina, paládio e ródio. A reciclagem permite recuperar parte desses metais em vez de perdê-los no descarte.', 'text'),
    f('sus.2t', 'Tópico 2', 'Recuperar também é produzir'),
    f('sus.2d', 'Tópico 2: texto', 'Metais, plásticos e outros materiais separados da forma correta podem retornar à cadeia produtiva como matéria-prima.', 'text'),
    f('sus.3t', 'Tópico 3', 'Sucata eletrônica não é lixo comum'),
    f('sus.3d', 'Tópico 3: texto', 'Placas, computadores e notebooks reúnem cobre, alumínio e diversos componentes reaproveitáveis. Reciclar mantém esse material em circulação.', 'text'),
    f('sus.4t', 'Tópico 4', 'Menos descarte inadequado'),
    f('sus.4d', 'Tópico 4: texto', 'Equipamentos eletrônicos podem conter substâncias que contaminam o solo e a água. Encaminhar o que está parado evita que ele termine no lugar errado.', 'text'),
    f('sus.5t', 'Tópico 5', 'Um ganho para o meio ambiente'),
    f('sus.5d', 'Tópico 5: texto', 'Cada material reaproveitado ajuda a reduzir o volume de resíduos e a pressão sobre os recursos naturais.', 'text'),
  ] },
  { id: 'compromisso', title: 'Nosso compromisso', fields: [
    f('com.titulo', 'Título', 'Nosso compromisso'),
    f('com.texto', 'Texto', 'Negócio bom é o que os dois lados querem repetir.', 'text'),
    f('com.1t', 'Valor 1', 'Lealdade'),
    f('com.1d', 'Valor 1: texto', 'Construímos relações comerciais duradouras, com respeito e valorização de cada fornecedor.', 'text'),
    f('com.2t', 'Valor 2', 'Transparência'),
    f('com.2d', 'Valor 2: texto', 'Mantemos negociações claras, com informações apresentadas de maneira compreensível.', 'text'),
    f('com.3t', 'Valor 3', 'Honestidade'),
    f('com.3d', 'Valor 3: texto', 'Trabalhamos com integridade e respeito em todas as relações comerciais.', 'text'),
    f('com.4t', 'Valor 4', 'Responsabilidade ambiental'),
    f('com.4d', 'Valor 4: texto', 'Valorizamos a reciclagem e o encaminhamento adequado dos materiais, por um futuro mais sustentável.', 'text'),
  ] },
  { id: 'processo', title: 'Como funciona', fields: [
    f('pro.titulo', 'Título', 'Como funciona?'),
    f('pro.1t', 'Etapa 1', 'Cadastre seu material'),
    f('pro.1d', 'Etapa 1: texto', 'Informe seus dados e os materiais que deseja negociar.', 'text'),
    f('pro.2t', 'Etapa 2', 'Nossa equipe analisa'),
    f('pro.2d', 'Etapa 2: texto', 'Recebemos suas informações e entramos em contato.', 'text'),
    f('pro.3t', 'Etapa 3', 'Inicie sua negociação'),
    f('pro.3d', 'Etapa 3: texto', 'Conversamos sobre os materiais e as possibilidades comerciais.', 'text'),
    f('pro.botao', 'Botão', 'Cadastrar meu material'),
  ] },
  { id: 'formulario', title: 'Formulário', fields: [
    f('for.titulo', 'Título', 'Tem materiais para negociar? Fale com a Regato Minérios.'),
    f('for.texto', 'Subtítulo', 'Preencha seus dados e conte para nossa equipe quais materiais você tem disponíveis.', 'text'),
    f('for.consentimento', 'Texto da autorização', 'Autorizo o uso dos meus dados para contato sobre a negociação dos materiais.', 'text'),
    f('for.botao', 'Botão', 'Enviar meu cadastro'),
    f('for.sucessoTitulo', 'Sucesso: título', 'Cadastro recebido.'),
    f('for.sucesso', 'Sucesso: texto', 'Suas informações chegaram à Regato Minérios. Nossa equipe vai analisar os materiais e entrar em contato pelo telefone informado.', 'text'),
  ] },
  { id: 'rodape', title: 'Rodapé', fields: [
    f('rod.texto', 'Apresentação', 'A Regato Minérios negocia catalisadores usados e sucatas eletrônicas com pessoas físicas e empresas, valorizando a reciclagem e relações comerciais transparentes.', 'text'),
  ] },
  { id: 'seo', title: 'Google e redes sociais', fields: [
    f('seo.titulo', 'Título no Google', 'Venda de catalisadores usados e sucata eletrônica | Regato Minérios'),
    f('seo.descricao', 'Descrição no Google', 'Venda catalisadores usados, placas, computadores, notebooks e outras sucatas eletrônicas para a Regato Minérios. Atendemos pessoas físicas e empresas.', 'text'),
  ] },
  { id: 'privacidade', title: 'Política de privacidade', fields: [
    f('pri.texto', 'Texto completo (linhas iniciadas por ## viram subtítulos)', `Esta política explica como a Regato Minérios trata os dados pessoais enviados por este site, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).

## Quais dados coletamos
Pelo formulário, coletamos nome, sobrenome, telefone e o tipo de material oferecido. E-mail, quantidade aproximada e descrição do material são opcionais. O endereço IP é usado temporariamente para proteger o formulário contra abusos.

## Para que usamos
Usamos os dados para analisar o material oferecido, entrar em contato com você e conduzir a negociação. Não vendemos os seus dados.

## Com quem compartilhamos
Os dados passam por serviços necessários ao funcionamento do site, como a hospedagem e o serviço de e-mail. Eles também podem ser compartilhados quando a lei exigir.

## Por quanto tempo guardamos
Os cadastros são excluídos do site automaticamente após {{retencao}} dias. Mensagens já recebidas por e-mail podem ser mantidas pelo tempo necessário à negociação e ao cumprimento de obrigações legais.

## Cookies e medição de audiência
O site pode usar Google Analytics e Meta Pixel para medir visitas e resultados de campanhas. Essas ferramentas só são ativadas se você aceitar. Você pode mudar a sua escolha pelo link "Preferências de cookies", no rodapé, quando a medição estiver ativa.

## Seus direitos
Você pode pedir confirmação do tratamento, acesso, correção ou exclusão dos seus dados e retirar a autorização a qualquer momento. Para isso, escreva para {{email_contato}}.

## Segurança
O envio é feito por conexão criptografada e o acesso aos cadastros é restrito e protegido por senha.`, 'text'),
  ] },
];

export const TEXT_DEFAULTS = Object.fromEntries(GROUPS.flatMap(g => g.fields.map(x => [x.key, x.value])));

export const FAQ_DEFAULTS = [
  ['Como faço para vender meus materiais?', 'Preencha o formulário desta página com seu nome, telefone com DDD e o tipo de material. Se puder, inclua a quantidade aproximada e uma descrição. Nossa equipe analisa as informações e entra em contato.'],
  ['A Regato Minérios compra de pessoas físicas e jurídicas?', 'Sim. Negociamos tanto com pessoas físicas quanto com empresas.'],
  ['Posso oferecer pequenas quantidades?', 'Pode. Informe no formulário a quantidade aproximada que você tem. A equipe avalia cada caso e conversa com você sobre as possibilidades.'],
  ['Como funciona a avaliação dos materiais?', 'A avaliação começa pelas informações do seu cadastro: tipo, quantidade e descrição. Depois, nossa equipe entra em contato para entender melhor o material e explicar os próximos passos.'],
  ['Quais tipos de catalisadores são aceitos?', 'Negociamos catalisadores automotivos usados. Descreva no formulário as peças que você tem, com modelo ou origem quando souber, para a equipe confirmar se pode negociar.'],
  ['Quais tipos de sucatas eletrônicas posso oferecer?', 'Placas eletrônicas, computadores completos, notebooks e outros equipamentos eletrônicos. Se o seu material não estiver na lista, escolha "Outros materiais" e descreva o que você tem.'],
  ['Como entro em contato com a empresa?', 'O caminho mais direto é o formulário desta página. Os demais canais de contato estão no rodapé.'],
].map(([q, a]) => ({ q, a }));
