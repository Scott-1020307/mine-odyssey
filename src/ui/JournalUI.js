import { SpecimenViewer } from '../minerals/SpecimenViewer.js';

export class JournalUI {
  constructor(mining){this.mining=mining;this.viewer=new SpecimenViewer();}
  attach(){
    const panel=document.getElementById('panel'),content=document.getElementById('panel-content');
    const title=document.getElementById('panel-title');
    const close=()=>panel.classList.add('hidden');
    document.getElementById('panel-close').addEventListener('click',close);
    document.getElementById('bag-open').addEventListener('click',()=>this.showBag());
    document.getElementById('journal-open').addEventListener('click',()=>this.showJournal());
    document.getElementById('viewer-close').addEventListener('click',()=>this.viewer.close());
  }
  showBag(){
    const panel=document.getElementById('panel'),content=document.getElementById('panel-content');
    document.getElementById('panel-title').textContent='礦物背包';
    const items=this.mining.getInventory();
    if(!items.length){content.innerHTML='<div class="empty-note">背包目前是空的。找到紫晶礦脈，敲落並拾取樣本，就能在這裡查看收藏。</div>';}
    else{
      content.innerHTML=items.map((item,i)=>`<div class="specimen-card"><div><b>${item.name} #${i+1}</b><small>${item.formula} · ${item.family}</small></div><button data-view="${i}">觀察樣本</button></div>`).join('');
      content.querySelectorAll('[data-view]').forEach(btn=>btn.addEventListener('click',()=>this.openSpecimen(items[Number(btn.dataset.view)])));
    }
    panel.classList.remove('hidden');
  }
  showJournal(){
    const panel=document.getElementById('panel'),content=document.getElementById('panel-content');
    document.getElementById('panel-title').textContent='礦物圖鑑';
    const known=this.mining.getInventory().length>0;
    content.innerHTML=`
      <div class="specimen-card"><div><b>紫水晶（Amethyst）</b><small>${known?'已發現 · 石英的紫色品種':'未發現 · 探索晶洞後解鎖'}</small></div><span>${known?'✓':'🔒'}</span></div>
      ${known?`<div class="fact-grid">
        <div class="fact"><small>化學式</small><b>SiO₂</b></div>
        <div class="fact"><small>礦物分類</small><b>矽酸鹽</b></div>
        <div class="fact"><small>莫氏硬度</small><b>7</b></div>
        <div class="fact"><small>晶系</small><b>三方晶系</b></div>
        <div class="fact"><small>光澤</small><b>玻璃光澤</b></div>
        <div class="fact"><small>條痕</small><b>白色</b></div>
      </div><p class="empty-note">紫水晶是石英的紫色品種，顏色主要與微量鐵及天然輻射等因素有關。天然紫水晶常見於火山岩氣孔或晶洞中，晶體在空腔內逐漸生長。</p>`:
      `<p class="empty-note">尚未採集紫水晶。前往深處尋找紫色晶體，採集樣本後即可解鎖完整礦物資料。</p>`}`;
    panel.classList.remove('hidden');
  }
  openSpecimen(item){
    document.getElementById('panel').classList.add('hidden');
    document.getElementById('specimen-name').textContent=item.name;
    this.viewer.open();
  }
}