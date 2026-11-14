async page => {

 await page.evaluate(async()=>{
  const image=new Image();image.src='assets/pixel-v2/room.png';await image.decode();
  const hand=document.createElement('canvas');hand.width=64;hand.height=36;
  const hc=hand.getContext('2d',{willReadFrequently:true});hc.drawImage(image,909,86,64,36,0,0,64,36);
  const data=hc.getImageData(0,0,64,36);
  for(let y=0;y<36;y++)for(let x=0;x<64;x++){
   const i=(y*64+x)*4;
   // Isolate the existing dark pointer; remove the beige dial around it.
   const axis=8+(x-6)*.4;
   if(x<3||x>60||Math.abs(y-axis)>5||Math.max(data.data[i],data.data[i+1],data.data[i+2])>90)data.data[i+3]=0;
  }
  hc.putImageData(data,0,0);
  document.body.replaceChildren();document.body.style.cssText='background:transparent;margin:0';document.documentElement.style.background='transparent';
  for(const [kind,length,thickness] of [['hour',.62,1.2],['minute',.9,.8],['second',1,.3]]){
   const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=768;
   const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
   for(let frame=0;frame<60;frame++){
    c.save();c.translate(frame%10*128+64,Math.floor(frame/10)*128+64);
    c.rotate(frame/60*Math.PI*2-Math.PI/2);
    c.scale(length,thickness);c.rotate(-Math.atan2(20,50));
    c.drawImage(hand,-6,-8);c.restore();
   }
   sheet.id='bake-'+kind;sheet.style.display='block';document.body.append(sheet);
  }

 });
 for(const kind of ["hour","minute","second"])await page.locator("#bake-"+kind).screenshot({path:"D:/5NAR/assets/sprites-v2/clock-"+kind+".png",omitBackground:true});
 return 'Clock sprites baked: 3 sheets × 60 positions.';
}

