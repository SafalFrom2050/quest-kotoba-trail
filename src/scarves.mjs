import { LESSONS } from './content.mjs';

export const SCARVES=[
  {name:'Vermilion',need:0,base:'#e62818',light:'#ff5233',dark:'#aa1920'},
  {name:'Jade',need:3,base:'#009886',light:'#00e6bc',dark:'#06545c'},
  {name:'Blossom',need:9,base:'#e83384',light:'#ff98ca',dark:'#9b2256'},
  {name:'Twilight',need:18,base:'#6539d2',light:'#ab92ff',dark:'#2d214b'},
  {name:'Sunrise',need:39,base:'#ff9d08',light:'#ffeb61',dark:'#be551a'},
  {name:'Glacier',need:51,base:'#156dc2',light:'#8dfaff',dark:'#122658'},
  {name:'Fireworks',need:66,base:'#e53660',light:'#ffe99b',dark:'#522166'}
];
export const COATS=[
  {id:'snow',name:'Snow',color:'#fff4dd',tip:'#f25133'},
  {id:'ember',name:'Ember',color:'#e87227',tip:'#fffcdf'},
  {id:'dusk',name:'Dusk',color:'#454471',tip:'#8de3ff'}
];
const ids=LESSONS.flatMap(lesson=>lesson.questions.map(q=>q.id));
export const starCount=progress=>ids.filter(id=>progress.stars.includes(id)).length;
export function equipped(progress){
  const chosen=SCARVES[progress.preferences.scarf];
  return chosen&&chosen.need<=starCount(progress)?chosen:SCARVES[0];
}
