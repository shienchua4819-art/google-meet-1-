'use strict';
class MeetSignaling {
  constructor({ code, peerId, name, pollIntervalMs = 750, onParticipants, onSignal, onEvent, api = 'api/signal.php' }) {
    Object.assign(this, { code, peerId, name, api, onParticipants, onSignal, onEvent });
    this.interval = pollIntervalMs; this.since = 0; this.seen = new Set(); this.timer = null; this.busy = false; this.joined = false;
    this.state = { micOn: true, camOn: true, screenSharing: false, handRaised: false };
    window.addEventListener('pagehide', () => {
      if (this.joined && navigator.sendBeacon) navigator.sendBeacon(this.api, new Blob([JSON.stringify({ action: 'leave', code: this.code, peerId: this.peerId })], { type: 'application/json' }));
    });
  }
  async call(action, extra = {}) {
    const r = await fetch(this.api, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, code: this.code, peerId: this.peerId, ...extra }) });
    const j = await r.json();
    if (!j.success) throw new Error(j.error || 'Request failed');
    return j;
  }
  async join(info = {}) {
    if (info.name) this.name = info.name;
    ['micOn', 'camOn', 'screenSharing', 'handRaised'].forEach(k => { if (k in info) this.state[k] = !!info[k]; });
    const j = await this.call('join', { name: this.name, state: this.state });
    this.since = j.since; this.joined = true;
    this.onParticipants && this.onParticipants(j.participants);
    this.timer = setInterval(() => this.poll(), this.interval);
    return j;
  }
  async poll() {
    if (this.busy || !this.joined) return;
    this.busy = true;
    try {
      const j = await this.call('heartbeat', { name: this.name, state: this.state, since: this.since });
      this.since = Math.max(this.since, j.since);
      this.onParticipants && this.onParticipants(j.participants);
      (j.signals || []).forEach(s => this.onSignal && this.onSignal(s));
      (j.events || []).forEach(e => { if (this.seen.has(e.n)) return; this.seen.add(e.n); this.onEvent && this.onEvent(e); });
    } catch (e) { console.warn('poll failed', e); }
    this.busy = false;
  }
  sendMediaState(micOn, camOn) { Object.assign(this.state, { micOn, camOn }); return this.call('update', { state: this.state }); }
  event(type, payload) { return this.call('event', { type, payload }); }
  sendScreenShareState(on) { this.state.screenSharing = on; return this.event('screen_share', { screenSharing: on }); }
  sendHandRaise(up) { this.state.handRaised = up; return this.event('hand_raise', { handRaised: up }); }
  sendReaction(emoji, label) { return this.event('reaction', { emoji, label }); }
  sendCaption(text, final = true) { return this.event('caption', { text, final }); }
  sendChat(text) { return this.event('chat', { text }); }
  sendSignal(to, data) { return this.call('signal', { to, data }).catch(() => {}); }
  async leave() { clearInterval(this.timer); this.joined = false; try { await this.call('leave'); } catch (e) {} }
}
