/** Convert the finite sticky scroll runway into equally spaced stages. */
export function journeyStageAt(offset:number,distance:number,count:number):number{
 if(!Number.isFinite(offset)||!Number.isFinite(distance)||distance<=0||count<=1)return 0;
 return Math.max(0,Math.min(count-1,Math.floor(offset/distance*count)));
}
/** Manual selection lands in the middle of a stage, not on a boundary. */
export function journeyStageOffset(index:number,distance:number,count:number):number{
 if(!Number.isFinite(distance)||distance<=0||count<=0)return 0;
 return (Math.max(0,Math.min(count-1,index))+.5)/count*distance;
}

/** Actual journey scroll completion, including partial progress within a stage. */
export function journeyProgress(offset:number,distance:number):number{
 if(!Number.isFinite(offset)||!Number.isFinite(distance)||distance<=0)return 0;
 return Math.max(0,Math.min(1,offset/distance));
}
