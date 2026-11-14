// The simulated shift starts at 16:20. Only active, unpaused game time advances it.
export function clockFrames(elapsed){
 const seconds=16*3600+20*60+Math.floor(Math.max(0,elapsed)/1000);
 return {second:seconds%60,minute:Math.floor(seconds/60)%60,hour:Math.round(seconds/720)%60};
}
