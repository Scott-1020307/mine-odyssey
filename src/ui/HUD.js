
import { Vector3 } from '@babylonjs/core';

export class HUD {
  constructor(player) {
    this.player = player;
    this.mining = null;
    this.moveVector = new Vector3(0, 0, 0);
    this.mobileHandlers = [];
  }

  setMining(mining) {
    this.mining = mining;
  }

  attach() {
    const lamp = document.getElementById('lamp-button');
    const mine = document.getElementById('mine-button');
    const pickup = document.getElementById('pickup-button');

    lamp?.addEventListener('click', () => {
      this.player.toggleLamp();
    });

    pickup?.addEventListener('click', () => {
      this.mining?.collectNearby();
    });

    mine?.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    const mobile =
      ('ontouchstart' in window) ||
      navigator.maxTouchPoints > 0;

    if (!mobile) return;

    const move = document.getElementById('move-pad');
    const look = document.getElementById('look-pad');

    if (!move || !look) return;

    const knob = move.querySelector('.pad-knob');

    move.style.touchAction = 'none';
    look.style.touchAction = 'none';

    let moveId = null;
    let lookId = null;
    let origin = null;
    let lastLook = null;

    const resetMove = () => {
      moveId = null;
      this.moveVector.set(0, 0, 0);

      if (knob) {
        knob.style.transform = 'translate(0px, 0px)';
      }
    };

    move.addEventListener('pointerdown', (e) => {
      if (moveId !== null) return;

      e.preventDefault();
      moveId = e.pointerId;

      origin = {
        x: e.clientX,
        y: e.clientY
      };

      move.setPointerCapture(e.pointerId);
    });

    move.addEventListener('pointermove', (e) => {
      if (e.pointerId !== moveId) return;

      e.preventDefault();

      const dx = e.clientX - origin.x;
      const dy = e.clientY - origin.y;

      const distance = Math.hypot(dx, dy);
      const scale = Math.min(1, 48 / (distance || 1));

      const x = dx * scale;
      const y = dy * scale;

      if (knob) {
        knob.style.transform = `translate(${x}px, ${y}px)`;
      }

      this.moveVector.set(x / 48, 0, y / 48);
    });

    move.addEventListener('pointerup', (e) => {
      if (e.pointerId === moveId) resetMove();
    });

    move.addEventListener('pointercancel', resetMove);

    look.addEventListener('pointerdown', (e) => {
      if (lookId !== null) return;

      e.preventDefault();
      lookId = e.pointerId;

      lastLook = {
        x: e.clientX,
        y: e.clientY
      };

      look.setPointerCapture(e.pointerId);
    });

    look.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookId) return;

      e.preventDefault();

      const dx = e.clientX - lastLook.x;
      const dy = e.clientY - lastLook.y;

      lastLook = {
        x: e.clientX,
        y: e.clientY
      };

      const camera = this.player.camera;

      camera.rotation.y += dx * 0.0042;
      camera.rotation.x += dy * 0.0032;

      camera.rotation.x = Math.max(
        -1.15,
        Math.min(1.15, camera.rotation.x)
      );
    });

    const resetLook = () => {
      lookId = null;
      lastLook = null;
    };

    look.addEventListener('pointerup', resetLook);
    look.addEventListener('pointercancel', resetLook);

    // 使用 Babylon.js 場景更新循環控制移動
    this.player.scene.onBeforeRenderObservable.add(() => {
      const camera = this.player.camera;
      const delta = Math.min(
        this.player.game.engine.getDeltaTime(),
        50
      );

      const input = this.moveVector;

      if (input.lengthSquared() < 0.001) return;

      const forward = camera.getDirection(Vector3.Forward());
      const right = camera.getDirection(Vector3.Right());

      forward.y = 0;
      right.y = 0;

      forward.normalize();
      right.normalize();

      const movement = forward
        .scale(-input.z)
        .add(right.scale(input.x));

      if (movement.lengthSquared() > 1) {
        movement.normalize();
      }

      movement.scaleInPlace(0.095 * delta / 16.67);

      camera.cameraDirection.addInPlace(movement);
    });
  }
}
