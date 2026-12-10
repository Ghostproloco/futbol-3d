import {TOTW_IDS} from './totw-data.js';
// Súper cartas: sus atributos pueden pasar de 99 (sin tope) y el juego los usa tal cual.
// Promo-only IDs never enter ALL_IDS, packs, ordinary club squads or the market.
const barca={name:'FC Barcelona',short:'FCB',c1:'#a50044',c2:'#004d98',shorts:'#004d98',socks:'#004d98',pattern:'stripes',gk:'#ff8c1a',league:0};
const ajax={name:'Ajax',short:'AJA',c1:'#f6f6f6',c2:'#cf152d',shorts:'#f6f6f6',socks:'#f6f6f6',pattern:'centre',gk:'#37ab72',league:5};
export const SPECIAL_CARDS=Object.freeze({
 990001:Object.freeze({id:990001,name:'Messi',edition:'2012 · Barcelona',ovr:115,pos:'DC',club:1,nat:'ar',num:10,pac:106,sho:114,pas:112,dri:125,def:45,sta:98,super:true,skills:['Regate imposible','Conducción pegada','Rosca al palo largo','Pase filtrado'],gk:8,skin:0,hair:16,hairCol:1,beard:0,height:.944,build:.94,special:true,clubKey:1,historicalClub:barca,portraitKit:barca}),
 990002:Object.freeze({id:990002,name:'Antony',edition:'2020 · Ajax',ovr:104,pos:'MD',club:5,nat:'br',num:39,pac:105,sho:98,pas:96,dri:110,def:45,sta:92,super:true,skills:['Giro 360','Trivela','Recorte hacia dentro'],gk:7,skin:2,hair:10,hairCol:0,beard:0,height:.956,build:.94,special:true,clubKey:'ajax',historicalClub:ajax,portraitKit:ajax})
});
export const isSpecialCardId=id=>Object.hasOwn(SPECIAL_CARDS,id)||TOTW_IDS.includes(id);
export const SPECIAL_CARD_COUNT=Object.keys(SPECIAL_CARDS).length+TOTW_IDS.length;
