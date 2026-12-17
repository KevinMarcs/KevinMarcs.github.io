// Desenho estilizado de cada fluxo (decisão do diretor, 16/12/2026).
// O layout é inventado para ler bem; cada etapa corresponde a nós que existem no
// workflow real (mapa em ../mapa-etapas.md). Nada de parâmetro, ID ou endereço aqui.
// col = coluna da grade (esquerda para direita); lin = linha (-1 acima, 0 eixo, 1 abaixo).
// tipo: gatilho | etapa | ia | decisao | saida
// ligacoes: [de, para] ou [de, para, 'volta'] (retorno de laço, tracejado, não leva dado).
window.FLUXOS = [
  {
    slug: 'cortes',
    titulo: 'Cortes de podcast, do episódio ao Short legendado',
    texto: 'Escolhe um episódio novo, transcreve, deixa a IA marcar os trechos fortes, corta na vertical seguindo o rosto de quem fala, tira os engasgos e queima a legenda. Publica no YouTube e põe na fila do Instagram.',
    rotulo: 'Rodou em produção',
    destaque: true,
    nosReais: 68,
    codigo: { antes: 'A versão aberta do motor destes cortes está no ', nome: 'Clips Autopilot', url: 'https://github.com/KevinMarcs/clips-autopilot' },
    etapas: [
      { id: 'g', nome: 'Agenda', sub: 'procura episódio novo', tipo: 'gatilho', col: 0, lin: 0 },
      { id: 'ep', nome: 'Escolhe o episódio', sub: 'acervo de 3 canais', tipo: 'etapa', col: 1, lin: 0 },
      { id: 'bx', nome: 'Baixa vídeo', sub: 'e legenda, se houver', tipo: 'etapa', col: 2, lin: 0 },
      { id: 'tr', nome: 'Transcreve', sub: 'legenda ou Whisper', tipo: 'etapa', col: 3, lin: 0 },
      { id: 'ia', nome: 'IA marca os trechos', sub: 'os momentos fortes', tipo: 'ia', col: 4, lin: 0 },
      { id: 'en', nome: 'Enquadra no rosto', sub: 'corte vertical', tipo: 'etapa', col: 5, lin: 0 },
      { id: 'lg', nome: 'Limpa e legenda', sub: 'tira engasgos', tipo: 'etapa', col: 6, lin: 0 },
      { id: 'yt', nome: 'YouTube', sub: 'publica o Short', tipo: 'saida', col: 7, lin: -1 },
      { id: 'ig', nome: 'Instagram', sub: 'entra na fila', tipo: 'saida', col: 7, lin: 1 }
    ],
    ligacoes: [['g', 'ep'], ['ep', 'bx'], ['bx', 'tr'], ['tr', 'ia'], ['ia', 'en'], ['en', 'lg'], ['lg', 'yt'], ['lg', 'ig']]
  },
  {
    slug: 'shorts-narrados',
    titulo: 'Shorts narrados, seis por semana',
    texto: 'Uma vez por semana gera seis vídeos curtos: tema, roteiro, voz, imagens, montagem e legenda, e publica no YouTube marcado como conteúdo sintético.',
    rotulo: 'Rodou em produção',
    destaque: true,
    nosReais: 29,
    codigo: { antes: 'A versão aberta do motor destes Shorts está no ', nome: 'Shorts Autopilot', url: 'https://github.com/KevinMarcs/shorts-autopilot' },
    etapas: [
      { id: 'g', nome: 'Toda quarta', sub: 'lote de 6 vídeos', tipo: 'gatilho', col: 0, lin: 0 },
      { id: 'tm', nome: 'Escolhe o tema', sub: 'um por vídeo', tipo: 'etapa', col: 1, lin: 0 },
      { id: 'rt', nome: 'Roteiro', sub: 'texto narrado', tipo: 'ia', col: 2, lin: 0 },
      { id: 'vz', nome: 'Narração', sub: 'voz e tempos', tipo: 'etapa', col: 3, lin: 0 },
      { id: 'im', nome: 'Imagens', sub: '5 por vídeo', tipo: 'ia', col: 4, lin: 0 },
      { id: 'mt', nome: 'Monta e legenda', sub: 'vídeo final', tipo: 'etapa', col: 5, lin: 0 },
      { id: 'yt', nome: 'YouTube', sub: 'publica', tipo: 'saida', col: 6, lin: 0 },
      { id: 'si', nome: 'Marca como IA', sub: 'conteúdo sintético', tipo: 'etapa', col: 7, lin: 0 },
      { id: 'fl', nome: 'Fila das redes', sub: 'e próximo vídeo', tipo: 'saida', col: 8, lin: 0 }
    ],
    ligacoes: [['g', 'tm'], ['tm', 'rt'], ['rt', 'vz'], ['vz', 'im'], ['im', 'mt'], ['mt', 'yt'], ['yt', 'si'], ['si', 'fl'], ['fl', 'tm', 'volta']]
  },
  {
    slug: 'video-longo',
    titulo: 'Vídeo narrado com cenas e capa',
    texto: 'Do tema ao upload: roteiro, narração, cenas com personagens, vídeo e capa, e uma fila para as redes no fim. Um painel retoma a execução de onde parou.',
    rotulo: 'Rodou em produção',
    destaque: true,
    nosReais: 25,
    etapas: [
      { id: 'g', nome: 'Painel', sub: 'dispara ou retoma', tipo: 'gatilho', col: 0, lin: 0 },
      { id: 'tm', nome: 'Escolhe o tema', sub: '', tipo: 'etapa', col: 1, lin: 0 },
      { id: 'rt', nome: 'Roteiro', sub: 'texto narrado', tipo: 'ia', col: 2, lin: 0 },
      { id: 'vz', nome: 'Narração', sub: 'voz e tempos', tipo: 'etapa', col: 3, lin: 0 },
      { id: 'cn', nome: 'Cenas', sub: 'com personagens', tipo: 'etapa', col: 4, lin: 0 },
      { id: 'vd', nome: 'Vídeo', sub: 'monta as cenas', tipo: 'etapa', col: 5, lin: 0 },
      { id: 'cp', nome: 'Capa', sub: 'thumbnail', tipo: 'etapa', col: 6, lin: 0 },
      { id: 'yt', nome: 'YouTube', sub: 'vídeo e capa', tipo: 'saida', col: 7, lin: 0 },
      { id: 'fl', nome: 'Fila das redes', sub: 'marcado como IA', tipo: 'saida', col: 8, lin: 0 }
    ],
    ligacoes: [['g', 'tm'], ['tm', 'rt'], ['rt', 'vz'], ['vz', 'cn'], ['cn', 'vd'], ['vd', 'cp'], ['cp', 'yt'], ['yt', 'fl']]
  },
  {
    slug: 'nicho',
    titulo: 'Vídeos curtos por nicho, a partir de uma planilha de temas',
    texto: 'Cada linha da planilha vira um vídeo: roteiro cena a cena com estilo fixo, narração e cenas geradas em paralelo, render e publicação em três redes. Serve a qualquer nicho, como uma clínica que posta uma dica por semana.',
    rotulo: 'Protótipo',
    destaque: true,
    nosReais: 23,
    etapas: [
      { id: 'g', nome: 'Toda semana', sub: 'um vídeo', tipo: 'gatilho', col: 0, lin: 0 },
      { id: 'pl', nome: 'Próximo tema', sub: 'da planilha', tipo: 'decisao', col: 1, lin: 0 },
      { id: 'rt', nome: 'Roteiro cena a cena', sub: 'estilo fixo', tipo: 'ia', col: 2, lin: 0 },
      { id: 'vz', nome: 'Narração', sub: 'voz', tipo: 'etapa', col: 3, lin: -1 },
      { id: 'cn', nome: 'Cenas em vídeo', sub: 'geradas por IA', tipo: 'ia', col: 3, lin: 1 },
      { id: 'rd', nome: 'Junta e renderiza', sub: 'espera ficar pronto', tipo: 'etapa', col: 4, lin: 0 },
      { id: 'ig', nome: 'Instagram', sub: '', tipo: 'saida', col: 5, lin: -1 },
      { id: 'yt', nome: 'YouTube Shorts', sub: '', tipo: 'saida', col: 5, lin: 0 },
      { id: 'tk', nome: 'TikTok', sub: '', tipo: 'saida', col: 5, lin: 1 }
    ],
    ligacoes: [['g', 'pl'], ['pl', 'rt'], ['rt', 'vz'], ['rt', 'cn'], ['vz', 'rd'], ['cn', 'rd'], ['rd', 'ig'], ['rd', 'yt'], ['rd', 'tk']]
  }
];
