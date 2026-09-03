# Licenciatura em Artes Visuais — UFMA

Landing page estática (HTML + CSS + JS puro) construída a partir do design do Figma
(`Site-artes-visuais`, frame `Desktop - 1`).

## Estrutura

```
index.html          Página única com todas as seções
css/styles.css       Estilos + tokens do design (cores, tipografia)
js/main.js           Menu mobile, carrosséis, conteúdo dinâmico (planilha)
images/              Imagens exportadas do Figma, otimizadas (JPEG)
.claude/launch.json  Config do servidor de preview local
```

## Rodar localmente

```bash
python serve.py
```

Depois abra <http://localhost:4173>. O `serve.py` é um servidor simples **sem
cache** — assim toda alteração em CSS/JS aparece no recarregamento normal, sem
precisar de "recarregar forçado". Qualquer outro servidor estático também serve
(`python -m http.server 4173`, Live Server do VS Code, etc.), mas aí lembre de
dar **Ctrl+Shift+R** quando o navegador insistir numa versão antiga.

## Publicar

É um site 100% estático — basta subir a pasta inteira para
GitHub Pages, Netlify, Vercel, ou qualquer hospedagem de arquivos.

## Seções

1. **Header** — logo + navegação (vira menu hambúrguer < 900px)
2. **Hero** — título sobre imagem de fundo
3. **Perfil do curso** — texto + 6 cards de informação
4. **Currículo** — carrossel de períodos (2 por vez)
5. **História** — texto, marcos e 6 depoimentos
6. **Galeria digital** — sanfona: a obra em foco expande ao passar o mouse / tocar
   (a outra opção estudada está em `experimentos/galeria-animacoes.html`)
7. **Corpo docente** — 12 professores (cards alternados)
8. **Projetos** — 3 faixas (ensino / pesquisa / extensão), cada uma com carrossel
9. **Área dos alunos** — listas de documentos e formulários (PDF)
10. **Footer** — logo, navegação e contatos da coordenação

## Conteúdo dinâmico (Google Sheets)

As seções **Currículo**, **Projetos**, **Corpo docente**, **Depoimentos** e
**Área dos alunos** são preenchidas em tempo real a partir de uma planilha do
Google (abas `curriculo`, `projetos`, `professores`, `depoimentos`,
`areadoaluno`) — ver [PLANILHA.md](PLANILHA.md) para as colunas e regras.

- Implementado em `js/main.js` (busca via API `gviz` do Google Sheets, sem build).
- O conteúdo que está no `index.html` dessas seções é apenas **fallback**:
  aparece enquanto a planilha carrega e caso o Google esteja indisponível.
- Cada visitante guarda a última versão boa no `localStorage` do navegador.

## Pendências de conteúdo

- **Seções fixas no código:** Hero, Perfil do curso, História (texto + marcos),
  Galeria digital, rodapé/contatos.
- **Ementas / optativas / pré-requisitos:** a aba `curriculo` já guarda as
  ementas, e `dados/` traz optativas e pré-requisitos — mas o site ainda só
  mostra a lista de disciplinas por período. Dá para exibir o resto depois.
- **Imagens do design** (`images/`): hero, fundos e galeria continuam locais.
  As fotos de professores/depoimentos/projetos vêm do Drive via planilha.

## Tokens do design

| Token | Valor |
|-------|-------|
| Fundo claro | `#f5f4f0` |
| Marrom (seções escuras) | `#3b2218` |
| Texto | `#1a1a1a` |
| Acento (botões/links) | `#ea711b` |
| Eyebrow (fundo claro) | `#80371a` |
| Eyebrow (fundo escuro) | `#939393` |
| Tipografia títulos | Inter (800) |
| Tipografia UI/corpo | Plus Jakarta Sans / Inter |
