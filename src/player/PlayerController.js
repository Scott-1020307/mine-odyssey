
import { UniversalCamera, Vector3 } from '@babylonjs/core';

export class PlayerController {
  constructor(game, cave) {
    this.game = game;
    this.scene = game.scene;
    this.cave = cave;

    this.camera = new UniversalCamera(
      'first person explorer',
      new Vector3(0, 1.7, -8),
      this.scene
    );

    this.camera.minZ = 0.08;
    this.camera.fov = 1.12;
    this.camera.speed = 0.12;
    this.camera.angularSensibility = 3800;
    this.camera.inertia = 0.72;

    this.camera.applyGravity = true;
    this.camera.ellipsoid = new Vector3(0.38, 0.82, 0.38);
    this.camera.checkCollisions = true;

    this.camera.keysUp = [87, 38];
    this.camera.keysDown = [83, 40];
    this.camera.keysLeft = [65, 37];
    this.camera.keysRight = [68, 39];

    this.camera.attachControl(this.game.canvas, true);
    this.scene.activeCamera = this.camera;

    this.lampOn = true;

    // 頭燈位置與方向跟隨第一人稱攝影機
    this.scene.onBeforeRenderObservable.add(() => {
      if (!this.cave.headlamp || !this.camera) return;

      const forward = this.camera.getForwardRay(1).direction;
      const up = this.camera.upVector;

      const lampPosition = this.camera.position
        .add(forward.scale(0.2))
        .add(up.scale(0.05));

      this.cave.headlamp.position.copyFrom(lampPosition);
      this.cave.headlamp.direction.copyFrom(forward);

      // 限制玩家探索範圍
      this.camera.position.y = Math.max(
        1.35,
        this.camera.position.y
      );

      this.camera.position.x = Math.max(
        -4.15,
        Math.min(4.15, this.camera.position.x)
      );

      this.camera.position.z = Math.max(
        -9.5,
        Math.min(23.5, this.camera.position.z)
      );
    });

    // 電腦版滑鼠控制
    this.game.canvas.addEventListener('click', () => {
      if (!('ontouchstart' in window)) {
        this.game.canvas.requestPointerLock?.();
      }
    });

    // 鍵盤 F 切換頭燈
    this.keyHandler = (event) => {
      if (event.code === 'KeyF') {
        this.toggleLamp();
      }
    };

    window.addEventListener('keydown', this.keyHandler);
  }

  attach() {
    this.scene.activeCamera = this.camera;
  }

  toggleLamp() {
    this.lampOn = !this.lampOn;

    if (this.cave.headlamp) {
      this.cave.headlamp.setEnabled(this.lampOn);
    }

    const state = document.getElementById('lamp-state');
    const indicator = document.querySelector('.lamp');

    if (state) {
      state.textContent = this.lampOn ? 'ON' : 'OFF';
    }

    if (indicator) {
      indicator.style.opacity = this.lampOn ? '1' : '0.25';
    }
  }

  dispose() {
    window.removeEventListener('keydown', this.keyHandler);
  }
}
