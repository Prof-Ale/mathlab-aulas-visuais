// Gera dist/mathlab-standalone.html: o site inteiro em UM arquivo (abre com duplo clique, funciona offline).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// Evita que o tokenizer HTML interprete conteúdo JavaScript como transições
// do estado escaped/double-escaped de um elemento <script>.
function safeInlineScript(source) {
  return source
    .replace(/<!--/g, '\\x3C!--')
    .replace(/-->/g, '--\\x3E')
    .replace(/<\/script/gi, '<\\x2Fscript');
}

function inlineKatexCss() {
  const katexDir = path.join(root, 'assets', 'vendor', 'katex');
  let css = fs.readFileSync(path.join(katexDir, 'katex.min.css'), 'utf8');
  css = css.replace(/url\([^)]*\.woff2\)/g, (orig) => {
    const file = orig.split('/').pop().replace(/[)"']/g, '');
    const b64 = fs.readFileSync(path.join(katexDir, 'fonts', file)).toString('base64');
    return 'url(data:font/woff2;base64,' + b64 + ') format("woff2")';
  });
  return css;
}

function inlineExportFonts() {
  const dir = path.join(root, 'assets', 'fontes');
  const files = ['nunito-latin-400-normal.woff2', 'nunito-latin-700-normal.woff2', 'fredoka-latin-700-normal.woff2', 'caveat-latin-700-normal.woff2', 'patrick-hand-latin-400-normal.woff2'];
  const map = {};
  for (const f of files) {
    const p = path.join(dir, f);
    if (fs.existsSync(p)) map[f] = fs.readFileSync(p).toString('base64');
  }
  return '<script>window.MATHLAB_INLINE_FONTS=' + JSON.stringify(map) + ';</script>';
}

