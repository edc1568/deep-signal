import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
const source = name => readFileSync(new URL('./src/' + name, import.meta.url), 'utf8');
const logic = ['depth.js','simulator.js','trainer.js','vision.js','language.js','chapters.js','game.js','plot.js'].map(source).join('\n');
const html = source('sea.html')
  .replace('/*LAB_CSS*/', () => source('labs.css'))
  .replace('/*MODEL*/', () => source('model.js'))
  .replace('/*GAME*/', () => logic);
new Script(html.split('<script>')[1].split('</script>')[0]);
mkdirSync('outputs', {recursive:true});
writeFileSync('outputs/DeepSignal-2.0.html', html);

