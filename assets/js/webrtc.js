'use strict';
class MeetWebRTC {
  constructor(o) {
    this.peerId = o.peerId; this.signaling = o.signaling; this.cb = o;
    this.localStream = new MediaStream(); this.rawCameraStream = null;
    this.audioTrack = null; this.camTrack = null; this.screenTrack = null;
    this.micOn = true; this.camOn = true; this.isScreenSharing = false; this.virtualBgMode = 'none';
    this.peers = {}; this.chain = Promise.resolve(); this.mon = {}; this.speaking = {}; this.ac = null;
    this.cfg = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }] };
    this.tick = setInterval(() => this.tickSpeaking(), 200);
    this.onGesture = () => this.ac && this.ac.state === 'suspended' && this.ac.resume();
    document.addEventListener('click', this.onGesture);
  }
  pref(k) { return localStorage.getItem('gm_' + k) || ''; }
  async getTrack(kind) {
    if (!navigator.mediaDevices) return null;
    const id = this.pref(kind === 'audio' ? 'audio_in' : 'video_in');
    const base = kind === 'audio' ? { echoCancellation: true, noiseSuppression: true } : { width: { ideal: 1280 }, height: { ideal: 720 } };
    for (const c of id ? [{ ...base, deviceId: { exact: id } }, base] : [base]) {
      try { return (await navigator.mediaDevices.getUserMedia({ [kind]: c })).getTracks()[0]; } catch (e) { this.lastError = e; }
    }
    return null;
  }
  notify() { this.cb.onLocalStreamUpdated && this.cb.onLocalStreamUpdated(this.localStream); }
  async initLocalMedia({ micOn = true, camOn = true, virtualBgMode = 'none' } = {}) {
    this.virtualBgMode = virtualBgMode;
    this.audioTrack = await this.getTrack('audio');
    if (this.audioTrack) { this.audioTrack.enabled = micOn; this.localStream.addTrack(this.audioTrack); this.watch(this.peerId, new MediaStream([this.audioTrack])); }
    this.micOn = !!this.audioTrack && micOn;
    this.camTrack = await this.getTrack('video');
    if (this.camTrack) { this.rawCameraStream = new MediaStream([this.camTrack]); if (camOn) this.localStream.addTrack(this.camTrack); else this.camTrack.stop(); }
    this.camOn = !!this.camTrack && camOn;
    this.notify();
  }
  toggleMicrophone() {
    if (!this.audioTrack) { this.micOn = false; return false; }
    this.micOn = !this.micOn; this.audioTrack.enabled = this.micOn; return this.micOn;
  }
  async toggleCamera(force) {
    const want = typeof force === 'boolean' ? force : !this.camOn;
    if (want) {
      if (!this.camTrack || this.camTrack.readyState !== 'live') {
        this.camTrack = await this.getTrack('video');
        if (this.camTrack) this.rawCameraStream = new MediaStream([this.camTrack]);
      }
      if (!this.camTrack) { this.camOn = false; this.notify(); this.errToast(); return false; }
      this.camOn = true; if (!this.isScreenSharing) this.setTrack('video', this.camTrack);
    } else {
      this.camOn = false; this.camTrack && this.camTrack.stop(); if (!this.isScreenSharing) this.setTrack('video', null);
    }
    this.notify(); return this.camOn;
  }
  errToast() {
    const n = !navigator.mediaDevices ? 'Insecure' : (this.lastError && this.lastError.name) || '';
    const msg = { NotAllowedError: '摄像头权限被拒绝：请点击地址栏左侧图标，允许使用摄像头后重试', NotReadableError: '摄像头正被其他程序或浏览器窗口占用，请关闭后重试', NotFoundError: '未找到摄像头设备，请检查是否已连接', Insecure: '摄像头需要 HTTPS 或 localhost 才能使用' }[n] || '无法打开摄像头，请检查浏览器权限';
    const box = document.getElementById('toastContainer'); if (!box) return;
    box.querySelectorAll('.toast-err').forEach(e => e.remove());
    const t = document.createElement('div'); t.className = 'toast-item toast-err'; t.textContent = msg; box.appendChild(t);
    setTimeout(() => t.remove(), 6000);
  }
  setVirtualBackground(mode) { this.virtualBgMode = mode; return Promise.resolve(); }
  async switchDevices() {
    if (this.audioTrack) this.audioTrack.stop();
    const a = await this.getTrack('audio');
    if (a) { a.enabled = this.micOn; this.audioTrack = a; this.setTrack('audio', a); this.watch(this.peerId, new MediaStream([a])); }
    if (this.camOn) {
      this.camTrack && this.camTrack.stop();
      const v = await this.getTrack('video');
      if (v) { this.camTrack = v; this.rawCameraStream = new MediaStream([v]); if (!this.isScreenSharing) this.setTrack('video', v); }
      else { this.camOn = false; if (!this.isScreenSharing) this.setTrack('video', null); }
    }
    this.applySpeaker(); this.notify();
  }
  applySpeaker() {
    const id = this.pref('audio_out'); if (!id) return;
    document.querySelectorAll('.video-tile:not(.is-local) video').forEach(v => v.setSinkId && v.setSinkId(id).catch(() => {}));
  }
  async startScreenShare() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) throw new Error('unsupported');
    const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    this.screenTrack = s.getVideoTracks()[0]; this.isScreenSharing = true;
    this.screenTrack.onended = () => { if (!this.isScreenSharing) return; this.stopScreenShare(); this.cb.onScreenShareStopped && this.cb.onScreenShareStopped(); };
    this.setTrack('video', this.screenTrack); this.notify();
  }
  async stopScreenShare() {
    if (!this.isScreenSharing) return;
    this.isScreenSharing = false;
    if (this.screenTrack) { this.screenTrack.onended = null; this.screenTrack.stop(); this.screenTrack = null; }
    if (this.camOn && (!this.camTrack || this.camTrack.readyState !== 'live')) this.camTrack = await this.getTrack('video');
    this.setTrack('video', this.camOn && this.camTrack ? this.camTrack : null);
    if (this.camOn && !this.camTrack) this.camOn = false;
    this.notify();
  }
  /* ---- peer connections (mesh, perfect negotiation) ---- */
  ensure(id) {
    if (this.peers[id]) return this.peers[id];
    const pc = new RTCPeerConnection(this.cfg);
    const P = { pc, polite: this.peerId > id, making: false, ignore: false, remote: new MediaStream() };
    this.peers[id] = P;
    this.localStream.getTracks().forEach(t => pc.addTrack(t, this.localStream));
    pc.ontrack = e => {
      if (!P.remote.getTracks().includes(e.track)) P.remote.addTrack(e.track);
      this.cb.onRemoteStream && this.cb.onRemoteStream(id, P.remote);
      this.watch(id, P.remote); setTimeout(() => this.applySpeaker(), 300);
    };
    pc.onicecandidate = e => e.candidate && this.signaling.sendSignal(id, { c: e.candidate });
    pc.onnegotiationneeded = async () => {
      try { P.making = true; await pc.setLocalDescription(); this.signaling.sendSignal(id, { d: pc.localDescription }); }
      catch (e) { console.warn(e); } finally { P.making = false; }
    };
    pc.oniceconnectionstatechange = () => { if (pc.iceConnectionState === 'failed') pc.restartIce(); };
    return P;
  }
  syncParticipants(list) {
    const ids = list.map(p => p.peerId).filter(i => i !== this.peerId);
    ids.forEach(i => this.ensure(i));
    Object.keys(this.peers).forEach(i => { if (!ids.includes(i)) this.removePeer(i); });
  }
  handleSignal(s) { this.chain = this.chain.then(() => this.processSignal(s)); }
  async processSignal(s) {
    const P = this.ensure(s.from), pc = P.pc, d = s.data || {};
    try {
      if (d.d) {
        const collision = d.d.type === 'offer' && (P.making || pc.signalingState !== 'stable');
        P.ignore = !P.polite && collision;
        if (P.ignore) return;
        await pc.setRemoteDescription(d.d);
        if (d.d.type === 'offer') { await pc.setLocalDescription(); this.signaling.sendSignal(s.from, { d: pc.localDescription }); }
      } else if (d.c) {
        try { await pc.addIceCandidate(d.c); } catch (e) { if (!P.ignore) throw e; }
      }
    } catch (e) { console.warn('signal error', e); }
  }
  setTrack(kind, track) {
    this.localStream.getTracks().filter(t => t.kind === kind).forEach(t => this.localStream.removeTrack(t));
    if (track) this.localStream.addTrack(track);
    Object.values(this.peers).forEach(({ pc }) => {
      const tr = pc.getTransceivers().find(t => t.receiver.track && t.receiver.track.kind === kind);
      if (tr) {
        if (track && (tr.direction === 'recvonly' || tr.direction === 'inactive')) tr.direction = 'sendrecv';
        tr.sender.replaceTrack(track).catch(() => {});
      } else if (track) pc.addTrack(track, this.localStream);
    });
  }
  removePeer(id) {
    const P = this.peers[id];
    if (P) { P.pc.onicecandidate = P.pc.ontrack = P.pc.onnegotiationneeded = null; P.pc.close(); delete this.peers[id]; }
    delete this.mon[id];
    if (this.speaking[id]) { this.speaking[id] = false; this.cb.onSpeakingChange && this.cb.onSpeakingChange(id, false); }
    this.cb.onRemoteStreamRemoved && this.cb.onRemoteStreamRemoved(id);
  }
  /* ---- active speaker (Web Audio analyser) ---- */
  watch(id, stream) {
    const a = stream.getAudioTracks()[0]; if (!a || (this.mon[id] && this.mon[id].tid === a.id)) return;
    try {
      this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
      const an = this.ac.createAnalyser(); an.fftSize = 512;
      this.ac.createMediaStreamSource(new MediaStream([a])).connect(an);
      this.mon[id] = { an, tid: a.id, buf: new Uint8Array(an.fftSize), loud: 0 };
    } catch (e) {}
  }
  tickSpeaking() {
    const now = Date.now();
    for (const id in this.mon) {
      const m = this.mon[id]; m.an.getByteTimeDomainData(m.buf);
      let s = 0; for (const x of m.buf) { const v = (x - 128) / 128; s += v * v; }
      if (Math.sqrt(s / m.buf.length) > 0.035 && !(id === this.peerId && !this.micOn)) m.loud = now;
      const sp = now - m.loud < 500;
      if (sp !== !!this.speaking[id]) { this.speaking[id] = sp; this.cb.onSpeakingChange && this.cb.onSpeakingChange(id, sp); }
    }
  }
  cleanup() {
    clearInterval(this.tick); document.removeEventListener('click', this.onGesture);
    Object.keys(this.peers).forEach(i => this.removePeer(i));
    [this.audioTrack, this.camTrack, this.screenTrack].forEach(t => t && t.stop());
    this.localStream.getTracks().forEach(t => this.localStream.removeTrack(t));
    this.isScreenSharing = false; this.mon = {};
    this.ac && this.ac.close().catch(() => {}); this.ac = null;
  }
}
