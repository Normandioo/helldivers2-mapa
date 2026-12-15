# Gravador do histórico

Roda na Cloudflare a cada 5 minutos, mesmo com o PC desligado, e guarda o que a API do jogo informa.

## Ligar (uma vez)

Crie a conta gratuita em https://dash.cloudflare.com/sign-up e rode nesta pasta:

    npx.cmd wrangler login
    npx.cmd wrangler d1 create hd-historico        # copie o database_id para o wrangler.toml
    npx.cmd wrangler d1 execute hd-historico --remote --file schema.sql
    npx.cmd wrangler deploy                        # mostra o endereço https://hd-gravador.<conta>.workers.dev

Conferir depois de 10 minutos: `<endereço>/historico?passo=300`.

Teste sem conta: `node gravador/teste.mjs`.
