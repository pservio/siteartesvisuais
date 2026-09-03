# Como o site usa a planilha "conteúdo do site"

O site lê a planilha do Google **ao vivo, toda vez que a página carrega**.
Não há build nem publicação: o técnico edita a planilha, o visitante recarrega
o site e o conteúdo novo já aparece.

- Planilha: `https://docs.google.com/spreadsheets/d/1MQV0ofTg6Q3zAgYLjRfyuEZ1571-7V0b-LD8S24Z6Pg`
- A planilha **precisa continuar compartilhada** como *"Qualquer pessoa com o link — Leitor"*.
  Se isso mudar, o site para de atualizar (mas continua mostrando a última
  versão que carregou, guardada no navegador de cada visitante).
- Para trocar de planilha: editar a constante `SHEET_ID` no início de `js/main.js`.

## Abas e colunas (não renomear as abas nem as colunas)

### aba `projetos` → seção *Projetos*
| Coluna | Uso no site | Obrigatório |
|---|---|---|
| `Slug` | identificador interno | não (mas ajuda) |
| `Thumb` | imagem do card — link do Google Drive | não |
| `Título` | título do card | **sim** |
| `Tipo` | define em qual faixa aparece (ver regra abaixo) | **sim** |
| `Professor responsável` | nome exibido no card (o site remove "Prof. Dr.") | não |
| `Data de início` | ex.: `2023` | não |
| `Data de finalização` | ex.: `2025` ou `em andamento` | não |
| `Descrição` | parágrafo curto no card (máx. ~4 linhas visíveis) | não |
| `Link da pagina do projeto` | botão "Saiba mais" (abre em nova aba) | não |

**Regra do `Tipo` → faixa:**
- contém "extensão" → faixa **Extensão**
- contém "pesquisa" **ou** "inovação" → faixa **Pesquisa**
- qualquer outro (ensino, monitoria, PIBID / iniciação à docência) → faixa **Ensino**

### aba `professores` → seção *Corpo docente*
| Coluna | Uso | Obrigatório |
|---|---|---|
| `Nome do professor` | nome no card | **sim** |
| `lattes` | botão "Currículo Lattes" | não |
| `Formação` | linha abaixo do nome (ex.: "Doutor em Artes Visuais") | não |
| `Minibio` | texto que aparece no card, **cortado em 3 linhas com "…"** | não |
| `fotografia do professor` | foto — link do Google Drive | não |
| `fotografia do professor:alt` | descrição da foto p/ acessibilidade | não (usa "Foto de [nome]") |

A ordem dos cards no site = ordem das linhas na planilha.

### aba `depoimentos` → *História → Depoimentos*
| Coluna | Uso |
|---|---|
| `genero` | `egresso` / `egressa` / `egresse` → controla o rótulo "Egress_ do curso" |
| `egresso` | nome da pessoa |
| `depoimento` | texto (sem aspas — o site já formata) |
| `thumb` | foto — link do Google Drive |

### aba `areadoaluno` → seção *Área dos alunos*
| Coluna | Uso |
|---|---|
| `tipo` | `Documentos` ou `Formulários` (define a lista) |
| `nome` | texto do link |
| `link` | destino (Drive, Google Docs, etc. — abre em nova aba) |

### aba `curriculo` → seção *Currículo* (carrossel de períodos)
Uma linha **por disciplina**. O site agrupa pelas linhas cujo `periodo` é numerado
(`1º` … `8º`) e monta um card por período. Linhas com `periodo` = `Ao longo do curso`
ficam guardadas na planilha mas **não** aparecem no carrossel da home.

| Coluna | Uso no site |
|---|---|
| `periodo` | `1º` … `8º` (ou `Ao longo do curso`) — agrupa as disciplinas |
| `ch_periodo` | carga horária total do período (ex.: `390h`) — repetir igual em todas as linhas do mesmo período; o site usa o primeiro valor |
| `disciplina` | nome exibido na lista do card |
| `ch_teorica` `ch_pratica` `ch_total` | horas (números) — hoje só usados como referência interna |
| `creditos` | número — referência interna |
| `departamento` | sigla (DART, DEII, …) — referência interna |
| `ementa` | texto da ementa — guardado para uso futuro (ainda não exibido no site) |
| `observacao` | ex.: `Estágio supervisionado` — referência interna |

Dados de origem (PPC 2018) em [`dados/curriculo.csv`](dados/curriculo.csv). As abas
`curriculo_optativas` e `curriculo_prerequisitos` (arquivos em `dados/`) ainda
**não são lidas** pelo site — são só material para quando essas seções existirem.

## Imagens (Google Drive)

- Basta colar o **link de compartilhamento** do arquivo no Drive
  (`.../file/d/XXXX/view`). O site converte sozinho para imagem.
- **Cada arquivo de imagem precisa estar compartilhado** como
  *"Qualquer pessoa com o link"*. O ideal é manter todas numa pasta do Drive
  já compartilhada assim.
- Formatos: JPG ou PNG. Recomendado ≤ 1500 px no lado maior.
- Proporção: fotos de professor ficam **circulares** (o centro é o que aparece);
  thumbs de projeto são recortadas em faixa horizontal.

> ⚠️ O Google às vezes limita o carregamento de muitas imagens do Drive de uma
> vez. O site tem uma rotina de nova tentativa, mas se você notar fotos que não
> aparecem, geralmente resolve recarregar a página. Para robustez total seria
> necessário um passo de publicação que baixe as imagens — fora do escopo atual.

## Ajustes recomendados na planilha (limpeza)

1. **`projetos` / `Tipo`** — padronizar a grafia. Sugestão: usar validação de
   dados (lista suspensa) com: `Projeto de ensino`, `Projeto de pesquisa`,
   `Projeto de extensão`, `Programa de iniciação à docência (PIBID)`,
   `Projeto de inovação`, `Projeto de monitoria`.
2. **`projetos` / `Descrição`** — só 1 de 19 preenchida. Sem descrição o card
   fica pobre. Vale preencher ao menos 1–2 frases por projeto.
3. **`projetos` / `Slug`** — a linha "Alvo - Artes Visuais" está sem slug.
   Gerar slug a partir do título (minúsculas, hífens).
4. **`professores` / `fotografia do professor:alt`** — vazia em todos; opcional,
   mas melhora acessibilidade.
5. **`areadoaluno` / `nome`** — vários têm espaços sobrando no fim (o site limpa,
   mas é bom arrumar).
6. **`depoimentos`** — remover a 1ª linha em branco (cosmético).
7. **Validação de dados** também em `depoimentos/genero` (egresso/egressa/egresse)
   e `areadoaluno/tipo` (Documentos/Formulários) evita erros de digitação.
