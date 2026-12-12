function winterLetter(gift, initialTrack, initialVolume){
'use strict';
const root=document.getElementById("noel");
const template=root.outerHTML;
const $=id=>root.querySelector('#'+id), icons={"sound":"M9 17V5l12-2v12M9 6L21 4M9 9l12-2M9 17.5a3.5 2.6 -18 1 1-7 1.8 3.5 2.6 -18 1 1 7-1.8M21 15.5a3.5 2.6 -18 1 1-7 1.8 3.5 2.6 -18 1 1 7-1.8","mute":"M9 17V5l12-2v12M9 6L21 4M9 17.5a3.5 2.6 -18 1 1-7 1.8 3.5 2.6 -18 1 1 7-1.8M21 15.5a3.5 2.6 -18 1 1-7 1.8 3.5 2.6 -18 1 1 7-1.8M3 2l19 20","full":"M8 3H4q-1 0-1 1v4M16 3h4q1 0 1 1v4M3 16v4q0 1 1 1h4M16 21h4q1 0 1-1v-4","exitFull":"M3 8h5V3M16 3v5h5M3 16h5v5M21 16h-5v5","help":"M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20ZM9.1 9a3 3 0 1 1 4 2.8q-1.1.5-1.1 2.3M12 17h.01","hand":"M6.6 12.4V5.7a1.52 1.52 0 0 1 3.04 0v5.1V3.3a1.55 1.55 0 0 1 3.1 0v7.2-5.9a1.53 1.53 0 1 1 3.06 0v6.3-4.1a1.5 1.5 0 0 1 3 0v7.7a7.1 7.1 0 0 1-7.2 7.3c-2.6 0-4.2-1-5.9-3.3L2 13.2c-1.1-1.7.8-3.4 2.2-2.1l2.4 2.6v-1.3Z","photo":"M20.8 12v6.6a2.2 2.2 0 0 1-2.2 2.2H5a2.2 2.2 0 0 1-2.2-2.2V5.4A2.2 2.2 0 0 1 5 3.2h7.5M3 17l4.1-4.2a1.5 1.5 0 0 1 2.1 0l3.1 3.1m-2.1 2.2 6.1-6.2a1.6 1.6 0 0 1 2.2 0l2.3 2.4M18.8 2v6.4M15.6 5.2H22M10.3 8a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0","save":"M12 2v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4","close":"M6 6l12 12M18 6 6 18","less":"M5 12h14","more":"M5 12h14M12 5v14","left":"M15 5l-7 7 7 7","right":"M9 5l7 7-7 7","trash":"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"};
const svg=name=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
for(const e of root.querySelectorAll('[data-icon]'))e.insertAdjacentHTML('afterbegin',svg(e.dataset.icon));
const setName=(btn,name)=>{btn.title=name;btn.setAttribute('aria-label',name)};
const embedded=window.top!==window.self;
if(embedded)root.classList.add("embedded");
let timer;
function say(words,ms=3200){
 const box=$('toast');box.textContent=words;box.hidden=false;box.classList.add('toastIn');
 clearTimeout(timer);timer=setTimeout(()=>{box.hidden=true},ms)
}

// The build inlines these files in a single function so an exported copy can
// serialize the whole application without loading scripts from disk or a CDN.
// @include scene.js
// @include particles.js
// @include photos.js
// @include export.js
// @include gestures.js
// @include music.js
// @include controls.js

makeLights();
resize();
addFiles(gift, true);
draw(performance.now());
}
