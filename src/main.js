import './style-explore.css';
import { Game } from './core/Game.js';
import { PlayerController } from './player/PlayerController.js';
import { CaveScene } from './world/CaveScene.js';
import { buildBranchMine } from './world/BranchMine.js';
import { HUD } from './ui/HUD.js';
import { MiningSystem } from './mining/MiningSystem.js';
import { JournalUI } from './ui/JournalUI.js';
import { SaveManager } from './save/SaveManager.js';

const selectedMine='amethyst';
const loading=document.getElementById('loading');
loading.style.display='flex';
loading.querySelector('span').textContent='正在開啟礦坑…';

let game,scene,buildStage='建立遊戲引擎';
try {
  const gameHost=document.getElementById('game');
  game=new Game('game');
  buildStage='建立洞穴與材質';
  scene=new CaveScene(game,selectedMine);
  await scene.build();
  buildStage='建立第一人稱玩家';
  const player=new PlayerController(game,scene);
  player.attach();
let branchMineQueued=false;
game.scene.onBeforeRenderObservable.add(()=>{
  if(branchMineQueued || player.position.z < 12.5) return;
  branchMineQueued=true;
  const buildWhenIdle=()=>{ try { buildBranchMine(game.scene); } catch(error) { console.error('支線礦道載入失敗',error); } };
  if('requestIdleCallback' in window) requestIdleCallback(buildWhenIdle,{timeout:1800});
  else setTimeout(buildWhenIdle,350);
});
  const hud=new HUD(player);
  buildStage='建立採礦系統';
  const mining=new MiningSystem(game,player,scene);
  hud.setMining(mining);
  buildStage='建立礦物圖鑑';
  const journal=new JournalUI(mining);
  const save=new SaveManager();
  buildStage='開啟存檔';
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
} catch(error) {
  console.error('Mine Odyssey startup failed:',error);
  loading.style.display='flex';
  loading.querySelector('b').textContent='啟動遇到問題';
  loading.querySelector('span').textContent='請重新整理頁面；若持續發生，請回報此畫面。';
  const detail=document.createElement('small');
  detail.style.cssText='max-width:min(88vw,560px);margin-top:12px;color:#d6b8a4;text-align:center;overflow-wrap:anywhere;';
  detail.style.whiteSpace='pre-wrap';
  detail.textContent=`階段：${buildStage}\n${error?.stack || error?.message || String(error)}`;
  loading.appendChild(detail);
}
