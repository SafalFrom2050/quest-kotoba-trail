const $ = id => document.getElementById(id);
const switchIcon = (button,icon,title) => {
  button.title = title;
  button.setAttribute('aria-label',title);
  button.querySelector('use').setAttribute('href','#'+icon);
};

export function bindMenu(app) {
  for (const button of document.querySelectorAll('[data-dismiss]')) {
    button.onclick = () => button.closest('dialog').close();
  }
  const settings = $('settings-dialog');
  const open = id => {
    $(id).showModal();
    void app.audio.unlock().then(() => app.audio.cue('click'));
  };
  $('settings-button').onclick = $('pause-settings').onclick = () => {
    if (app.phase === 'playing') app.pause();
    open('settings-dialog');
  };
  $('trails-button').onclick = () => {app.renderTrails();open('trail-dialog');};
  $('controls-button').onclick = $('settings-controls').onclick = () => open('controls-dialog');
  const full = $('fullscreen-button');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { app.toast('Full screen is unavailable in this window.'); }
    if (app.phase === 'playing') app.focusGame();
  };
  document.addEventListener('fullscreenchange',()=> {
    const expanded = !!document.fullscreenElement;
    switchIcon(full, expanded ? 'shrink' : 'expand', expanded ? 'Exit full screen' : 'Full screen');
  });
  const mute = $('mute-button');
  app.syncMute = () => {
    const quiet = !app.audio.music && !app.audio.sound;
    switchIcon(mute,quiet ? 'muted' : 'sound',quiet ? 'Enable audio' : 'Mute audio');
  };
  mute.onclick = () => {
    const { music, sound } = app.audio;
    if (music || sound) app.beforeMute = { music,sound };
    const next = (music || sound) ? { music:false, sound:false } : (app.beforeMute || {music:true,sound:true});
    for (const key of ['sound','music']) app.store.setPreference(key, next[key]);
    app.renderPreferences();
    void app.audio.unlock().then(()=>app.audio.cue('click'));
    if (app.phase === 'playing') app.focusGame();
  };
  settings.onclose = () => {
    if (app.phase === 'pause') $('resume-button').focus();
  };

  const stick = $('stick'), thumb = stick.firstElementChild;
  let touch = null;
  const drag = event => {
    if (event.pointerId !== touch) return;
    const rect = stick.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    const scale = Math.max(1,Math.hypot(x,y)/.31);
    thumb.style.transform = 'translate('+x*rect.width/scale+'px,'+y*rect.height/scale+'px)';
    const input = app.engine.input;
    if (app.engine.renderer) {
      input.right = y < -.12; input.left = y > .12;
      input.west = x < -.14; input.east = x > .14;
    } else {
      input.right = x > .1; input.left = x < -.1;
    }
  };
  stick.onpointerdown = event => {
    if (touch != null || app.phase !== 'playing') return;
    touch = event.pointerId;
    stick.setPointerCapture(touch);
    drag(event);
  };
  stick.onpointermove = drag;
  app.releaseStick = () => {
    touch = null;
    thumb.style.transform = '';
    const input = app.engine.input;
    input.right = input.left = input.east = input.west = false;
  };
  stick.onlostpointercapture = stick.onpointerup = stick.onpointercancel = event => {
    if (touch === event.pointerId) app.releaseStick();
  };
}

// Independent small particles leave the original title painting untouched.
export function titleWind(canvas) {
  const ctx = canvas.getContext('2d');
  const seeds = Array.from({length:66},(_,i)=>({
    x:Math.random(),y:Math.random(),speed: .25 + Math.random()*.75,
    size:(i%3 ? 2 : 7)*(.42+Math.random()),petal:i%3===0,
  }));
  let drawing = false;
  return (time, enabled) => {
    if (!enabled) {
      if (drawing) ctx.clearRect(0,0,canvas.width,canvas.height);
      drawing = false;
      return;
    }
    drawing = true;
    const w = innerWidth, h = innerHeight, t = time*.001;
    if (canvas.width !== w || canvas.height !== h) { canvas.width=w; canvas.height=h; }
    ctx.clearRect(0,0,w,h);
    for(const p of seeds) {
      const u = (p.x + 1 - t*p.speed*.037%1)*w;
      const y = (p.y*h + t*p.speed*(p.petal?38:-18))%(h+40);
      const a = p.speed*t*2 + p.x*16;
      ctx.save();
      ctx.translate(u%w+Math.sin(a)*10,(y+h+40)%(h+40)-20);
      ctx.rotate(a);
      ctx.globalAlpha = .46+.32*Math.sin(a);
      ctx.fillStyle = p.petal?'#ffc3ce':'#fff9a0';
      if(p.petal) {
        ctx.scale(p.size,p.size*(.4+.55*Math.cos(a)));
        ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(0,-1.25,1,-.3);
        ctx.lineTo(.75,0);ctx.lineTo(1,.28);ctx.quadraticCurveTo(0,1,-1,0);ctx.fill();
      } else {
        ctx.shadowColor='#ffab22';ctx.shadowBlur=6;
        ctx.beginPath();ctx.arc(0,0,p.size,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
  };
}
