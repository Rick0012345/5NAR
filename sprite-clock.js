// Discrete frames; no interpolation, image warping or geometry animation.
export class SpriteClock {
 constructor(count,fps){this.count=count;this.fps=fps;this.elapsed=0;this.previous=null;}
 resetTimestamp(){this.previous=null;}
 tick(now,paused=false){
  if(this.previous!==null&&!paused)this.elapsed+=Math.max(0,now-this.previous);
  this.previous=now;
  return Math.floor(this.elapsed*this.fps/1000)%this.count;
 }
}
