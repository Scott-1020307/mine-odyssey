import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';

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
    this.scene.collisionsEnabled = true;
  }
  start() {
    this.engine.runRenderLoop(() => {
      if (this.scene.activeCamera) this.scene.render();
    });
  }
}