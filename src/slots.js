// Fotos da página que podem ser trocadas no painel. "ratio" orienta quem envia a imagem.
export const WIDTHS = [640, 1080, 1600];
export const SLOTS = {
  hero: { label: 'Foto de abertura', ratio: 'vertical, 4:5', w: 1600, h: 1993, alt: 'Catalisador automotivo usado ao lado de placas e componentes eletrônicos sobre uma bancada de aço' },
  catalisador: { label: 'Materiais: catalisador', ratio: 'horizontal, fundo branco', w: 1080, h: 640, alt: 'Catalisador automotivo usado, com a colmeia interna e o pó cerâmico à mostra', quality: 84 },
  placas: { label: 'Sucatas: placas eletrônicas', ratio: 'vertical, 4:5', w: 1600, h: 1993, alt: 'Placas eletrônicas verdes empilhadas, vistas de cima' },
  computadores: { label: 'Sucatas: computadores', ratio: 'vertical, 4:5', w: 1600, h: 1993, alt: 'Gabinetes e monitores usados empilhados sobre um palete' },
  notebooks: { label: 'Sucatas: notebooks', ratio: 'vertical, 4:5', w: 1600, h: 1993, alt: 'Notebooks usados empilhados sobre uma bancada, com cabos ao lado' },
  outros: { label: 'Sucatas: outros equipamentos', ratio: 'vertical, 4:5', w: 1600, h: 1993, alt: 'Fontes, discos rígidos, celulares antigos e cabos separados sobre uma mesa' },
  carrossel1: { label: 'Carrossel 1', ratio: 'horizontal, 16:9', w: 1536, h: 864, alt: 'Dois profissionais trabalhando com catalisadores em uma bancada industrial' },
  carrossel2: { label: 'Carrossel 2', ratio: 'horizontal, 16:9', w: 1536, h: 864, alt: 'Profissional examinando uma placa diante de um lote de sucata eletrônica' },
  carrossel3: { label: 'Carrossel 3', ratio: 'horizontal, 16:9', w: 1536, h: 864, alt: 'Catalisadores usados organizados em fileiras no piso de um galpão' },
  natureza: { label: 'Sustentabilidade: natureza', ratio: 'horizontal, 16:9', w: 1536, h: 864, alt: '' },
  padrao: { label: 'Formulário: moldura', ratio: 'horizontal, 5:4', w: 1350, h: 1080, alt: '', widths: [640, 1080, 1600, 2700], flat: true },
};
