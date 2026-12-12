// No network, npm installation or bundler required. Run with Node.js 18+.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,basename,extname} from 'node:path';
import {Script} from 'node:vm';
const path = name => fileURLToPath(new URL(name,import.meta.url));
const read = name => readFileSync(path('src/'+name),'utf8').replace(/\r\n?/g,'\n').trimEnd();

function defaultSong(file) {
  if (!file) return null;
  const mime = new Map([
    ['.mp3','audio/mpeg'], ['.wav','audio/wav'], ['.m4a','audio/mp4'],
    ['.aac','audio/aac'], ['.flac','audio/flac'], ['.ogg','audio/ogg'],
    ['.opus','audio/ogg'], ['.webm','audio/webm']
  ]).get(extname(file).toLowerCase());
  if (!mime) throw Error('Unsupported music extension, use MP3 or WAV.');
  const data = readFileSync(file);
  if (!data.length) throw Error('Empty music file.');
  return {name:basename(file),url:'data:'+mime+';base64,'+data.toString('base64')};
}

export function build(musicFile) {
  const template = read('index.template.html');
  const head = template.slice(0,template.indexOf('<div id="noel">')).trimEnd();
  const js = read('main.js').replace(/^\/\/ @include ([\w.-]+\.js)$/gm,
    (_,name)=>'\n// ----- '+name+' -----\n'+read(name)+'\n')
    .replace('DOCUMENT_START',()=>JSON.stringify(head));
  if (/<\/script/i.test(js) || js.includes('// @include ') || js.includes('DOCUMENT_START')) {
    throw Error('Unresolved include or unsafe script delimiter');
  }
  const track = JSON.stringify(defaultSong(musicFile)).replace(/</g,'\\u003c')
    .replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  const app = '('+js+')([],'+track+',0.65);';
  new Script(app,{filename:'winter-letter.js'});
  return template.replace('/* @styles */',()=>read('styles.css'))
    .replace('/* @application */',()=>app)+'\n';
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).filter(arg=>arg!=='--check');
  if (args.length && (args[0]!=='--music' || args.length!==2 || !args[1])) {
    throw Error('Usage: node build.mjs [--music path/to/track.mp3] [--check]');
  }
  if (args[1]) console.log('The selected song will be embedded in index.html. Verify sharing rights before publishing.');
  const output = build(args[1]);
  if (process.argv.includes('--check')) {
    const saved = readFileSync(path('index.html'),'utf8').replace(/\r\n?/g,'\n');
    if (saved!==output) throw Error('index.html is stale. Run node build.mjs');
    console.log('index.html matches src/');
  } else {
    writeFileSync(path('index.html'),output,'utf8');
    console.log('Built index.html ('+Buffer.byteLength(output)+' bytes)');
  }
}

