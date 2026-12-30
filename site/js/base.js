/* Utilidades sem estado, usadas por todas as telas. */
export const APP = document.body.dataset.app;
export const DEMO = APP === 'demo', PAINEL = APP === 'painel', CLI = APP === 'cliente';

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const brl = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const copia = v => JSON.parse(JSON.stringify(v));
export const falha = (msg, st) => Object.assign(new Error(msg), { st });
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/* Limites de um pedido. Os mesmos de faz_pedido, em banco/. */
export const QTD_MAX = 50, LINHAS_MAX = 40;

/* preços digitados: aceita 18,50, 18.50 e R$ 1.200,00 */
export const dec = n => n.toFixed(2).replace('.', ',');
export const money = v => {
  v = v.replace(/[R$\s]/g, '');
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(v) ? +v : NaN;
};

/* guarda local que nunca quebra a tela, mesmo com o armazenamento cheio ou bloqueado */
export const lido = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const guardado = (k, v) => {
  try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
};

/* Ícones Lucide (licença ISC), só os que usamos. */
const D = {
  inicio: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  pedidos: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8M16 12H8M13 16H8"/>',
  produtos: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  categorias: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><path d="M14 4h7M14 9h7M14 15h7M14 20h7"/>',
  aparencia: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
  qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
  impressao: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  ajustes: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  conta: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  mais3: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  recolhe: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  externo: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  copiar: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  duplicar: '<path d="M15 12v6M12 15h6"/><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  lupa: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  mais: '<path d="M5 12h14M12 5v14"/>', menos: '<path d="M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  certo: '<path d="M20 6 9 17l-5-5"/>', volta: '<path d="m15 18-6-6 6-6"/>', segue: '<path d="m9 18 6-6-6-6"/>',
  sobe: '<path d="m18 15-6-6-6 6"/>', desce: '<path d="m6 9 6 6 6-6"/>',
  alca: '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
  relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  som: '<path d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>',
  semsom: '<path d="M10.27 21a2 2 0 0 0 3.46 0M17 17H4a1 1 0 0 1-.74-1.67C4.59 13.96 6 12.5 6 8a6 6 0 0 1 .26-1.74M8.67 3.01A6 6 0 0 1 18 8c0 2.69.77 4.65 1.71 6M2 2l20 20"/>',
  cheia: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"/>',
  semrede: '<path d="m2 2 20 20M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.19M21.53 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 10 5.07"/>',
  nuvem: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  olho: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  semolho: '<path d="M10.73 5.08a10.74 10.74 0 0 1 11.21 6.57 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.45 2.49M14.08 14.16a3 3 0 0 1-4.24-4.24M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14M2 2l20 20"/>',
  celular: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  computador: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  imagem: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  desfaz: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  lixo: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  estrela: '<path d="M11.5 2.6a.6.6 0 0 1 1 0l2.6 5.2 5.8.9a.6.6 0 0 1 .3 1l-4.2 4 1 5.8a.6.6 0 0 1-.9.6L12 17.4l-5.1 2.7a.6.6 0 0 1-.9-.6l1-5.8-4.2-4a.6.6 0 0 1 .3-1l5.8-.9z"/>'
};
export const ic = (n, w = 20, t = 1.75) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D[n]}</svg>`;

/* Ponte para o desenho geral, que vive em app.js. Evita importações em círculo. */
export const tela = { desenha() {}, pagina() {}, previa() {}, salva: () => true };

let relogio, volta = null;
export function toast(msg, desfazer) {
  clearTimeout(relogio);
  volta = desfazer || null;
  $('toast').innerHTML = `<div class="toast"><span>${esc(msg)}</span>${volta ? '<button data-a="undo">Desfazer</button>' : ''}</div>`;
  relogio = setTimeout(() => { $('toast').innerHTML = ''; volta = null; }, 7000);
}
export const desfaz = () => { const f = volta; volta = null; $('toast').innerHTML = ''; return f?.(); };

/* corta no centro (ou encaixa inteira), reduz e converte para JPG antes de enviar */
export const reduzFoto = (arquivo, [w, h], inteira) => new Promise((ok, no) => {
  const url = URL.createObjectURL(arquivo), m = new Image();
  m.onerror = () => no(new Error('Não consegui abrir essa imagem. Use JPG ou PNG.'));
  m.onload = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), z = (inteira ? Math.min : Math.max)(w / m.width, h / m.height);
    c.width = w; c.height = h;
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.drawImage(m, (w - m.width * z) / 2, (h - m.height * z) / 2, m.width * z, m.height * z);
    URL.revokeObjectURL(url);
    c.toBlob(b => b ? ok(b) : no(new Error('Não consegui preparar essa imagem.')), 'image/jpeg', .8);
  };
  m.src = url;
});
