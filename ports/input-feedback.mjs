// Optional paint after accepted input; never queues, debounces or owns game input.
const animations=new WeakMap();
const palettes={mash:['#fff5cc',.82],miss:['#ff809b',.9],correct:['#9effda',.88],jump:['#fff3ad',.83],double:['#adffeb',.92],buffer:['#fff3ad',.67]};
export function feedback(mark,kind,reduced=false){
 if(!mark?.animate||reduced||!Object.hasOwn(palettes,kind))return;
 const [color,opacity]=palettes[kind];
 animations.get(mark)?.cancel();
 mark.style.setProperty('--cue-color',color);
 const a=mark.animate([{opacity,transform:'scale(.97)'},{opacity:0,transform:'scale(1)'}],{duration:135,easing:'cubic-bezier(.18,.65,.3,1)'});
 animations.set(mark,a);
}
