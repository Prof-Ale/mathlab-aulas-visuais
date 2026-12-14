/* MathLab Aulas Visuais: gerador de QR Code em JavaScript puro, sem dependências.
   Implementação própria a partir da especificação QR (ISO/IEC 18004):
   modo byte (UTF-8), correção de erro nível M, versões 1 a 10, saída como
   matriz de módulos ou SVG inline autocontido (uso offline, apostila A4).
   As tabelas de capacidade/blocos abaixo são fatos da norma.
   Funciona no navegador e no Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MathLabQrSvg = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---- Tabelas da norma (índice = versão; posição 0 não usada) ---- */
  // Total de codewords (dados + correção) por versão.
  var TOTAL_CODEWORDS = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  // Nível M: codewords de correção por bloco e número de blocos.
  var EC_POR_BLOCO_M = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  var NUM_BLOCOS_M = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  // Centros dos padrões de alinhamento por versão.
  var ALINHAMENTO = [
    [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];
  // Bits de resto (remainder bits) por versão.
  var BITS_RESTO = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];
  var VERSAO_MAX = 10;

  function totalDados(versao) {
    return TOTAL_CODEWORDS[versao] - EC_POR_BLOCO_M[versao] * NUM_BLOCOS_M[versao];
  }
  // Bits do contador de caracteres no modo byte: 8 (v1-9) ou 16 (v10+).
  function bitsContador(versao) { return versao <= 9 ? 8 : 16; }
  function capacidadeBytes(versao) {
    return Math.floor((totalDados(versao) * 8 - 4 - bitsContador(versao)) / 8);
  }

  /* ---- UTF-8 (equivalente a TextEncoder, inclusive U+FFFD p/ surrogate solto) ---- */
  function utf8Bytes(texto) {
    var bytes = [];
    for (var i = 0; i < texto.length; i++) {
      var cp = texto.codePointAt(i);
      if (cp > 0xFFFF) i++; // consome o par de surrogates
      if (cp >= 0xD800 && cp <= 0xDFFF) cp = 0xFFFD; // surrogate solto
      if (cp < 0x80) {
        bytes.push(cp);
      } else if (cp < 0x800) {
        bytes.push(0xC0 | (cp >> 6), 0x80 | (cp & 0x3F));
      } else if (cp < 0x10000) {
        bytes.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
      } else {
        bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F),
          0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
      }
    }
    return bytes;
  }

  /* ---- Campo de Galois GF(256), polinômio primitivo x^8+x^4+x^3+x^2+1 (0x11D) ---- */
  var GF_EXP = new Array(512);
  var GF_LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();
  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  /* Reed-Solomon: resto da divisão do bloco (deslocado) pelo gerador de grau n.
     Gerador = produto de (x - alfa^i), i = 0..n-1, coeficientes em GF(256). */
  function reedSolomon(dados, nEc) {
    var gerador = [1];
    for (var i = 0; i < nEc; i++) {
      var novo = new Array(gerador.length + 1).fill(0);
      for (var j = 0; j < gerador.length; j++) {
        novo[j] ^= gfMul(gerador[j], GF_EXP[i]); // termo constante do fator
        novo[j + 1] ^= gerador[j];               // termo x do fator
      }
      gerador = novo; // coeficientes do menor para o maior grau; gerador[nEc] = 1
    }
    var resto = new Array(nEc).fill(0);
    for (var k = 0; k < dados.length; k++) {
      var fator = dados[k] ^ resto.shift();
      resto.push(0);
      if (fator !== 0) {
        for (var m = 0; m < nEc; m++) {
          resto[m] ^= gfMul(gerador[nEc - 1 - m], fator);
        }
      }
    }
    return resto;
  }

  /* ---- Montagem dos codewords de dados ---- */
  function codewordsDados(bytes, versao) {
    var capacidadeBits = totalDados(versao) * 8;
    var bits = [];
    function empurrar(valor, qtd) {
      for (var i = qtd - 1; i >= 0; i--) bits.push((valor >>> i) & 1);
    }
    empurrar(0x4, 4); // indicador do modo byte: 0100
    empurrar(bytes.length, bitsContador(versao));
    bytes.forEach(function (b) { empurrar(b, 8); });
    // Terminador (até 4 zeros, sem passar da capacidade) e alinhamento ao byte.
    var terminador = Math.min(4, capacidadeBits - bits.length);
    for (var t = 0; t < terminador; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    // Bytes de preenchimento alternados 0xEC, 0x11.
    for (var p = 0; bits.length < capacidadeBits; p++) {
      empurrar(p % 2 === 0 ? 0xEC : 0x11, 8);
    }
    var codewords = [];
    for (var i = 0; i < bits.length; i += 8) {
      var cw = 0;
      for (var j = 0; j < 8; j++) cw = (cw << 1) | bits[i + j];
      codewords.push(cw);
    }
    return codewords;
  }

  /* Divide em blocos (curtos primeiro), calcula a correção de cada um e
     intercala: primeiro os dados de todos os blocos, depois a correção. */
  function codewordsFinais(bytes, versao) {
    var dados = codewordsDados(bytes, versao);
    var numBlocos = NUM_BLOCOS_M[versao];
    var ecPorBloco = EC_POR_BLOCO_M[versao];
    var total = TOTAL_CODEWORDS[versao];
    var blocosCurtos = numBlocos - (total % numBlocos);
    var dadosBlocoCurto = Math.floor(total / numBlocos) - ecPorBloco;
    var blocos = [];
    var pos = 0;
    for (var i = 0; i < numBlocos; i++) {
      var qtd = dadosBlocoCurto + (i < blocosCurtos ? 0 : 1);
      var blocoDados = dados.slice(pos, pos + qtd);
      pos += qtd;
      blocos.push({ dados: blocoDados, ec: reedSolomon(blocoDados, ecPorBloco) });
    }
    var resultado = [];
    var maxDados = dadosBlocoCurto + 1;
    for (var c = 0; c < maxDados; c++) {
      blocos.forEach(function (b) { if (c < b.dados.length) resultado.push(b.dados[c]); });
    }
    for (var e = 0; e < ecPorBloco; e++) {
      blocos.forEach(function (b) { resultado.push(b.ec[e]); });
    }
    return resultado;
  }

  /* ---- Matriz: padrões de função ---- */
  function novaMatriz(versao) {
    var tamanho = versao * 4 + 17;
    var modulos = [];
    var funcao = []; // true onde o módulo é de função (não recebe dados/máscara)
    for (var y = 0; y < tamanho; y++) {
      modulos.push(new Array(tamanho).fill(false));
      funcao.push(new Array(tamanho).fill(false));
    }
    function definir(x, y, escuro) {
      if (x >= 0 && x < tamanho && y >= 0 && y < tamanho) {
        modulos[y][x] = escuro;
        funcao[y][x] = true;
      }
    }
    // Padrões de temporização (timing) na linha/coluna 6.
    for (var i = 0; i < tamanho; i++) {
      definir(6, i, i % 2 === 0);
      definir(i, 6, i % 2 === 0);
    }
    // Localizadores (finder) + separadores nos três cantos.
    function localizador(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          definir(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }
    localizador(3, 3);
    localizador(tamanho - 4, 3);
    localizador(3, tamanho - 4);
    // Padrões de alinhamento (exceto onde sobrepõem os localizadores).
    var centros = ALINHAMENTO[versao];
    centros.forEach(function (cy, iy) {
      centros.forEach(function (cx, ix) {
        var canto = (ix === 0 && iy === 0) ||
          (ix === 0 && iy === centros.length - 1) ||
          (ix === centros.length - 1 && iy === 0);
        if (canto) return;
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            definir(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      });
    });
    // Reserva das áreas de informação de formato (preenchidas por máscara).
    for (var f = 0; f <= 5; f++) definir(8, f, true);
    definir(8, 7, true); definir(8, 8, true); definir(7, 8, true);
    for (var g = 9; g < 15; g++) definir(14 - g, 8, true);
    for (var h = 0; h < 8; h++) definir(tamanho - 1 - h, 8, true);
    for (var k = 8; k < 15; k++) definir(8, tamanho - 15 + k, true);
    definir(8, tamanho - 8, true); // módulo escuro fixo
    // Informação de versão (versões >= 7): dois blocos 6x3.
    if (versao >= 7) {
      var restoVersao = versao;
      for (var v = 0; v < 12; v++) {
        restoVersao = (restoVersao << 1) ^ (((restoVersao >>> 11) & 1) * 0x1F25);
      }
      var bitsVersao = (versao << 12) | (restoVersao & 0xFFF);
      for (var b = 0; b < 18; b++) {
        var escuro = ((bitsVersao >>> b) & 1) !== 0;
        definir(Math.floor(b / 3), tamanho - 11 + (b % 3), escuro);
        definir(tamanho - 11 + (b % 3), Math.floor(b / 3), escuro);
      }
    }
    return { tamanho: tamanho, modulos: modulos, funcao: funcao };
  }

  /* Informação de formato: nível M = 00, BCH(15,5) gerador 0x537, máscara 0x5412. */
  function desenharFormato(matriz, mascara) {
    var tamanho = matriz.tamanho;
    var dados = mascara; // (nível M = 00) << 3 | máscara
    var resto = dados;
    for (var i = 0; i < 10; i++) {
      resto = (resto << 1) ^ (((resto >>> 9) & 1) * 0x537);
    }
    var bits = ((dados << 10) | (resto & 0x3FF)) ^ 0x5412;
    function bit(n) { return ((bits >>> n) & 1) !== 0; }
    function definir(x, y, escuro) { matriz.modulos[y][x] = escuro; }
    // Primeira cópia, ao redor do localizador superior esquerdo.
    for (var a = 0; a <= 5; a++) definir(8, a, bit(a));
    definir(8, 7, bit(6));
    definir(8, 8, bit(7));
    definir(7, 8, bit(8));
    for (var b = 9; b < 15; b++) definir(14 - b, 8, bit(b));
    // Segunda cópia, dividida entre os outros dois cantos.
    for (var c = 0; c < 8; c++) definir(tamanho - 1 - c, 8, bit(c));
    for (var d = 8; d < 15; d++) definir(8, tamanho - 15 + d, bit(d));
    definir(8, tamanho - 8, true); // módulo escuro fixo
  }

  /* ---- Posicionamento dos dados em zigue-zague ---- */
  function posicionarDados(matriz, codewords, versao) {
    var tamanho = matriz.tamanho;
    var totalBits = codewords.length * 8 + BITS_RESTO[versao];
    var indice = 0;
    function proximoBit() {
      if (indice >= codewords.length * 8) return false; // bits de resto = 0
      var bit = (codewords[indice >>> 3] >>> (7 - (indice & 7))) & 1;
      indice++;
      return bit !== 0;
    }
    for (var direita = tamanho - 1; direita >= 1; direita -= 2) {
      if (direita === 6) direita = 5; // pula a coluna de temporização
      for (var vertical = 0; vertical < tamanho; vertical++) {
        for (var j = 0; j < 2; j++) {
          var x = direita - j;
          var subindo = ((direita + 1) & 2) === 0;
          var y = subindo ? tamanho - 1 - vertical : vertical;
          if (!matriz.funcao[y][x] && indice < totalBits) {
            matriz.modulos[y][x] = proximoBit();
          }
        }
      }
    }
  }

  /* ---- Máscaras e avaliação de penalidade ---- */
  function mascaraAplica(mascara, x, y) {
    switch (mascara) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: throw new Error('Máscara inválida: ' + mascara);
    }
  }
  function aplicarMascara(matriz, mascara) {
    for (var y = 0; y < matriz.tamanho; y++) {
      for (var x = 0; x < matriz.tamanho; x++) {
        if (!matriz.funcao[y][x] && mascaraAplica(mascara, x, y)) {
          matriz.modulos[y][x] = !matriz.modulos[y][x];
        }
      }
    }
  }

  function penalidade(modulos, tamanho) {
    var pontos = 0;
    var x, y, i;
    // Regra 1: sequências de 5+ módulos iguais em linhas e colunas.
    function sequencias(linha) {
      var p = 0, cor = linha[0], qtd = 1;
      for (var k = 1; k < linha.length; k++) {
        if (linha[k] === cor) qtd++;
        else {
          if (qtd >= 5) p += 3 + (qtd - 5);
          cor = linha[k]; qtd = 1;
        }
      }
      if (qtd >= 5) p += 3 + (qtd - 5);
      return p;
    }
    for (y = 0; y < tamanho; y++) {
      pontos += sequencias(modulos[y]);
      var coluna = [];
      for (x = 0; x < tamanho; x++) coluna.push(modulos[x][y]);
      pontos += sequencias(coluna);
    }
    // Regra 2: blocos 2x2 da mesma cor.
    for (y = 0; y < tamanho - 1; y++) {
      for (x = 0; x < tamanho - 1; x++) {
        var c = modulos[y][x];
        if (c === modulos[y][x + 1] && c === modulos[y + 1][x] && c === modulos[y + 1][x + 1]) {
          pontos += 3;
        }
      }
    }
    // Regra 3: padrão tipo localizador (1:1:3:1:1) com 4 claros de um lado.
    var padraoA = [true, false, true, true, true, false, true, false, false, false, false];
    var padraoB = [false, false, false, false, true, false, true, true, true, false, true];
    function casa(linha, inicio, padrao) {
      for (var k = 0; k < padrao.length; k++) if (linha[inicio + k] !== padrao[k]) return false;
      return true;
    }
    for (y = 0; y < tamanho; y++) {
      var col = [];
      for (x = 0; x < tamanho; x++) col.push(modulos[x][y]);
      for (i = 0; i + 11 <= tamanho; i++) {
        if (casa(modulos[y], i, padraoA) || casa(modulos[y], i, padraoB)) pontos += 40;
        if (casa(col, i, padraoA) || casa(col, i, padraoB)) pontos += 40;
      }
    }
    // Regra 4: proporção de módulos escuros afastada de 50%.
    var escuros = 0;
    for (y = 0; y < tamanho; y++) {
      for (x = 0; x < tamanho; x++) if (modulos[y][x]) escuros++;
    }
    var total = tamanho * tamanho;
    var desvio = Math.abs(escuros * 20 - total * 10);
    pontos += Math.floor((desvio + total - 1) / total) * 10;
    return pontos;
  }

  /* ---- API pública ---- */
  function qrMatrix(texto) {
    if (typeof texto !== 'string') {
      throw new Error('qrMatrix: o texto deve ser uma string.');
    }
    var bytes = utf8Bytes(texto);
    var versao = 0;
    for (var v = 1; v <= VERSAO_MAX; v++) {
      if (bytes.length <= capacidadeBytes(v)) { versao = v; break; }
    }
    if (versao === 0) {
      throw new Error('qrMatrix: texto longo demais para QR nível M até a versão ' +
        VERSAO_MAX + ' (' + bytes.length + ' bytes em UTF-8; máximo ' +
        capacidadeBytes(VERSAO_MAX) + ' bytes). Encurte o texto/URL.');
    }
    var codewords = codewordsFinais(bytes, versao);
    var melhor = null;
    var melhorPenalidade = Infinity;
    for (var mascara = 0; mascara < 8; mascara++) {
      var matriz = novaMatriz(versao);
      posicionarDados(matriz, codewords, versao);
      aplicarMascara(matriz, mascara);
      desenharFormato(matriz, mascara);
      var p = penalidade(matriz.modulos, matriz.tamanho);
      if (p < melhorPenalidade) {
        melhorPenalidade = p;
        melhor = matriz;
      }
    }
    return { version: versao, size: melhor.tamanho, modules: melhor.modulos };
  }

  function escaparXml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function qrSvg(texto, opcoes) {
    var o = opcoes || {};
    var qr = qrMatrix(texto);
    var margem = 4; // quiet zone de 4 módulos
    var total = qr.size + margem * 2;
    var titulo = (o.titulo !== undefined && o.titulo !== null && o.titulo !== '')
      ? String(o.titulo) : texto;
    // Um único <path>, agrupando sequências horizontais de módulos escuros.
    var d = '';
    for (var y = 0; y < qr.size; y++) {
      var x = 0;
      while (x < qr.size) {
        if (!qr.modules[y][x]) { x++; continue; }
        var inicio = x;
        while (x < qr.size && qr.modules[y][x]) x++;
        var largura = x - inicio;
        d += 'M' + (inicio + margem) + ' ' + (y + margem) +
          'h' + largura + 'v1h' + (-largura) + 'z';
      }
    }
    var dimensoes = '';
    if (o.tamanho !== undefined && o.tamanho !== null) {
      var t = Number(o.tamanho);
      if (!isFinite(t) || t <= 0) {
        throw new Error('qrSvg: opcoes.tamanho deve ser um número positivo de px.');
      }
      dimensoes = ' width="' + t + '" height="' + t + '"';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total +
      '"' + dimensoes + ' role="img" shape-rendering="crispEdges">' +
      '<title>' + escaparXml(titulo) + '</title>' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<path d="' + d + '" fill="#000000"/>' +
      '</svg>';
  }

  return Object.freeze({ qrMatrix: qrMatrix, qrSvg: qrSvg });
});
