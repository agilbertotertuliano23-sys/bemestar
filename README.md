# BemEstar · Hub de saúde

Página estática do hub BemEstar: Diário (sono e humor), Alive (treinos), Traço (biomecânica) e o agente BMX.

## Rodar localmente

```
python iniciar.py
```

Abre a página em http://127.0.0.1:18924/ e sobe o BMX (8740) e o Traço (18925) quando eles estão na pasta `AGENTS` ao lado.

## Publicar

É um site estático: qualquer hospedagem ou CDN serve. O `.htaccess` liga compressão e cache em Apache/LiteSpeed (Hostinger); o `_headers` faz o mesmo em Cloudflare Pages e Netlify.

- O BMX e o Traço são servidores locais. Na versão publicada, informe os endereços em `<html data-bmx-url="..." data-traco-url="...">`; sem isso, a página mostra um aviso no lugar do app.
- CSS e JS levam `?v=` no `index.html`: troque o número a cada publicação para os navegadores buscarem a versão nova.
- Diário e Alive guardam os registros no navegador (localStorage); não há servidor de dados.

## Ferramentas

- `tools/holograma.py`: gera `assets/modelos/holograma.json` (coração e frasco do hero) a partir dos GLB.
