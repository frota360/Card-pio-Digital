import { createClient } from 'npm:@supabase/supabase-js@2.49.10';

// Executar exclusivamente no servidor (Supabase Edge Function).
// SUPABASE_SERVICE_ROLE_KEY pertence apenas ao ambiente protegido do Supabase.
const endpoint = Deno.env.get('SUPABASE_URL')!;
const publishable = Deno.env.get('SUPABASE_ANON_KEY')!;
const serverSecret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
const respond = (status: number, message: string, extra: Record<string, unknown> = {}) =>
  new Response(JSON.stringify({ message, ...extra }), { status, headers });
const validUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validRoles = new Set(['waiter', 'kitchen', 'cashier', 'manager', 'restaurant_admin']);

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return respond(405, 'Método não permitido.');
  try {
    const authorization = request.headers.get('Authorization') || '';
    if (!authorization.startsWith('Bearer ')) return respond(401, 'Faça login para cadastrar funcionários.');
    const token = authorization.slice(7);
    const userClient = createClient(endpoint, publishable, { auth: { persistSession: false, autoRefreshToken: false } });
    const admin = createClient(endpoint, serverSecret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: identity, error: identityError } = await userClient.auth.getUser(token);
    if (identityError || !identity.user) return respond(401, 'Sessão inválida.');
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return respond(400, 'Cadastro inválido.');
    const restaurant = String(body.restaurant_id || '');
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const role = String(body.role || '');
    const password = String(body.password || '');
    if (!validUuid.test(restaurant) || !validRoles.has(role) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        name.length < 2 || name.length > 80 || password.length < 10 || password.length > 128)
      return respond(400, 'Confira e-mail, nome, função e senha de 10 a 128 caracteres.');

    // Confere autorização no banco protegido, não em user_metadata controlável pelo cliente.
    const caller = identity.user.id;
    const [platformCheck, staffCheck, restaurantCheck] = await Promise.all([
      admin.from('platform_admins').select('user_id').eq('user_id', caller).maybeSingle(),
      admin.from('staff_memberships').select('id').eq('user_id', caller).eq('restaurant_id', restaurant).eq('role', 'restaurant_admin').eq('active', true).maybeSingle(),
      admin.from('restaurants').select('id').eq('id', restaurant).maybeSingle()
    ]);
    if (platformCheck.error || staffCheck.error || restaurantCheck.error) return respond(500, 'Erro ao conferir permissões.');
    if (!platformCheck.data && !staffCheck.data) return respond(403, 'Somente administradores autorizados podem cadastrar.');
    if (!restaurantCheck.data) return respond(404, 'Restaurante não encontrado.');

    // Nunca redefina senhas de usuários existentes pelo formulário de cadastro.
    const { data: newAccount, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true
    });
    if (createError) {
      const exists = /already|registered|exists|duplicate|unique/i.test(createError.message || '');
      return respond(exists ? 409 : 400, exists
        ? 'Este e-mail já possui uma conta. Vincule a conta existente sem alterar a senha.'
        : 'Não foi possível criar o usuário no Auth.');
    }
    const userId = newAccount.user?.id;
    if (!userId) return respond(500, 'Cadastro incompleto.');
    const { error: membershipError } = await admin.from('staff_memberships')
      .insert({ restaurant_id: restaurant, user_id: userId, role, display_name: name, active: true });
    if (membershipError) {
      await admin.auth.admin.deleteUser(userId);
      return respond(500, 'Não foi possível vincular o funcionário; criação da conta revertida.');
    }
    return respond(201, 'Funcionário cadastrado com senha inicial.', { ok: true });
  } catch (_) {
    return respond(400, 'Não foi possível concluir o cadastro.');
  }
});
