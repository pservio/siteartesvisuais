# Como ligar as planilhas à página

São duas planilhas no Google:

| Planilha | Quem vê | Para quê |
|---|---|---|
| **De trabalho** (`planilha-trabalho.xlsx`) | só a equipe, por convite | preencher tudo, inclusive o que falta autorizar |
| **Do site** | qualquer pessoa com o link (somente leitura) | a página lê daqui |

A planilha do site é preenchida por fórmula. Sem `autorizado = sim`, ela não recebe legenda, nomes, autor nem link.

## 1. Planilha de trabalho

Envie `planilha-trabalho.xlsx` ao Google Drive, abra e use **Arquivo → Salvar como Planilhas Google**. Compartilhe só com e-mails da equipe.

## 2. Planilha do site

Crie uma planilha nova com três abas: `config`, `fotos` e `entrevistas`.

- Em `config`, célula `B1`: o endereço (URL) da planilha de trabalho.
- Em `fotos`, linha 1, uma palavra por coluna:
  `id` `ano` `data_exibida` `legenda` `local` `pessoas` `autor` `link` `autorizado`
- Em `fotos`, célula `A2`:

```
=LET(d; IMPORTRANGE(config!$B$1; "Fotos!A2:M500"); f; FILTER(d; ARRAYFORMULA(LOWER(INDEX(d;0;10))="sim")); ok; ARRAYFORMULA(LOWER(INDEX(f;0;9))="sim"); ARRAYFORMULA(HSTACK(INDEX(f;0;1); INDEX(f;0;2); TO_TEXT(INDEX(f;0;3)); IF(ok; INDEX(f;0;4); ""); IF(ok; INDEX(f;0;5); ""); IF(ok; INDEX(f;0;6); ""); IF(ok; INDEX(f;0;7); ""); IF(ok; INDEX(f;0;8); ""); IF(ok; "sim"; "pendente"))))
```

- Em `entrevistas`, linha 1: `ordem` `nome` `vinculo` `resumo` `youtube` `autorizado`
- Em `entrevistas`, célula `A2`:

```
=LET(d; IMPORTRANGE(config!$B$1; "Entrevistas!A2:G100"); f; FILTER(d; ARRAYFORMULA(LOWER(INDEX(d;0;7))="sim")); ok; ARRAYFORMULA(LOWER(INDEX(f;0;6))="sim"); ARRAYFORMULA(HSTACK(INDEX(f;0;1); IF(ok; INDEX(f;0;2); ""); IF(ok; INDEX(f;0;3); ""); IF(ok; INDEX(f;0;4); ""); IF(ok; INDEX(f;0;5); ""); IF(ok; "sim"; "pendente"))))
```

- Na primeira vez, passe o mouse sobre o erro e clique em **Permitir acesso**.
- Compartilhe **somente esta** como "qualquer pessoa com o link pode ver".

A aba `config` fica visível junto: ela mostra o endereço da planilha de trabalho, que continua fechada para quem não foi convidado.

## 3. Ligar à página

Copie o ID da planilha do site (o trecho entre `/d/` e `/edit` no endereço) para a linha `var SHEET_ID = "";` em `rememora.js`.

## Fotos no Drive

Mantenha uma pasta só para fotos autorizadas, compartilhada por link. Coloque nela a foto quando a autorização chegar e cole o link na coluna `link`.
