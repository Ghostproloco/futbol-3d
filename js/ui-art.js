const base='assets/ui/';
export const money=(amount,kind='coin')=>`<span class="money ${kind}" aria-label="${amount} ${kind==='gem'?'gemas':'monedas'}"><img src="${base+kind}.webp" alt="" width="24" height="24"><b>${Number(amount).toLocaleString('es-ES')}</b></span>`;
export const actionIcon=(kind)=>{
 const paths={shot:'M4 20 18 6M10 6h8v8M4 9l2-4 4-2',pass:'M3 9h15l-4-4M18 9l-4 4M3 17h8',through:'M4 20 10 14 8 8 20 4M14 4h6v6',sprint:'m13 3-7 10h6l-1 8 8-12h-6l1-6',cross:'M3 19V9c0-6 14-6 14 0v7M13 13l4 4 4-4'};
 return `<svg class="control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[kind]||paths.shot}"/></svg>`;
};
