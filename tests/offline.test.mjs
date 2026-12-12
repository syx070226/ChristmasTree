// Offline regression tests. Browser APIs are small stand-ins, not a real decoder.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {build} from '../build.mjs';

const plain = build();
const noop = () => {};
const tick = () => new Promise(resolve=>setImmediate(resolve));

// A short 8 kHz mono PCM tone. No third-party track is distributed.
function wave() {
  const b = Buffer.alloc(8044);
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22);
  b.writeUInt32LE(8000,24); b.writeUInt32LE(8000,28); b.writeUInt16LE(1,32);
  b.writeUInt16LE(8,34); b.write('data',36); b.writeUInt32LE(8000,40);
  for(let i=0;i<8000;i++) b[44+i]=128+Math.round(35*Math.sin(2*Math.PI*440*i/8000));
  return b;
}

async function simulate(src) {
  const markup = src.slice(src.indexOf('<div id="noel">'),src.indexOf('\n<script>'));
  const ctx = new Proxy({}, {
    get: (o,key)=>o[key]||((...args)=>{
      if (key.startsWith('create')) return {addColorStop:noop};
      assert(!args.some(v=>typeof v==='number'&&!Number.isFinite(v)));
    })
  });
  const nodes = {}, players = [];
  let download,frame;
  function element(id) {
    return {
      clientWidth:1280,clientHeight:800,hidden:true,outerHTML:markup,style:{},dataset:{},
      classList:{toggle:noop,add:noop,remove:noop},setAttribute:noop,addEventListener:noop,
      querySelector:s=>nodes[s.slice(1)]||{textContent:''},querySelectorAll:()=>[],
      appendChild:noop,remove:noop,click:noop,focus:noop,getContext:()=>ctx,
      showModal(){this.open=true},close(){this.open=false},
      getBoundingClientRect:()=>({width:1280,top:id==='dock'?724:id==='hint'?685:0,
        bottom:id==='hero'?106:800,height:28})
    };
  }
  for(const match of markup.matchAll(/\bid="([^"]+)"/g)) nodes[match[1]]=element(match[1]);
  for(const name of ['hero','hint','dock']) nodes[name]=element(name);
  const document={getElementById:id=>nodes[id],createElement:element,addEventListener:noop};
  class Audio {
    constructor(){this.paused=true;this.currentTime=0;this.duration=1;players.push(this)}
    set src(url) {
      this.source=url;
      const valid = url.startsWith('data:audio/wav;base64,UklGR');
      this.readyState=valid?4:0;
      this.error=valid?null:new Error('unsupported');
    }
    async play(){this.paused=false}
    pause(){this.paused=true}
    removeAttribute(){this.source=''}
    load(){}
  }
  class FileReader {
    async readAsDataURL(blob) {
      this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');
      this.onload();
    }
  }
  const window={matchMedia:()=>({matches:false}),addEventListener:noop};
  const runtime = {
    window,document,performance:{now:()=>100},navigator:{},Audio,FileReader,
    Image:class{set src(url){this.naturalWidth=77;this.naturalHeight=113;this.onload()}},
    requestAnimationFrame:cb=>frame=cb,setTimeout:noop,clearTimeout:noop,clearInterval:noop,Blob,
    URL:{createObjectURL:b=>{download=b;return 'blob:local'},revokeObjectURL:noop}
  };
  runInNewContext(src.split('<script>')[1].split('</script>')[0],runtime);
  await tick();
  assert(!nodes.export.disabled);
  return {
    nodes,players,frame,
    async save(){
      download=null;
      nodes.export.onclick();
      assert(download);
      return download.text();
    },
    async choose(name,bytes) {
      const file = new Blob([bytes],{type:'audio/wav'});
      file.name=name;
      await nodes.songFile.onchange({target:{files:[file],value:name}});
    }
  };
}

test('no remote dependencies or missing DOM IDs',()=>{
  assert.doesNotMatch(plain,/https?:\/\/|@import|\b(?:fetch|WebSocket|XMLHttpRequest)\s*\(/);
  const ids = Array.from(plain.matchAll(/\bid="([^"]+)"/g),a=>a[1]);
  assert.equal(ids.length,new Set(ids).size);
  for (const m of plain.matchAll(/\$\('([^']+)'\)/g)) assert(ids.includes(m[1]),m[1]);
});

test('tree opens and closes, camera fallback works and blank re-export is stable',async()=>{
  const app=await simulate(plain);
  const {nodes,frame}=app;
  nodes.switch.onclick(); frame(2200); assert.equal(nodes.switch.textContent,'点击收拢');
  await nodes.gesture.onclick(); assert(nodes.toast.textContent.includes('摄像头'));
  nodes.switch.onclick(); frame(4500); assert.equal(nodes.switch.textContent,'点击展开');
  assert.equal(await app.save(),plain);
});

test('song import, playback, seeking, bad replacement, album round trip and reset',async()=>{
  const photos = process.env.TEST_IMAGES ?
    JSON.parse(readFileSync(process.env.TEST_IMAGES,'utf8')) :
    Array.from({length:48},(_,i)=>'data:image/jpeg;base64,'+Buffer.from('photo'+i).toString('base64'));
  const source=plain.replace('})([],null,0.65);','})('+JSON.stringify(photos)+',null,0.65);');
  const a=await simulate(source);
  a.nodes.selectMusic.onclick();
  const name='雪夜 </script><script>test</script>.wav';
  await a.choose(name,wave());
  assert.equal(a.nodes.trackTitle.textContent,name);
  const player=a.players[0];
  assert(player.paused && player.loop);
  await a.nodes.previewSong.onclick();assert(!player.paused);
  a.nodes.volume.oninput({target:{value:'34'}});
  a.nodes.seek.value='0.5';a.nodes.seek.oninput();
  assert.equal(player.currentTime,0.5);assert.equal(player.volume,0.34);
  await a.choose('broken.wav',Buffer.from('bad file'));
  assert.equal(a.nodes.musicStatus.dataset.error,'true');
  assert.equal(a.nodes.trackTitle.textContent,name);assert(!player.paused);
  await a.nodes.music.onclick();assert(player.paused);
  a.nodes.closeMusic.onclick();
  a.nodes.switch.onclick(); a.frame(2200); assert(!a.nodes.pages.hidden);
  const saved=await a.save();
  assert.equal(saved.split('</script>').length,2);
  const b=await simulate(saved);
  assert(b.players[0].paused);
  assert.equal(b.players[0].volume,0.34);
  assert.equal(b.nodes.trackTitle.textContent,name);
  assert.equal(b.players[0].source,'data:audio/wav;base64,'+wave().toString('base64'));
  assert.equal(await b.save(),saved);
  b.nodes.restoreSong.onclick();
  assert.equal(b.nodes.trackTitle.textContent,'平安夜');
  assert.equal(await b.save(),source.replace('null,0.65);</script>','null,0.34);</script>'));
});
