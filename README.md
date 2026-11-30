# Ementa360 Beach — Tamandaré v4.0

Repositório do Cardápio Digital. A versão 4.0 está em `index.html`, conectada exclusivamente ao projeto Supabase `bscfydioobfchbfjhjki`.

## Versões
- `index.html`: interface v4.0 (Cliente, Garçom, Cozinha, Restaurante e Superadmin), uso do Supabase Auth, pedidos e chamadas via RPC, autenticação e dados em tempo real.
- `legacy-v3.4.html`: cópia preservada do protótipo 3.4 para testes locais.
- Nenhum deploy foi solicitado neste upgrade.

## Recursos existentes
Empresa Teste Ementa360 com 20 produtos e 10 mesas. Categorias, pagamentos demonstrativos, gerenciamento de comandas, cadastro de funcionários, carregamento de fotos no bucket `ementa360-products`, painel de assinaturas e QR por mesa. O banco utiliza RLS com funções que validam ações de cliente e equipe por restaurante.

## Primeiro login
O Supabase Auth não tinha contas cadastradas durante a implementação. Para ativar o primeiro Superadministrador:
1. Abra o aplicativo em um endereço HTTPS quando houver ambiente de testes publicado e crie uma conta por e-mail/senha, confirmando o e-mail.
2. No SQL Editor **do projeto Ementa360**, substitua o e-mail no comando abaixo pela conta confirmada:

```sql
insert into public.platform_admins(user_id)
select id from auth.users
where lower(email)=lower('EMAIL_CONFIRMADO')
and email_confirmed_at is not null
on conflict(user_id) do nothing;
```

Para tornar essa conta também administradora da Empresa Teste:

```sql
insert into public.staff_memberships(restaurant_id,user_id,role,display_name)
select r.id,u.id,'restaurant_admin','Administrador Teste'
from public.restaurants r cross join auth.users u
where r.slug='empresa-teste-ementa360'
and lower(u.email)=lower('EMAIL_CONFIRMADO')
and u.email_confirmed_at is not null
on conflict(restaurant_id,user_id) do nothing;
```

Outros funcionários devem criar uma conta Auth confirmada e ser vinculados pelo administrador autorizado. **Não usar PINs da versão 3.x como credenciais reais.**

## Fluxo
Cliente faz pedido via QR → itens do bar/cozinha → itens prontos → aviso ao garçom → entrega → solicitação da conta → garçom encaminha ao caixa → administrador registra recebimento **simulado** e libera a mesa.

## Segurança
Somente a chave `sb_publishable_` é usada no navegador. Nunca versionar `service_role`, tokens secretos ou senhas. A tabela `platform_admins` não tem cadastros públicos; as políticas RLS devem ser mantidas. Não usar dados de produção na Empresa Teste.

## Validação
- Confirmados: 20 produtos, 10 mesas, segurança RLS, criação transacional de pedido por usuário anônimo (rollback), recusa de consulta anônima a pagamentos e sintaxe JavaScript.
- Pendentes de teste real: logins de equipe, notificações sonoras entre aparelhos, carregamento de fotos, QR num site HTTPS e fechamento de conta entre usuários autenticados.
- Sem integração bancária ou cobrança automática de assinaturas. A plataforma não foi publicada.
