import { Engine, Scene } from '@babylonjs/core';

export class Game {
  constructor(containerId) {
    const canvas = document.createElement('canvas');
    canvas.id = 'renderCanvas';
    document.getElementById(containerId).appendChild(canvas);
    this.canvas = canvas;
    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false, stencil: true, adaptToDeviceRatio: true,
      powerPreference: 'high-performance'
    });
    this.scene = new Scene(this.engine);
    if (typeof this.scene.getUniqueId !== 'function') {
      throw new Error(`Babylon Scene API mismatch: getUniqueId missing (Scene=${this.scene.getClassName?.() || typeof this.scene}, core=${Engine.Version || 'unknown'})`);
    }
    this.scene.collisionsEnabled = true;
  }
  start() {
    this.engine.runRenderLoop(() => {
      if (this.scene.activeCamera) this.scene.render();
    });
  }
}