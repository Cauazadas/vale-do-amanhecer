const splits={"atlas-aranha-pedras-hek8eqtz": 2, "atlas-cachecol-slash-6mtegga9": 2, "atlas-capa-azul-bzmq73cr": 3, "atlas-casaco-prateado-x6ytnwvg": 4, "atlas-cavaleiro-preto-q3kkmgy0": 2, "atlas-caverna-3h3pnbvg": 3, "atlas-cenario-mamaco-r2cqhacn": 2, "atlas-coelho-6w7vwqmc": 2, "atlas-criador-2s5s32kn": 3, "atlas-golem-pedra-4e0a0anj": 3, "atlas-guardiao-21h5jabf": 7, "atlas-leao-kbyx5fj0": 4, "atlas-lobo-cristalino-81h1bstm": 3, "atlas-lodo-cristalino-v5sbyfst": 2, "atlas-mago-yd0q9af9": 6, "atlas-manto-sombrio-pm5dvngj": 4, "atlas-monstros-mamaco-xd9cm2ck": 5, "atlas-montaria-ew54gbnv": 4, "atlas-morcego-caverna-ny2q29jb": 2, "atlas-npcs-8spk2tez": 5, "atlas-personagem-5fqwv0hv": 2, "atlas-praca-yadxrzy6": 3, "atlas-principal-escudo-45ammmh2": 4, "atlas-principal-feminina-escudo-mhnpxxj3": 4, "casa-forja-ca2mpate": 2, "casa-taverna-e65aqamn": 2, "casa-topdown-hem2akz8": 2, "casa-vermelha-tqx1rtmm": 2, "ponte-pedra-ameevndz": 2, "portal-regiao-27jk9qp7": 2};
window.__valeAssets={};
async function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})}
for(const [name,count] of Object.entries(splits)){
 const imgs=[];for(let i=0;i<count;i++)imgs.push(await loadImg(`./assets/${name}-part${i}.png`));
 const c=document.createElement('canvas');c.width=imgs.reduce((a,i)=>a+i.naturalWidth,0);c.height=Math.max(...imgs.map(i=>i.naturalHeight));
 const x=c.getContext('2d');let dx=0;for(const img of imgs){x.drawImage(img,dx,0);dx+=img.naturalWidth}
 window.__valeAssets[name]=await new Promise(r=>c.toBlob(b=>r(URL.createObjectURL(b)),'image/png'));
}
const texts=[];for(let i=0;i<15;i++){texts.push(await (await fetch(`./assets/game-part${i}-6961e7242b.txt`)).text())}
const url=URL.createObjectURL(new Blob([texts.join('')],{type:'text/javascript'}));
await import(url);
