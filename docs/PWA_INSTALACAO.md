# Ementa360 Beach PWA

O manifesto e os ícones estão disponíveis na raiz do site. Para testar no Chrome Android, publique a pasta que contém `index.html`, `manifest.webmanifest`, `sw.js` e a pasta `icons/` no **mesmo site Netlify existente**. Confirme que o deploy está Live. Reabra o site em HTTPS pelo Chrome e use **Instalar app**. O cliente usa `/` e a equipe `/?equipe=1` com o mesmo aplicativo instalado.

O service worker só armazena imagens/manifesto de instalação, não armazena páginas autenticadas, pedidos nem requisições ao Supabase; o cardápio exige internet para operar.
