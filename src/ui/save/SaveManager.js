const DB_NAME = 'mine-odyssey';
const STORE = 'player-data';
const SAVE_KEY = 'main-save';

export class SaveManager {
  constructor(){ this.db=null; this.fallback=null; }
  async open(){
    if(!('indexedDB' in window)) return false;
    try{
      this.db=await new Promise((resolve,reject)=>{
        const request=indexedDB.open(DB_NAME,1);
        request.onupgradeneeded=()=>{
          const db=request.result;
          if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE);
        };
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
      return true;
    }catch(err){
      console.warn('IndexedDB unavailable; using session fallback.',err);
      return false;
    }
  }
  async load(){
    if(this.db){
      try{
        return await new Promise((resolve,reject)=>{
          const tx=this.db.transaction(STORE,'readonly');
          const req=tx.objectStore(STORE).get(SAVE_KEY);
          req.onsuccess=()=>resolve(req.result||null);
          req.onerror=()=>reject(req.error);
        });
      }catch(err){console.warn('Save read failed',err);}
    }
    try{return JSON.parse(localStorage.getItem('mine-odyssey-save')||'null');}
    catch{return this.fallback;}
  }
  async save(data){
    this.fallback=data;
    if(this.db){
      try{
        await new Promise((resolve,reject)=>{
          const tx=this.db.transaction(STORE,'readwrite');
          tx.objectStore(STORE).put(data,SAVE_KEY);
          tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
        });
        return true;
      }catch(err){console.warn('IndexedDB save failed',err);}
    }
    try{localStorage.setItem('mine-odyssey-save',JSON.stringify(data));return true;}
    catch{return false;}
  }
}