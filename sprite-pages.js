// Keep only the current and next decoded bitmap. Compressed sources stay with the loader.
export class SpritePages {
 constructor(count,load){this.count=count;this.load=load;this.entries=new Map();this.wanted=new Set();this.disposed=false;}
 ensure(index){
  let entry=this.entries.get(index);
  if(entry)return entry;
  entry={bitmap:null,promise:null,error:null};this.entries.set(index,entry);
  entry.promise=Promise.resolve(this.load(index)).then(bitmap=>{
   if(this.disposed||!this.wanted.has(index)||this.entries.get(index)!==entry){bitmap.close();return;}
   entry.bitmap=bitmap;
  }).catch(error=>{entry.error=error;throw error;});
  entry.promise.catch(()=>{});
  return entry;
 }
 select(index){
  if(this.disposed)return null;
  this.wanted=new Set([index,(index+1)%this.count]);
  for(const [id,entry] of this.entries){if(!this.wanted.has(id)){entry.bitmap?.close();this.entries.delete(id);}}
  for(const id of this.wanted)this.ensure(id);
  return this.entries.get(index).bitmap;
 }
 async ready(index){this.select(index);await Promise.all([...this.entries.values()].map(entry=>entry.promise));}
 get error(){return [...this.entries.values()].find(entry=>entry.error)?.error;}
 dispose(){this.disposed=true;for(const entry of this.entries.values())entry.bitmap?.close();this.entries.clear();this.wanted.clear();}
}
