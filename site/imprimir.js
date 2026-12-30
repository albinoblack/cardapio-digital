{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),brl=n=>(+n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const qr=x=>{const q=qrcode(0,'M');q.addData(x);q.make();return q.createSvgTag({cellSize:4,margin:8,scalable:true})};
let d=null;try{d=JSON.parse(localStorage.getItem('cardapio-imprimir'))}catch{}
const F=document.getElementById('folha');
if(!d)F.innerHTML='<p>Abra esta folha pelo painel, na aba QR e impressão.</p>';
else if(d.q.startsWith('qr='))F.innerHTML=`<div id="mesas">${Array.from({length:Math.min(100,+d.q.slice(3)||1)},(_,i)=>`<div class="m">${esc(d.shop.name)}${qr(d.link+'?mesa='+(i+1))}<b>Mesa ${i+1}</b>Aponte a câmera para ver o cardápio</div>`).join('')}</div>`;
else F.innerHTML=`<header><div><h1>${esc(d.shop.name)}</h1><p>${esc([d.shop.line,d.shop.hours].filter(Boolean).join('. '))}</p></div>${qr(d.link)}</header><div id="menu">${d.cats.map(c=>[c,d.items.filter(i=>i.cat===c.id&&i.on)]).filter(x=>x[1].length).map(([c,l])=>`<section><h2>${esc(c.name)}</h2>${l.map(i=>`<div class="i"><div class="l"><span>${esc(i.name)}</span>${i.sizes?.length?'':`<span>${brl(i.price)}</span>`}</div><p>${esc(i.desc)}</p>${i.tags?.length?`<p>${esc(i.tags.join(', '))}</p>`:''}${(i.sizes||[]).map(o=>`<div class="o"><span>${esc(o.n)}</span><b>${brl(o.p)}</b></div>`).join('')}${(i.extras||[]).map(o=>`<div class="o"><span>Adicional: ${esc(o.n)}</span><span>${brl(o.p)}</span></div>`).join('')}</div>`).join('')}</section>`).join('')}</div>${d.shop.fee?'<p>Serviço de 10% opcional.</p>':''}<p>Preços de ${new Date().toLocaleDateString('pt-BR')}.</p>`;
document.getElementById('ok').onclick=()=>print();
}
