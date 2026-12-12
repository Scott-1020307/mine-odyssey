import './style-explore.css';
import { Game } from './core/Game.js';
import { PlayerController } from './player/PlayerController.js';
import { CaveScene } from './world/CaveScene.js';
import { buildBranchMine } from './world/BranchMine.js';
import { HUD } from './ui/HUD.js';
import { MiningSystem } from './mining/MiningSystem.js';
import { JournalUI } from './ui/JournalUI.js';
import { SaveManager } from './save/SaveManager.js';

const menu=document.getElementById('mine-select');
const cards=[...document.querySelectorAll('.mine-card')];
let selectedMine='amethyst';
cards.forEach(card=>card.addEventListener('click',()=>{
  selectedMine=card.dataset.mine;
  cards.forEach(item=>item.classList.toggle('selected',item===card));
}));
await new Promise(resolve=>{
  document.getElementById('begin-expedition').addEventListener('click',resolve,{once:true});
});
menu.classList.add('hidden');
const loading=document.getElementById('loading');
loading.style.display='flex';
loading.querySelector('span').textContent='正在開啟礦坑…';

const game=new Game('game');
const scene=new CaveScene(game,selectedMine);
await scene.build();
buildBranchMine(game.scene);
const player=new PlayerController(game,scene);
player.attach();
const hud=new HUD(player);
const mining=new MiningSystem(game,player,scene);
hud.setMining(mining);
const journal=new JournalUI(mining);
const save=new SaveManager();
await save.open();
const saved=await save.load();
if(saved?.mine===selectedMine && saved?.inventory?.length)mining.restoreInventory(saved.inventory);
mining.onInventoryChanged=async()=>{await save.save({inventory:mining.getInventory(),updatedAt:Date.now(),mine:selectedMine});};
hud.attach();
journal.attach();
game.start();
loading.style.display='none';
document.getElementById('hint').textContent=`已進入${scene.mineConfig.name}礦坑｜WASD 移動、滑鼠觀察、敲擊採集`;
window.addEventListener('resize',()=>game.engine.resize());
