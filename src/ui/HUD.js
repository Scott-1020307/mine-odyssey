import { Vector3 } from '@babylonjs/core';

export class HUD {
  constructor(player) { this.player = player; this.mining = null; this.moveVector = new Vector3(0, 0, 0); }
  setMining(mining) { this.mining = mining; }
  attach() {
    document.getElementById('lamp-button')?.addEventListener('click', () => this.player.toggleLamp());
    document.getElementById('mine-button')?.addEventListener('contextmenu', e => e.preventDefault());
    const mobile = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (!mobile) return;
    const move = document.getElementById('move-pad'), look = document.getElementById('look-pad');
    if (!move || !look) return;
    const knob = move.querySelector('.pad-knob');
    move.style.touchAction = 'none'; look.style.touchAction = 'none';
    let moveId = null, lookId = null, origin = null, lastLook = null;
    const resetMove = () => {
      moveId = null; this.moveVector.set(0, 0, 0); this.player.setMoveInput(0, 0); this.player.setMobileMoving(false);
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    };
    move.addEventListener('pointerdown', e => {
      if (moveId !== null) return; e.preventDefault(); moveId = e.pointerId; this.player.setMobileMoving(true);
      origin = { x: e.clientX, y: e.clientY }; move.setPointerCapture(e.pointerId);
    });
    move.addEventListener('pointermove', e => {
      if (e.pointerId !== moveId) return; e.preventDefault();
      const dx = e.clientX - origin.x, dy = e.clientY - origin.y, distance = Math.hypot(dx, dy);
      const scale = Math.min(1, 48 / (distance || 1)), x = dx * scale, y = dy * scale;
      if (knob) knob.style.transform = `translate(${x}px, ${y}px)`;
      this.moveVector.set(x / 48, 0, y / 48); this.player.setMoveInput(this.moveVector.x, this.moveVector.z);
    });
    move.addEventListener('pointerup', e => { if (e.pointerId === moveId) resetMove(); });
    move.addEventListener('pointercancel', resetMove);
    look.addEventListener('pointerdown', e => {
      if (lookId !== null) return; e.preventDefault(); lookId = e.pointerId;
      lastLook = { x: e.clientX, y: e.clientY }; look.setPointerCapture(e.pointerId);
    });
    look.addEventListener('pointermove', e => {
      if (e.pointerId !== lookId) return; e.preventDefault();
      const dx = e.clientX - lastLook.x, dy = e.clientY - lastLook.y;
      lastLook = { x: e.clientX, y: e.clientY }; this.player.look(dx, dy);
    });
    const resetLook = () => { lookId = null; lastLook = null; };
    look.addEventListener('pointerup', resetLook); look.addEventListener('pointercancel', resetLook);
  }
}
