import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const curriculum = JSON.parse(fs.readFileSync(path.join(root, 'data/curriculo/curriculo-sp-2027-estrutura.json'), 'utf8'));
const blueprint = JSON.parse(fs.readFileSync(path.join(root, 'data/blueprint/blueprint-colecao-exemplo.json'), 'utf8'));
const crosswalk = JSON.parse(fs.readFileSync(path.join(root, 'data/curriculo/crosswalk-sequencias-2027.json'), 'utf8'));
const fontes = JSON.parse(fs.readFileSync(path.join(root, 'data/curriculo/fontes-curriculares.json'), 'utf8'));
const bundle = { curriculum, blueprint, crosswalk, fontes };
const source = `/* Gerado por tools/build-curriculum-registry.mjs. Fonte de dados: data/curriculo e data/blueprint. */\n(function(root,data){if(typeof module==='object'&&module.exports)module.exports=data;else root.MathLabCurriculumData=data;})(typeof self!=='undefined'?self:this,${JSON.stringify(bundle)});\n`;
fs.writeFileSync(path.join(root, 'js/curriculo-sp-2027.js'), source, 'utf8');
console.log(`Base curricular embutida: ${curriculum.objetivos.length} AEs, ${curriculum.habilidadesBncc.length} habilidades BNCC.`);
