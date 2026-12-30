/* Conversa com o Supabase. A chave abaixo é pública; quem protege os dados são as regras do banco. */
import { falha, guardado, lido } from './base.js';

const SB = 'https://ontttqebovazdhhobcvg.supabase.co', PK = 'sb_publishable_LBvrHeSAxljjMDOt42m6UA_3WOFsVbh', KS = 'cardapio-sessao';
export const FOTOS = SB + '/storage/v1/object/public/fotos/';

export const AUTH = {
  invalid_credentials: 'E-mail ou senha não conferem.', email_not_confirmed: 'Confirme seu e-mail primeiro, pelo link que enviamos.',
  user_already_exists: 'Já existe uma conta com esse e-mail.', email_exists: 'Já existe uma conta com esse e-mail.',
  weak_password: 'Escolha uma senha mais forte.', same_password: 'A senha nova precisa ser diferente da atual.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Espere uma hora e tente de novo.', over_request_rate_limit: 'Muitas tentativas. Espere alguns minutos.',
  email_address_invalid: 'Confira o e-mail.', email_address_not_authorized: 'O envio de e-mails ainda não foi configurado. Fale com o suporte.',
  signup_disabled: 'Novas contas estão fechadas.', otp_expired: 'O link venceu. Peça outro.'
};

let renova = null;
export const sessao = { at: null };
Object.assign(sessao, lido(KS) || {});

export function guarda(s) {
  const antes = { id: sessao.id, email: sessao.email };
  for (const k of Object.keys(sessao)) delete sessao[k];
  if (!s) return guardado(KS, null);
  Object.assign(sessao, { at: s.access_token, rt: s.refresh_token, exp: Date.now() + (s.expires_in || 3600) * 1000, id: s.user?.id || antes.id, email: s.user?.email || antes.email });
  guardado(KS, sessao);
}
export const quemSou = u => { sessao.id = u.id; sessao.email = u.email; guardado(KS, sessao); };

/* st da falha: 0 quando não houve resposta (sem conexão ou tempo esgotado) */
export async function sb(metodo, caminho, corpo, token) {
  const foto = corpo instanceof Blob, headers = { apikey: PK };
  if (token) headers.authorization = 'Bearer ' + token;
  if (corpo) headers['content-type'] = foto ? 'image/jpeg' : 'application/json';
  let r, d = null;
  try {
    r = await fetch(SB + caminho, { method: metodo, headers, body: corpo ? foto ? corpo : JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(foto ? 60000 : 20000) });
    d = await r.json().catch(() => null);
  } catch { throw falha('Sem conexão. Tente de novo.', 0); }
  if (r.ok) return d;
  throw falha(AUTH[d?.error_code] || (d?.code === 'P0001' ? d.message : r.status === 401 ? 'Entre de novo na sua conta.'
    : r.status === 429 ? 'Muitas tentativas. Espere alguns minutos.' : 'Algo falhou do nosso lado. Tente de novo.'), r.status);
}

/* pedido autenticado do dono: renova a sessão quando está perto de vencer */
export async function meu(metodo, caminho, corpo) {
  if (!sessao.at) throw falha('Entre na sua conta.', 401);
  if (sessao.exp - Date.now() < 9e4) {
    renova ||= sb('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: sessao.rt }).then(guarda).catch(e => {
      if (e.st >= 400 && e.st < 500 && e.st !== 429) { guarda(null); throw falha('Entre de novo na sua conta.', 401); }
      throw e;
    }).finally(() => renova = null);
    await renova;
  }
  return sb(metodo, caminho, corpo, sessao.at);
}
export const rpc = (f, a) => sb('POST', '/rest/v1/rpc/' + f, a || {});
export const meuRpc = (f, a) => meu('POST', '/rest/v1/rpc/' + f, a || {});

export async function enviaFoto(blob) {
  const nome = `${sessao.id}/${crypto.randomUUID()}.jpg`;
  await meu('POST', '/storage/v1/object/fotos/' + nome, blob);
  return FOTOS + nome;
}