function inlineStylesCss() {
  let css = rd('css/styles.css');
  const marker = 'url(';
  let cursor = 0;
  while ((cursor = css.indexOf(marker, cursor)) !== -1) {
    const valueStart = cursor + marker.length;
    const valueEnd = css.indexOf(')', valueStart);
    if (valueEnd === -1) break;
    const raw = css.slice(valueStart, valueEnd).trim();
    const url = raw.replace(/^["']|["']$/g, '');
    if (url.startsWith('../assets/fontes/')) {
      const file = url.slice('../assets/fontes/'.length);
      const fontPath = path.join(root, 'assets', 'fontes', file);
      if (!fs.existsSync(fontPath)) {
        throw new Error('Fonte referenciada no CSS não encontrada: ' + file);
      }
      const data = 'url("data:font/woff2;base64,' + fs.readFileSync(fontPath).toString('base64') + '")';
      css = css.slice(0, cursor) + data + css.slice(valueEnd + 1);
      cursor += data.length;
    } else {
      cursor = valueEnd + 1;
    }
  }
  if (css.includes('../assets/fontes/')) {
    throw new Error('CSS standalone ainda contém caminhos relativos para assets/fontes');
  }
  return css;
}


function inlineMotionImportMap() {
  const dataUrl = (source) => 'data:text/javascript;base64,' + Buffer.from(source, 'utf8').toString('base64');
  const read = (p) => rd(p);
  const scene = read('vendor/mathlab-motion-lab/0.1.0/scene-engine.js').replaceAll('./core/time.js', 'mathlab-motion/time');
  const animation = read('vendor/mathlab-motion-lab/0.1.0/animation-engine.js').replaceAll('./canvas2d.js', 'mathlab-motion/canvas2d');
  const canvas = read('vendor/mathlab-motion-lab/0.1.0/canvas2d.js').replaceAll('./core/labels.js', 'mathlab-motion/labels');
  const runtime = read('js/motion-runtime.js')
    .replaceAll('../vendor/mathlab-motion-lab/0.1.0/scene-engine.js', 'mathlab-motion/scene-engine')
    .replaceAll('../vendor/mathlab-motion-lab/0.1.0/animation-engine.js', 'mathlab-motion/animation-engine')
    .replaceAll('../vendor/mathlab-motion-lab/0.1.0/canvas2d.js', 'mathlab-motion/canvas2d')
    .replaceAll('../vendor/mathlab-motion-lab/0.1.0/core/geometry.js', 'mathlab-motion/geometry')
    .replaceAll('../vendor/mathlab-motion-lab/0.1.0/core/labels.js', 'mathlab-motion/labels');
  const imports = {
    'mathlab-motion/runtime': dataUrl(runtime),
    'mathlab-motion/scene-engine': dataUrl(scene),
    'mathlab-motion/animation-engine': dataUrl(animation),
    'mathlab-motion/canvas2d': dataUrl(canvas),
    'mathlab-motion/time': dataUrl(read('vendor/mathlab-motion-lab/0.1.0/core/time.js')),
    'mathlab-motion/geometry': dataUrl(read('vendor/mathlab-motion-lab/0.1.0/core/geometry.js')),
    'mathlab-motion/labels': dataUrl(read('vendor/mathlab-motion-lab/0.1.0/core/labels.js'))
  };
  return '<script type="importmap">' + JSON.stringify({ imports }) + '</script>';
}

function inlineManifest() {
  const m = JSON.parse(rd('manifest.json'));
  return '<script>window.MATHLAB_MANIFEST=' + JSON.stringify(m) + ';</script>';
}

function buildStandalone() {
let html = rd('index.html');
html = html.replace('</head>', inlineMotionImportMap() + '\n</head>');
const logoSeloPath = path.join(root, 'assets', 'logo-mathlab-selo.jpg');
if (fs.existsSync(logoSeloPath)) {
  const logoUri = 'data:image/jpeg;base64,' + fs.readFileSync(logoSeloPath).toString('base64');
  html = html.split('assets/logo-mathlab-selo.jpg').join(logoUri);
}
const katexCss = inlineKatexCss();
html = html.replace('<link rel="stylesheet" href="assets/vendor/katex/katex.min.css">', () => '<style id="katex-inline-css">\n' + katexCss + '\n</style>');
html = html.replace('<link rel="stylesheet" href="css/styles.css">', () => '<style>\n' + inlineStylesCss() + '\n</style>\n' + inlineExportFonts() + '\n' + inlineManifest());
html = html.replace(
  '<script src="assets/vendor/katex/katex.min.js"></script>',
  () => '<script>\n' + safeInlineScript(rd('assets/vendor/katex/katex.min.js')) + '\n</script>'
);
for (const s of ['js/racional.js', 'js/auditar-v2.js', 'js/portfolio.js', 'js/catalogo-mathlab.js', 'js/illustrated-engine.js', 'js/core.js', 'js/pptx.js', 'js/dominios.js', 'js/livro.js', 'js/video.js', 'js/motion.js', 'js/mrd.js', 'js/planejamento.js', 'js/video-render.js', 'js/fontes.js', 'js/curriculum-engine.js', 'js/dua-diretrizes.js', 'js/pedagogical-engine.js', 'js/editorial-engine.js', 'js/traceability.js', 'js/quality-engine.js', 'js/curriculo-sp-2027.js', 'js/editorial-prompt.js', 'js/editorial-audit-ext.js', 'js/app.js']) {
  let source = rd(s);
  if (s === 'js/app.js') source = source.replaceAll("import('./motion-runtime.js')", "import('mathlab-motion/runtime')");
  html = html.replace('<script src="' + s + '"></script>', () => '<script>\n' + safeInlineScript(source) + '\n</script>');
}
return html;
}

if (require.main === module) {
  const html = buildStandalone();
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist', 'mathlab-standalone.html'), html);
  console.log('dist/mathlab-standalone.html', (html.length / 1024).toFixed(0) + ' KB');
}

module.exports = { buildStandalone };
