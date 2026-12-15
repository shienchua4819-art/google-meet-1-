'use strict';
class MeetSettingsModal {
  static SHORT = [['Ctrl + D', 'Turn microphone on/off'], ['Ctrl + E', 'Turn camera on/off'], ['C', 'Turn captions on/off']];
  constructor(o = {}) { this.o = o; this.cur = 'audio'; this.ms = null; this.cs = null; this.raf = 0; this.ctx = null; this.build(); }
  get(k) { return localStorage.getItem('gm_' + k) || ''; }
  $(s) { return this.el.querySelector(s); }
  build() {
    const m = this.el = document.createElement('div');
    m.className = 'modal-overlay';
    m.innerHTML = `<div class="modal-box"><div class="modal-head"><h3>Settings</h3><button class="icon-btn" data-x>✕</button></div>
      <div class="tabs"><button data-t="audio">Audio</button><button data-t="video">Video</button><button data-t="general">General</button></div>
      <div class="tp" data-p="audio"><label>Microphone<select id="sm"></select></label><div class="meter"><i></i></div>
        <label>Speakers<select id="ss"></select></label><button class="btn" id="ts">Test speaker</button></div>
      <div class="tp hidden" data-p="video"><label>Camera<select id="sc"></select></label><video class="sprev" autoplay muted playsinline></video></div>
      <div class="tp hidden" data-p="general"><table class="kt">${MeetSettingsModal.SHORT.map(s => `<tr><td><kbd>${s[0]}</kbd></td><td>${s[1]}</td></tr>`).join('')}</table></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) this.close(); const t = e.target.closest('[data-t]'); if (t) this.tab(t.dataset.t); });
    const changed = () => this.o.onDeviceChange && this.o.onDeviceChange({ audioInputId: this.get('audio_in'), videoInputId: this.get('video_in'), audioOutputId: this.get('audio_out') });
    this.$('#sm').onchange = e => { localStorage.setItem('gm_audio_in', e.target.value); changed(); this.stopMic(); this.startMic(); };
    this.$('#ss').onchange = e => { localStorage.setItem('gm_audio_out', e.target.value); changed(); };
    this.$('#sc').onchange = e => { localStorage.setItem('gm_video_in', e.target.value); this.stopCam(); changed(); setTimeout(() => this.startCam(), 400); };
    this.$('#ts').onclick = () => this.testSpeaker();
  }
  async open(tab) { this.el.classList.add('open'); await this.list(); this.tab(tab || this.cur); }
  close() { this.el.classList.remove('open'); this.stopMic(); this.stopCam(); }
  tab(t) {
    this.cur = t; this.stopMic(); this.stopCam();
    this.el.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    this.el.querySelectorAll('.tp').forEach(p => p.classList.toggle('hidden', p.dataset.p !== t));
    if (t === 'audio') this.startMic(); if (t === 'video') this.startCam();
  }
  async list() {
    if (!navigator.mediaDevices) return;
    let d = await navigator.mediaDevices.enumerateDevices();
    if (d.some(x => !x.label)) {
      for (const c of [{ audio: true, video: true }, { audio: true }]) {
        try { (await navigator.mediaDevices.getUserMedia(c)).getTracks().forEach(t => t.stop()); d = await navigator.mediaDevices.enumerateDevices(); break; } catch (e) {}
      }
    }
    const fill = (sel, kind, key, label) => {
      const s = this.$(sel), cur = this.get(key), l = d.filter(x => x.kind === kind);
      s.innerHTML = l.length ? l.map((x, i) => `<option value="${x.deviceId}">${(x.label || label + ' ' + (i + 1)).replace(/</g, '&lt;')}</option>`).join('') : `<option value="">Default</option>`;
      if (l.some(x => x.deviceId === cur)) s.value = cur;
    };
    fill('#sm', 'audioinput', 'audio_in', 'Microphone'); fill('#ss', 'audiooutput', 'audio_out', 'Speaker'); fill('#sc', 'videoinput', 'video_in', 'Camera');
  }
  async startMic() {
    if (!navigator.mediaDevices) return;
    try {
      const id = this.$('#sm').value;
      this.ms = await navigator.mediaDevices.getUserMedia({ audio: id ? { deviceId: { exact: id } } : true });
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const an = this.ctx.createAnalyser(); an.fftSize = 256;
      this.ctx.createMediaStreamSource(this.ms).connect(an);
      const b = new Uint8Array(an.fftSize), bar = this.$('.meter i');
      const loop = () => { an.getByteTimeDomainData(b); let s = 0; for (const x of b) { const v = (x - 128) / 128; s += v * v; }
        bar.style.width = Math.min(100, Math.sqrt(s / b.length) * 300) + '%'; this.raf = requestAnimationFrame(loop); };
      loop();
    } catch (e) {}
  }
  stopMic() { cancelAnimationFrame(this.raf); this.ms && this.ms.getTracks().forEach(t => t.stop()); this.ms = null; this.ctx && this.ctx.close().catch(() => {}); this.ctx = null; const i = this.$('.meter i'); if (i) i.style.width = 0; }
  async startCam() {
    if (!navigator.mediaDevices) return;
    try { const id = this.$('#sc').value; this.cs = await navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id } } : true }); this.$('.sprev').srcObject = this.cs; } catch (e) {}
  }
  stopCam() { this.cs && this.cs.getTracks().forEach(t => t.stop()); this.cs = null; const v = this.$('.sprev'); if (v) v.srcObject = null; }
  testSpeaker() {
    const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain();
    o.frequency.value = 523; g.gain.value = 0.2; o.connect(g);
    const id = this.$('#ss').value;
    if (id && HTMLMediaElement.prototype.setSinkId) {
      const d = c.createMediaStreamDestination(); g.connect(d); const a = new Audio(); a.srcObject = d.stream; a.setSinkId(id).catch(() => {}).finally(() => a.play());
    } else g.connect(c.destination);
    o.start(); setTimeout(() => { o.stop(); c.close(); }, 700);
  }
}
