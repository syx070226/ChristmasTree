// Replace HTML-sensitive characters even in filenames supplied by the user.
function inlineJSON(value) {
  return JSON.stringify(value).replace(/</g,'\\u003c')
    .replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
}
function syncExport() {
  $('export').disabled = busy || importing;
}
function makeCopy() {
  const state = [album.map(p=>p.url), currentTrack, gain].map(inlineJSON).join(',');
  return DOCUMENT_START + '\n' + template + '\n<scr'+'ipt>(' +
    winterLetter.toString() + ')(' + state + ');</scr'+'ipt>\n</body></html>\n';
}
$('export').onclick = () => {
  if (busy || importing) return;
  try {
    const data = new Blob([makeCopy()],{type:'text/html;charset=utf-8'});
    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentTrack ? '冬夜来信_音乐圣诞树.html' :
      album.length ? '冬夜来信_我的圣诞相册.html' : '冬夜来信_离线圣诞树.html';
    root.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    dirty = false;
    const label = [album.length ? album.length+' 张照片' : '',currentTrack?'自选音乐':''].filter(Boolean).join('和');
    say('已请求下载'+(label ? '含'+label+'的副本' : '离线网页')+'。请查看浏览器的下载列表。');
  } catch (err) {
    say('未能导出，请用电脑浏览器打开，或减小音乐和照片的大小后再试。',5200);
  }
};

