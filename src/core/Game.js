import { Engine, Scene } from '@babylonjs/core';

export class Game {
  constructor(containerId) {
    const host = document.getElementById(containerId);
    if (!host) throw new Error('Game host element #' + containerId + ' was not found');

    const canvas = document.createElement('canvas');
    canvas.id = 'renderCanvas';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    host.appendChild(canvas);
    this.canvas = canvas;
    this.engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      antialias: true,
      adaptToDeviceRatio: true,
      powerPreference: 'high-performance'
    });
    this.scene = new Scene(this.engine);
    this.scene.collisionsEnabled = true;
    this.running = false;
    this.lastRenderError = null;

    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      this.showRenderFailure('顯示卡的 WebGL 繪圖環境中斷，正在等待瀏覽器恢復。');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lastRenderError = null;
      this.engine.resize();
    });
  }

  showRenderFailure(message) {
    let panel = document.getElementById('render-diagnostic');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'render-diagnostic';
      panel.style.cssText = 'position:fixed;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:min(90vw,620px);padding:18px 20px;background:#171b20f2;border:1px solid #c6a66e;color:#f2e8d8;border-radius:10px;font:14px/1.7 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:0 12px 50px #000b';
      document.body.appendChild(panel);
    }
    panel.textContent = '3D 畫面診斷\n' + message;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.engine.resize();
    this.engine.runRenderLoop(() => {
      try {
        if (!this.scene || this.scene.isDisposed) {
          this.showRenderFailure('場景已被釋放，無法繪製。');
          return;
        }
        if (!this.scene.activeCamera || this.scene.activeCamera.isDisposed()) {
          this.showRenderFailure('場景已建立，但沒有可用的玩家相機。');
          return;
        }
        this.scene.render();
      } catch (error) {
        const message = error?.stack || error?.message || String(error);
        if (message !== this.lastRenderError) {
          this.lastRenderError = message;
          console.error('Mine Odyssey render failed:', error);
          this.showRenderFailure(message);
        }
      }
    });
  }
}
