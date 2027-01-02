'use strict';
/* UX1 do cockpit: busca de função pelo nome e faixa do que falta no
   Planejar bimestre. Módulo puro, sem DOM, testável no Node e no
   navegador. Não reorganiza grupos nem abas: é a rede de segurança
   para achar qualquer função pelo nome do professor. */
(function (global) {
  const CATALOGO = [
    { tab: 'bimestre', grupo: 'Criar', nome: 'Planejar bimestre', frase: 'Objetivos do bimestre, referências da Biblioteca MRD, Fiscal e pedido de plano.', sinonimos: 'planejar planejamento fiscal bimestre guia curriculo priorizado aulas' },
    { tab: 'criar', grupo: 'Criar', nome: 'Criar', frase: 'Monte o pedido da aula, gere com a IA externa e importe o JSON.', sinonimos: 'pedido aula nova gerar json ia gem' },
    { tab: 'motion', grupo: 'Criar', nome: 'Motion Lab', frase: 'Animações matemáticas, como a função quadrática.', sinonimos: 'animacao movimento quadratica grafico parabola' },
    { tab: 'isolab', grupo: 'Criar', nome: 'IsoLab (60 cenas)', frase: 'Infográficos isométricos das 60 cenas aprovadas.', sinonimos: 'cenas isometrico infografico desenho' },
    { tab: 'plano', grupo: 'Criar', nome: 'Plano por unidades', frase: 'Plano de ensino organizado por unidades.', sinonimos: 'unidades plano ensino sequencia' },
    { tab: 'curriculo', grupo: 'Criar', nome: 'Currículo 2027', frase: 'Objetivos e habilidades do Currículo Priorizado 2027.', sinonimos: 'curriculo objetivos habilidades bncc guia' },
    { tab: 'editor', grupo: 'Revisar', nome: 'Editor', frase: 'Edite o material em blocos, com histórico e validação.', sinonimos: 'editar texto blocos corrigir validar folha investigacao receita visual geometria fracoes porcentagem inteiros apostila desenho conta' },
    { tab: 'poster', grupo: 'Revisar', nome: 'Capa (pôster)', frase: 'Capa visual da apostila, com prompt de imagem.', sinonimos: 'capa poster imagem arte' },
    { tab: 'apostila', grupo: 'Revisar', nome: 'Apostila completa', frase: 'Capa e miolo paginado em A4, com sumário e referências.', sinonimos: 'apostila a4 miolo paginas sumario' },
    { tab: 'auditoria', grupo: 'Revisar', nome: 'Auditoria', frase: 'Confere o material e aponta o que verificar.', sinonimos: 'auditar conferir revisar erros qualidade' },
    { tab: 'exportar', grupo: 'Revisar', nome: 'Exportar', frase: 'Apostila para imprimir, slides para projetar e arquivo do material.', sinonimos: 'exportar pdf imprimir slides baixar arquivo' },
    { tab: 'biblioteca', grupo: 'Organizar', nome: 'Biblioteca', frase: 'Seus materiais e projetos salvos neste navegador.', sinonimos: 'materiais projetos salvos abrir' },
    { tab: 'mrd', grupo: 'Organizar', nome: 'Biblioteca MRD', frase: 'Conecte o acervo e selecione referências para o planejamento.', sinonimos: 'mrd referencia referencias acervo obra livro selecionar' },
    { tab: 'livro', grupo: 'Organizar', nome: 'Livro', frase: 'Monte e acompanhe o livro a partir dos materiais.', sinonimos: 'livro capitulos obra' },
    { tab: 'escritor', grupo: 'Organizar', nome: 'Escritor de Livros', frase: 'Escrita longa com aprovação humana, capítulo a capítulo.', sinonimos: 'escrever escritor capitulo manuscrito' },
    { tab: 'apresentacao', grupo: 'Organizar', nome: 'Slides e vídeo', frase: 'Slides para projetar e vídeo curto da aula.', sinonimos: 'slides video apresentacao projetar telao' },
    { tab: 'diario', grupo: 'Organizar', nome: 'Diário & Portfólio', frase: 'Diário docente e portfólio das aulas.', sinonimos: 'diario portfolio registro aula dada' },
    { tab: 'ajuda', grupo: 'Topo', nome: 'Ajuda', frase: 'Como configurar sua IA externa, gerar PDF e usar o MathLab.', sinonimos: 'ajuda duvida como configurar pdf' }
  ];
  const FREQUENTES = ['bimestre', 'criar', 'mrd', 'exportar', 'biblioteca', 'ajuda'];

  function normalizar(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function buscar(termo) {
    const q = normalizar(termo).trim();
    if (!q) return FREQUENTES.map((t) => CATALOGO.find((e) => e.tab === t));
    const tokens = q.split(/\s+/);
    const pontos = [];
    for (const e of CATALOGO) {
      const nome = normalizar(e.nome), sin = normalizar(e.sinonimos), frase = normalizar(e.frase);
      let p = 0;
      for (const tk of tokens) {
        if (nome === tk || nome.startsWith(tk)) p += 10;
        else if (nome.includes(tk)) p += 6;
        else if (sin.split(' ').some((w) => w.startsWith(tk))) p += 4;
        else if (frase.includes(tk)) p += 1;
        else { p = -1; break; }
      }
      if (p > 0) pontos.push({ e, p });
    }
    return pontos.sort((a, b) => b.p - a.p).map((x) => x.e);
  }

  /* Faixa de estado do Planejar bimestre: o que falta e o próximo
     clique, derivado só do estado real. Nunca aprova nem grava nada. */
  function estadoBimestre(s) {
    s = s || {};
    if (!s.objetivos) return { falta: 'Confira o ano e o bimestre: ainda não há objetivos carregados para esta escolha.', proximo: { rotulo: 'Conferir ano e bimestre', tab: 'bimestre' } };
    if (!s.mrdDisponivel) return { falta: 'Falta conectar a Biblioteca MRD para o Fiscal cruzar as referências com os objetivos.', proximo: { rotulo: 'Conectar Biblioteca MRD', tab: 'mrd' } };
    if (!s.referencias) return { falta: 'Falta selecionar referências da Biblioteca MRD para o Fiscal cruzar com os objetivos.', proximo: { rotulo: 'Selecionar referências', tab: 'mrd' } };
    if (!s.planoOk) return { falta: 'Referências prontas. Falta copiar o pedido de plano, gerar na IA e colar a resposta da IA para conferência.', proximo: { rotulo: 'Ir ao pedido de plano', tab: 'bimestre' } };
    if (!s.aprovado) return { falta: 'Plano conferido. Falta sua leitura e aprovar o plano no portão editorial.', proximo: { rotulo: 'Ir ao portão editorial', tab: 'bimestre' } };
    return { falta: 'Plano aprovado. Falta gerar a fila de produção por unidade.', proximo: { rotulo: 'Ir à fila de produção', tab: 'bimestre' } };
  }

  const api = { CATALOGO, buscar, estadoBimestre, normalizar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MathLabBuscaFuncao = api;
})(typeof window !== 'undefined' ? window : globalThis);
