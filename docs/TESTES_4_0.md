# Ementa360 Beach 4.0 — Testes e critérios de aceite

Data da verificação: 30/11/2026  
Projeto Supabase: `bscfydioobfchbfjhjki`  
Repositório: `frota360/Card-pio-Digital`

## Confirmado por consultas e execução

- Banco existente da Ementa360, sem criar projeto novo.
- Empresa Teste cadastrada, 20 produtos fictícios, 4 categorias e 10 mesas.
- Supabase Auth configurado no código; no momento da auditoria ainda havia **0 contas Auth**, 0 funcionários e 0 superadministradores cadastrados.
- Código JavaScript do `index.html` compilado com sucesso em verificação estática de sintaxe.
- Função `place_order` executada sob papel anônimo em transação de teste, retornando total calculado no servidor de **R$ 89,90** para peixe frito. O pedido de teste foi revertido; seu ID não permaneceu no banco.
- O papel anônimo **não** possui permissão `EXECUTE` nas funções públicas `staff_action`, `staff_item_action` ou `assign_staff`.
- Tabelas operacionais com RLS; a verificação automatizada de avisos de segurança do Supabase não apontou ocorrências na auditoria.
- O Realtime publica mudanças em `orders`, `waiter_calls` e `service_locations`.

## Correções realizadas no frontend

- Um QR Code de mesa limita a seleção àquela mesa, mesmo na Empresa Teste.
- Categorias do cardápio filtráveis.
- Identificador do último pedido preservado em `sessionStorage` para acompanhar o pedido após atualizar a aba (na mesma sessão).
- Proteção contra duplo envio do pedido enquanto a solicitação está em andamento.
- Edição de categoria e disponibilidade (esgotado/disponível) junto aos dados e à fotografia do produto.

## Ainda precisam de teste ponta a ponta com contas reais

1. Criar e confirmar conta de Superadmin no Supabase Auth; autorizar `platform_admins` somente após verificar a identidade.
2. Vincular Administrador, Cozinha e Garçom da Empresa Teste.
3. Abrir três aparelhos ou abas autenticadas e enviar um pedido pela Mesa 01.
4. Confirmar entrada de itens na cozinha, marcar todos como prontos e verificar alerta sonoro na aba do garçom.
5. Confirmar entrega, solicitar conta, encaminhar ao caixa e confirmar recebimento *simulado*.
6. Enviar imagem do produto para `ementa360-products`, alterar preço e confirmar a atualização pública.
7. Confirmar isolamento entre restaurantes com duas contas de teste independentes.
8. Verificar QR Code e notificações em páginas HTTPS em dispositivos reais.
9. Testar reconexão após perda de internet e concorrência de pedidos simultâneos.

## Limitações conhecidas

- Nenhum deploy foi realizado.
- A confirmação de pagamento é um lançamento demonstrativo; **não existe integração com Pix ou adquirente de cartões**.
- Som e notificações dependem de permissões do navegador; não existe garantia de alerta em segundo plano no telemóvel.
- Os planos e o status de mensalidade não fazem cobrança automática.
- O painel Superadmin fica inacessível até ser vinculada uma conta real verificada.
- Não atribuir segurança operacional aos PINs usados nas versões locais 3.x.

## Segurança na implantação

- Nunca incluir chave `service_role`, `sb_secret_`, senhas ou tokens privados no GitHub.
- Manter as funções privilegiadas no esquema privado `ementa_private`, políticas RLS e verificações de papel no servidor.
- Não criar política geral de escrita pública nas tabelas `orders`, `payments`, `waiter_calls`.
- Antes de publicar, rever URL permitida do Supabase Auth e política de CORS/redirect.
