import './style-explore.css';
import { Game } from './core/Game.js';
import { PlayerController } from './player/PlayerController.js';
import { CaveScene } from './world/CaveScene.js';
import { buildBranchMine } from './world/BranchMine.js';
import { HUD } from './ui/HUD.js';
import { MiningSystem } from './mining/MiningSystem.js';
import { JournalUI } from './ui/JournalUI.js';
import { SaveManager } from './save/SaveManager.js';

const game = new Game('game');
const scene = new CaveScene(game);
await scene.build();
buildBranchMine(game.scene);

const player = new PlayerController(game, scene);
player.attach();
const hud = new HUD(player);
const mining = new MiningSystem(game, player, scene);
hud.setMining(mining);
const journal = new JournalUI(mining);
const save = new SaveManager();

await save.open();
const saved = await save.load();
if (saved?.inventory?.length) mining.restoreInventory(saved.inventory);
mining.onInventoryChanged = async () => {
  await save.save({ inventory: mining.getInventory(), updatedAt: Date.now() });
};

hud.attach();
journal.attach();
game.start();

document.getElementById('loading').style.display = 'none';
document.getElementById('hint').textContent = '紫晶深境｜探索、採集並保存你的礦物收藏';
window.addEventListener('resize', () => game.engine.resize());
