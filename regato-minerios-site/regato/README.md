# Regato Minérios: landing page
Tecnologia: Node 20.11+, Nodemailer, HTML/CSS/JS sem framework.
`server.js` (site, envio, admin) · `admin.html` · `public/` · `data/` (criada ao rodar: configurações e uploads; faça backup).

## Ativar
1. `npm install`
2. `cp .env.example .env` e preencha você mesmo no servidor:
   - `ADMIN_PASSWORD`: mínimo 10 caracteres (sem ela o admin fica bloqueado).
   - `SMTP_USER` / `SMTP_PASS`: conta que envia. No Gmail, ative a verificação em duas etapas e crie uma "senha de app".
   - `SITE_URL`: endereço final (SEO e Open Graph).
3. `npm start` e abra http://localhost:3000

## Admin: /admin/
- Logo: "Logo" > escolha o arquivo (PNG, SVG, WebP).
- WhatsApp: ex. 55 + DDD + número, só dígitos. O botão só aparece depois disso.
- E-mail: edite os campos, "Ver prévia", "Salvar".
- Fotos, textos, GA4 e Pixel no mesmo painel.

## Publicar (VPS)
Envie a pasta, rode com `pm2 start npm --name regato -- start` ou Docker, e coloque Nginx/Traefik com HTTPS na frente
(obrigatório: a senha do admin trafega no cabeçalho). Com proxy, use `TRUST_PROXY=1`.
Hospedagem só de arquivos estáticos não funciona, pois o envio precisa do Node.

## Antes de publicar
- Adicionar as fotos reais ou licenciadas (hoje há o padrão da marca no lugar).
- Testar um envio real e conferir a caixa de spam.
- Revisar a Política de Privacidade com um responsável jurídico (razão social e CNPJ não informados).
