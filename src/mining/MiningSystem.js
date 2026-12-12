import { Vector3, Color3, MeshBuilder, StandardMaterial } from '@babylonjs/core';
import { SoundManager } from '../audio/SoundManager.js';

export class MiningSystem {
  constructor(game, player, cave) {
    this.game = game; this.player = player; this.cave = cave;
    this.mineralName = cave.mineConfig?.name || '紫水晶'; this.samples = 0; this.inventory = []; this.fragments = []; this.nextSampleId = 1;
    this.onInventoryChanged = null; this.swinging = false; this.sound = new SoundManager();
    this.createHammer(); this.createImpactMaterial(); this.bindInput(); this.updateCounter();
  }
  createHammer() {
    const s = this.game.scene, anchor = this.player.handAnchor || this.player.camera;
    const handleMat = new StandardMaterial('hammer handle material', s); handleMat.diffuseColor = new Color3(.25, .14, .075);
    const metalMat = new StandardMaterial('hammer steel material', s); metalMat.diffuseColor = new Color3(.34, .38, .40); metalMat.specularColor = new Color3(.5, .5, .5);
    this.hammer = MeshBuilder.CreateBox('geological hammer handle', { width: .075, height: .48, depth: .075 }, s);
    this.hammer.parent = anchor; this.hammer.position = new Vector3(0, 0, 0); this.hammer.rotation = new Vector3(.12, 0, -.25); this.hammer.material = handleMat;
    this.hammerHead = MeshBuilder.CreateBox('geological hammer head', { width: .34, height: .105, depth: .12 }, s);
    this.hammerHead.parent = this.hammer; this.hammerHead.position = new Vector3(0, .22, 0); this.hammerHead.material = metalMat; this.hammerHead.rotation.z = .08;
  }
  createImpactMaterial() { this.flashMat = new StandardMaterial('mineral impact glint', this.game.scene); this.flashMat.emissiveColor = new Color3(.75, .48, 1); }
  bindInput() {
    // Touch look gestures only rotate the camera. Mobile mining requires the explicit mine button.
    this.game.canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) this.swing(); });
    window.addEventListener('keydown', e => { if (e.code === 'KeyE') this.collectNearby(); if (e.code === 'Space' && !e.repeat) this.swing(); });
    document.getElementById('mine-button')?.addEventListener('click', () => this.swing());
    document.getElementById('pickup-button')?.addEventListener('click', () => this.collectNearby());
    this.game.scene.onBeforeRenderObservable.add(() => {
      this.fragments = this.fragments.filter(f => {
        if (f.mesh.isDisposed()) return false;
        f.mesh.rotation.y += f.spin; f.mesh.position.y = Math.max(.08, f.mesh.position.y - f.fallSpeed);
        f.fallSpeed = Math.max(.0004, f.fallSpeed * .985); return true;
      });
    });
  }
  swing() {
    const now = performance.now(); if (this.swinging || (this.lastSwing && now - this.lastSwing < 420)) return;
    this.lastSwing = now; this.sound.miningHit(); this.swinging = true;
    this.hammer.rotation.x = -.75; this.hammer.rotation.z = -.62; const started = performance.now();
    const animate = () => {
      const t = Math.min(1, (performance.now() - started) / 210), eased = t < .48 ? t / .48 : 1 - (t - .48) / .52;
      this.hammer.rotation.x = -.75 * (1 - eased) + .12 * eased; this.hammer.rotation.z = -.62 * (1 - eased) - .25 * eased;
      if (t < 1) requestAnimationFrame(animate); else { this.hammer.rotation.x = .12; this.hammer.rotation.z = -.25; this.swinging = false; }
    };
    requestAnimationFrame(animate);
    const ray = this.player.camera.getForwardRay(5.5);
    const hit = this.game.scene.pickWithRay(ray, m => m.metadata?.kind === 'mineral' && m.isPickable);
    if (hit?.hit && hit.pickedMesh) this.damageCluster(hit.pickedMesh.metadata.cluster, hit.pickedPoint);
    else {
      const hint = document.getElementById('hint'); hint.textContent = `沒有敲到礦物，請瞄準${this.mineralName}晶體`;
      setTimeout(() => { if (hint.textContent.startsWith('沒有敲到')) hint.textContent = `瞄準${this.mineralName}並敲擊 3 次`; }, 1100);
    }
  }
  damageCluster(cluster, point) {
    if (!cluster?.active) return; cluster.hits++; const hint = document.getElementById('hint');
    if (cluster.hits < cluster.maxHits) {
      cluster.members.forEach(m => { m.scaling.y *= .93; m.material.emissiveColor = new Color3(.12 * cluster.hits, .035, .20 * cluster.hits); });
      hint.textContent = `紫晶表面出現裂痕（${cluster.hits}/${cluster.maxHits}）`; this.spawnImpact(point); this.sound.crystalCrack();
    } else {
      cluster.active = false; cluster.members.forEach(m => m.dispose()); this.spawnFragments(point); this.sound.crystalCrack();
      hint.textContent = `${this.mineralName}已敲落！靠近樣本按 E 拾取，或點擊「拾取」`; this.spawnSample(point);
    }
  }
  spawnImpact(point) {
    const spark = MeshBuilder.CreateSphere('mineral impact spark', { diameter: .09, segments: 5 }, this.game.scene);
    spark.position = point.clone(); spark.material = this.flashMat; setTimeout(() => spark.dispose(), 180);
  }
  spawnFragments(point) {
    const mat = new StandardMaterial('broken amethyst fragments', this.game.scene);
    mat.diffuseColor = new Color3(.38, .19, .58); mat.specularColor = new Color3(.7, .55, .9);
    for (let i = 0; i < 8; i++) {
      const shard = MeshBuilder.CreatePolyhedron('amethyst chip', { type: 1, size: .07 + (i % 3) * .035 }, this.game.scene);
      shard.position = point.add(new Vector3((Math.random() - .5) * .6, (Math.random() - .5) * .45, (Math.random() - .5) * .35));
      shard.material = mat; this.fragments.push({ mesh: shard, spin: (Math.random() - .5) * .04, fallSpeed: .012 + Math.random() * .012 });
      setTimeout(() => shard.dispose(), 2400);
    }
  }
  spawnSample(point) {
    const s = this.game.scene, sample = MeshBuilder.CreatePolyhedron('collectible amethyst specimen', { type: 2, size: .22 }, s);
    sample.position = point.add(new Vector3(0, -.42, .15));
    const mat = new StandardMaterial('specimen purple material', s); mat.diffuseColor = this.cave.mineConfig.color.clone(); mat.emissiveColor = this.cave.mineConfig.light.clone().scale(.25);
    sample.material = mat; sample.isPickable = false; this.sample = sample;
    sample.metadata = { sampleId: this.nextSampleId++, name: this.mineralName, formula: 'SiO₂' };
    const spin = () => { if (sample.isDisposed()) return; sample.rotation.y += .012; sample.position.y += Math.sin(performance.now() * .002) * .0007; requestAnimationFrame(spin); };
    spin();
  }
  collectNearby() {
    if (!this.sample || this.sample.isDisposed()) return;
    const distance = Vector3.Distance(this.player.position, this.sample.position), hint = document.getElementById('hint');
    if (distance > 3.2) { hint.textContent = '再靠近一點才能拾取紫水晶樣本'; return; }
    this.sample.dispose(); this.sample = null; this.samples++; this.sound.pickup();
    this.inventory.push({ id: this.nextSampleId - 1, name: this.mineralName, formula: 'SiO₂', family: '石英族', hardness: '7', system: '三方晶系', lustre: '玻璃光澤', streak: '白色', origin: '常見於火山岩氣孔或晶洞，含矽流體在空腔中逐漸沉澱、生長' });
    this.updateCounter(); if (this.onInventoryChanged) this.onInventoryChanged(); hint.textContent = '已採集紫水晶！圖鑑資料將在下一階段解鎖。';
  }
  getInventory() { return this.inventory.map(item => ({ ...item })); }
  restoreInventory(items) {
    this.inventory = Array.isArray(items) ? items.map(item => ({ ...item })) : []; this.samples = this.inventory.length;
    this.nextSampleId = this.inventory.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1; this.updateCounter();
  }
  updateCounter() {
    document.getElementById('inventory-counter').textContent = `${this.mineralName}樣本：${this.samples}`;
    document.getElementById('bag-count').textContent = this.samples;
    const progress = document.getElementById('objective-progress'), objective = document.getElementById('objective-text');
    if (progress) progress.textContent = `${Math.min(this.samples, 1)} / 1 樣本`;
    if (objective) objective.textContent = this.samples > 0 ? `完成：取得第一份${this.mineralName}樣本` : this.cave.mineConfig.objective;
  }
}
