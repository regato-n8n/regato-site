# Regato Minérios: landing page

Site com formulário de captação de fornecedores e painel administrativo.

**Tecnologias:** Node.js 22 sem framework, SQLite nativo, Nodemailer (e-mail) e Sharp (imagens). HTML gerado no servidor, CSS e JavaScript puros, sem etapa de build.

## Estrutura

| Caminho | O que faz |
| --- | --- |
| `src/content.js` | Textos padrão e campos editáveis no painel |
| `src/page.js` | HTML da página, da política e do 404 |
| `src/server.js` | Rotas, formulário e API do painel |
| `src/mail.js` | Modelo, envio e reenvio de e-mails |
| `src/auth.js` | Primeiro acesso, login e limite de tentativas |
| `src/images.js`, `src/slots.js` | Logo e fotos substituíveis |
| `src/settings.js`, `src/validate.js` | Validação do painel e do formulário |
| `src/store.js` | Banco, sessões e cifragem da senha de e-mail |
| `public/` | CSS, JavaScript, fontes e painel |
| `data/` | Criada ao rodar: banco, uploads e chave. Faça backup. |

## Rodar no computador

```
npm install
SITE_URL=http://localhost:3000 npm start
npm test
```

## Primeiro acesso ao painel

1. Veja o log do servidor. Na Hostinger: VPS > Gerenciador Docker > projeto `regato-testes` > Logs.
2. Copie o código de primeiro acesso, abra `/admin` e crie a sua senha.

## Uso do painel (`/admin`)

- **Logo:** Logo e imagens > Enviar nova logo (PNG, SVG ou WebP).
- **E-mail:** E-mail > Conta de envio. No Gmail, use uma senha de app. Depois, "Enviar e-mail de teste".
- **Modelo do e-mail:** mesma tela, com variáveis, ordem dos campos, cores e prévia.
- **WhatsApp, Instagram, Facebook, GA4 e Meta Pixel:** Contato e integrações.
- **Textos, perguntas, fotos e política de privacidade:** Textos, Perguntas e Logo e imagens.

Se o e-mail falhar, o cadastro continua salvo em Cadastros e é reenviado automaticamente.

## Publicar na VPS com Docker e Traefik

O `docker-compose.yml` baixa uma versão fixa deste repositório (`REF`, um commit) e guarda os dados no volume `dados`.
Para atualizar, troque `REF` pelo novo commit e publique de novo. O volume é preservado.
Para mudar de domínio, troque `SITE_URL`, a regra `Host(...)` e aponte o DNS para a VPS.

## Antes do lançamento definitivo

- Ligar a conta de e-mail e fazer um envio real.
- Informar o WhatsApp.
- Revisar a política de privacidade com um responsável jurídico (razão social e CNPJ não foram informados).
- Em Contato e integrações, permitir que o site apareça no Google quando estiver no domínio final.
