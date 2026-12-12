// Music box arrangement of Silent Night, synthesized only after a click.
let audio=null,master=null,playing=false,beatTimer=0,beatAt=0,noteIndex=0;
const song=[[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[71,3],[72,2],[72,1],[67,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3],[74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],[72,1],[67,1],[64,1],[67,1.5],[65,.5],[62,1],[60,5],[0,2]];
function bell(key,at,length,volume){
 if(!key||!audio||!master)return;
 for(const [multiple,v] of [[1,1],[2,.17],[3.01,.035]]){
  const o=audio.createOscillator(),g=audio.createGain();o.type='sine';
  o.frequency.setValueAtTime(440*pow(2,(key-69)/12)*multiple,at);
  g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(volume*v,at+.023);
  g.gain.exponentialRampToValueAtTime(.00002,at+length/sqrt(multiple));
  o.connect(g);g.connect(master);o.start(at);o.stop(at+length+.05)
 }
}
function chime(open){if(!playing||player||!master)return;(open?[72,76,79,84]:[84,79,76,72]).forEach((k,i)=>bell(k,audio.currentTime+.105*i,1.45,.042))}
function schedule(){
 if(!playing)return;
 let time=audio.currentTime;if(beatAt<time-.45)beatAt=time+.03;
 while(beatAt<time+1.0){
  const [k,d]=song[noteIndex];bell(k&&k+12,beatAt,min(3.1,1.35+d*.5),.108);
  if(k&&d>=1.5){bell(k-12,beatAt,2.7,.032);bell(k-5,beatAt+.27,2.4,.023)}
  beatAt+=d*.536;noteIndex=(noteIndex+1)%song.length
 }
}

// Only a user-selected track is embedded. Camera data never enters this state.
const musicPanel = $('musicDialog');
const chooseButton = $('chooseSong');
const progressBar = $('seek');
const trackList = {
  mp3:'audio/mpeg', wav:'audio/wav', ogg:'audio/ogg', opus:'audio/ogg',
  m4a:'audio/mp4', aac:'audio/aac', flac:'audio/flac', webm:'audio/webm'
};
const isAudioData = url => typeof url === 'string' &&
  /^data:audio\/[a-z0-9.+-]+;base64,[a-zA-Z0-9+/]+={0,2}$/i.test(url);
let gain = Number.isFinite(initialVolume) ? clamp(initialVolume) : 0.65;
let currentTrack = null;
let player = null;
let importing = false;
let playRequest = 0;
let playPending = false;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  return Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2,'0');
}
function feedback(message, error=false) {
  $('musicStatus').textContent = message;
  $('musicStatus').dataset.error = String(error);
  if (error && !musicPanel.open) say(message);
}
function updateTimeline() {
  const duration = player?.duration;
  $('timeline').hidden = !Number.isFinite(duration) || duration <= 0;
  if ($('timeline').hidden) return;
  progressBar.max = duration;
  progressBar.value = player.currentTime;
  $('elapsed').textContent = formatTime(player.currentTime);
  $('duration').textContent = formatTime(duration);
}
function syncPlayer() {
  const title = currentTrack ? currentTrack.name : '平安夜';
  $('trackTitle').textContent = title;
  $('trackTitle').title = title;
  $('playState').textContent = (currentTrack ? '本地音乐' : '内置音乐盒') +
    (playing ? ' · 循环播放中' : ' · 等待播放');
  $('music').setAttribute('aria-pressed',String(playing));
  $('music').innerHTML = svg(playing ? 'mute' : 'sound');
  setName($('music'), playing ? '暂停音乐' : '播放音乐');
  $('previewSong').textContent = playing ? '暂停' : '播放';
  $('volume').value = Math.round(gain*100);
  $('loudness').textContent = $('volume').value + '%';
  $('restoreSong').hidden = !currentTrack;
  $('restoreSong').disabled = importing;
  chooseButton.disabled = importing;
  $('previewSong').disabled = $('music').disabled = importing || playPending;
  syncExport();
  updateTimeline();
}
function pauseMusic() {
  playRequest++;
  playPending = playing = false;
  clearInterval(beatTimer);
  if (player) player.pause();
  if (audio && master) audio.suspend().catch(()=>{});
  syncPlayer();
}
function hush() {
  pauseMusic();
  if (master) master.disconnect();
  master = null;
  noteIndex = 0;
}
async function toggleMusic() {
  if (importing || playPending) return;
  if (playing) { pauseMusic(); return }
  const request = ++playRequest;
  playPending = true;
  syncPlayer();
  try {
    if (player) {
      await player.play();
    } else {
      if (!audio) {
        const AudioEngine = window.AudioContext || window.webkitAudioContext;
        audio = new AudioEngine();
      }
      await audio.resume();
      if (request !== playRequest) return;
      if (!master) {
        master = audio.createGain();
        master.gain.value = gain;
        master.connect(audio.destination);
        beatAt = audio.currentTime + 0.03;
        noteIndex = 0;
      }
      playing = true;
      schedule();
      beatTimer = setInterval(schedule,275);
    }
    if (request === playRequest) {
      playing = true;
      feedback(currentTrack ? '已选择本地音乐' : '推荐 MP3 或 WAV');
    }
  } catch (err) {
    if (request === playRequest) {
      playing = false;
      feedback('无法播放，请重新点击播放或换用 MP3 文件。',true);
    }
  } finally {
    if (request === playRequest) {
      playPending = false;
      syncPlayer();
    }
  }
}
function makePlayer(track) {
  const candidate = new Audio();
  candidate.preload = 'auto';
  candidate.loop = true;
  candidate.volume = gain;
  candidate.src = track.url;
  return candidate;
}
function disposePlayer(element) {
  element.ontimeupdate = element.onloadedmetadata = element.onerror = null;
  element.pause();
  element.removeAttribute('src');
  element.load();
}
function selectTrack(track, candidate) {
  hush();
  if (player) disposePlayer(player);
  player = candidate;
  currentTrack = track;
  if (player) {
    player.volume = gain;
    player.ontimeupdate = player.onloadedmetadata = updateTimeline;
    player.onerror = () => {
      pauseMusic();
      feedback('当前浏览器无法解码这首歌，可换用 MP3 或恢复默认音乐。',true);
    };
  }
  syncPlayer();
}
function readSong(file) {
  const suffix = file.name.split('.').pop().toLowerCase();
  const mime = Object.hasOwn(trackList,suffix) ? trackList[suffix] : file.type;
  if (!file.size || !/^audio\/[a-z0-9.+-]+$/i.test(mime)) {
    throw new Error('请选择有效的音频文件，例如 MP3。');
  }
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onerror = reader.onabort = () => reject(new Error('读取失败，请重新选择音乐。'));
    reader.onload = () => {
      const url = reader.result;
      if (!isAudioData(url)) { reject(new Error('音乐文件内容无效。')); return }
      resolve({name:file.name,url});
    };
    reader.readAsDataURL(file.slice(0,file.size,mime));
  });
}
// Keep the old track until the browser can decode the new one.
function verifySong(candidate) {
  return new Promise((resolve,reject)=>{
    const timeout = setTimeout(()=>finish(false),20000);
    function finish(ok) {
      clearTimeout(timeout);
      candidate.onloadeddata = candidate.onerror = null;
      if (ok) resolve();
      else reject(new Error('无法读取此音频，请换用可播放的 MP3 或 WAV。'));
    }
    candidate.onloadeddata = () => finish(true);
    candidate.onerror = () => finish(false);
    if (candidate.readyState >= 2) finish(true);
    else if (candidate.error) finish(false);
  });
}
async function importSong(file) {
  if (importing || !file) return;
  importing = true;
  syncPlayer();
  feedback('正在读取本地音乐…');
  let candidate = null;
  let resume = false;
  try {
    const track = await readSong(file);
    candidate = makePlayer(track);
    await verifySong(candidate);
    resume = playing;
    selectTrack(track,candidate);
    dirty = true;
    feedback('已载入 · '+(file.size/1048576).toFixed(1)+' MB');
  } catch (err) {
    if (candidate && candidate !== player) disposePlayer(candidate);
    feedback(err.message || '音乐导入失败，请选择其他文件。',true);
  } finally {
    importing = false;
    syncPlayer();
  }
  if (resume) await toggleMusic();
}
$('selectMusic').onclick = () => {
  resetQuiet();
  musicPanel.showModal();
  syncPlayer();
};
$('closeMusic').onclick = () => musicPanel.close();
musicPanel.addEventListener('close',()=>{ resetQuiet(); $('selectMusic').focus() });
chooseButton.onclick = () => $('songFile').click();
$('songFile').onchange = event => {
  const file = event.target.files[0];
  event.target.value = '';
  return importSong(file);
};
$('restoreSong').onclick = () => {
  if (importing || !currentTrack) return;
  const resume = playing;
  selectTrack(null,null);
  dirty = true;
  feedback('已恢复内置音乐');
  if (resume) return toggleMusic();
};
$('volume').oninput = event => {
  gain = clamp(Number(event.target.value)/100);
  if (player) player.volume = gain;
  if (master) master.gain.setTargetAtTime(gain,audio.currentTime,.018);
  $('loudness').textContent = Math.round(gain*100)+'%';
  dirty = true;
};
progressBar.oninput = () => {
  if (!player || !Number.isFinite(player.duration)) return;
  player.currentTime = clamp(Number(progressBar.value),0,player.duration);
  updateTimeline();
};
$('previewSong').onclick = $('music').onclick = toggleMusic;
if (initialTrack && isAudioData(initialTrack.url)) {
  const track = {name:String(initialTrack.name || '本地音乐'),url:initialTrack.url};
  selectTrack(track,makePlayer(track));
  feedback('来自离线副本');
} else syncPlayer();
initialTrack = null;

