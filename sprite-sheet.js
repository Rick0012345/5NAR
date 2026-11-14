// Page coordinates are independent from the playback clock and visual layers.
export function frameRect(clip,frame){
 if(!Number.isInteger(frame)||frame<0||frame>=clip.frameCount)throw new RangeError('Quadro fora da sequência');
 const pages=clip.pages??[{firstFrame:0,frameCount:clip.frameCount,columns:clip.columns}];
 const pageIndex=pages.findIndex(page=>frame>=page.firstFrame&&frame<page.firstFrame+page.frameCount);
 if(pageIndex<0)throw new RangeError('Quadro sem página');
 const page=pages[pageIndex],local=frame-page.firstFrame;
 return {pageIndex,x:(local%page.columns)*clip.frameWidth,y:Math.floor(local/page.columns)*clip.frameHeight,width:clip.frameWidth,height:clip.frameHeight};
}
