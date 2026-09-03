/* =========================================================
   Licenciatura em Artes Visuais — UFMA
   - Menu mobile e carrosséis
   - Conteúdo dinâmico a partir da planilha Google Sheets
     (aba "projetos", "professores", "depoimentos", "areadoaluno")
   ========================================================= */
(function () {
  "use strict";

  /* ID da planilha "conteúdo do site".
     Para trocar de planilha, altere só esta linha (a planilha precisa
     estar compartilhada como "qualquer pessoa com o link pode ver"). */
  var SHEET_ID = "1MQV0ofTg6Q3zAgYLjRfyuEZ1571-7V0b-LD8S24Z6Pg";

  /* ---------------------------------------------------------
     Utilidades
     --------------------------------------------------------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function deburr(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  function normKey(s) {
    return deburr(s).trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Extrai o ID de um link do Google Drive (.../file/d/ID/view ou ?id=ID). */
  function driveId(url) {
    if (!url) return "";
    var m = String(url).match(/\/d\/([-\w]{20,})/) || String(url).match(/[?&]id=([-\w]{20,})/);
    return m ? m[1] : "";
  }

  /* HTML de uma <img> a partir de um link do Drive, com cadeia de
     fallback (lh3 -> thumbnail -> s-size) tratada por delegação de evento.
     Imagens do Drive às vezes retornam 429; o handler global tenta as
     alternativas antes de desistir. */
  function driveImgTag(url, width, opts) {
    opts = opts || {};
    var id = driveId(url);
    var alt = esc(opts.alt || "");
    var extra = (opts.width && opts.height)
      ? ' width="' + opts.width + '" height="' + opts.height + '"' : "";
    if (!id) {
      return url ? '<img src="' + esc(url) + '" alt="' + alt + '" loading="lazy" decoding="async"' + extra + " />" : "";
    }
    var src = "https://lh3.googleusercontent.com/d/" + id + "=w" + (width || 800);
    return '<img src="' + src + '" alt="' + alt + '" loading="lazy" decoding="async"' +
      ' referrerpolicy="no-referrer" fetchpriority="low"' +
      ' data-drive-id="' + id + '" data-w="' + (width || 800) + '"' + extra + " />";
  }

  /* Handler global para as falhas de carregamento de imagens do Drive. */
  function installImgFallback() {
    document.addEventListener("error", function (e) {
      var img = e.target;
      if (!img || img.tagName !== "IMG" || !img.dataset.driveId) return;
      var step = (parseInt(img.dataset.step, 10) || 0) + 1;
      img.dataset.step = String(step);
      var id = img.dataset.driveId, w = img.dataset.w || 480;
      if (step === 1) {
        setTimeout(function () {
          img.src = "https://drive.google.com/thumbnail?id=" + id + "&sz=w" + w;
        }, 400 + Math.random() * 900);
      } else if (step === 2) {
        setTimeout(function () {
          img.src = "https://lh3.googleusercontent.com/d/" + id + "=s" + w;
        }, 900 + Math.random() * 1200);
      } else {
        img.classList.add("img-fail");
        img.removeAttribute("src");
      }
    }, true); // captura: o evento "error" de <img> não borbulha
  }

  function normalizeLattes(url) {
    if (!url) return "";
    url = String(url).trim();
    if (!/^https?:\/\//i.test(url)) url = "http://" + url;
    return url.replace(/^http:\/\//i, "https://");
  }

  /* ---------------------------------------------------------
     Busca de dados da planilha (Google Visualization API)
     Sem build, sem servidor: o navegador lê a planilha ao vivo.
     Fallback: último resultado bem-sucedido guardado no navegador.
     --------------------------------------------------------- */
  function pull(sheetName) {
    var url = "https://docs.google.com/spreadsheets/d/" + SHEET_ID +
      "/gviz/tq?tqx=out:json&headers=1&sheet=" + encodeURIComponent(sheetName);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(sheetName + " HTTP " + r.status);
      return r.text();
    }).then(function (txt) {
      var json = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
      var table = json.table;
      var cols = table.cols.map(function (c) { return (c.label || "").trim(); });
      var rows = table.rows.map(function (r) {
        return (r.c || []).map(function (cell) {
          if (!cell) return "";
          return String(cell.f != null ? cell.f : (cell.v != null ? cell.v : "")).trim();
        });
      });
      // Se o gviz não achou cabeçalho (colunas "A","B",...), usa a 1ª linha preenchida.
      var generic = cols.every(function (c) { return /^[A-Z]{1,3}$/.test(c); }) || cols.some(function (c) { return !c; });
      if (generic) {
        var hi = rows.findIndex(function (r) { return r.some(function (v) { return v; }); });
        if (hi >= 0) { cols = rows[hi].map(function (v) { return String(v).trim(); }); rows = rows.slice(hi + 1); }
      }
      cols = cols.map(normKey);
      return rows.map(function (r) {
        var o = {};
        cols.forEach(function (c, i) { o[c] = r[i] == null ? "" : r[i]; });
        return o;
      }).filter(function (o) {
        return Object.keys(o).some(function (k) { return o[k]; });
      });
    });
  }

  function fetchSheet(sheetName) {
    var key = "av_sheet_" + sheetName;
    return pull(sheetName).then(function (data) {
      try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
      return data;
    }).catch(function (err) {
      var cached;
      try { cached = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      if (cached && cached.length) {
        console.warn("[conteúdo] usando cópia local de \"" + sheetName + "\":", err);
        return cached;
      }
      throw err;
    });
  }

  /* ---------------------------------------------------------
     Renderização das seções
     --------------------------------------------------------- */
  var PROF_PREFIX = /^\s*(prof(a)?\.?|dr(a)?\.?|me\.?|ms\.?|esp\.?)\s+/i;
  function stripTitulo(nome) {
    var s = String(nome || "");
    while (PROF_PREFIX.test(s)) s = s.replace(PROF_PREFIX, "");
    return s.trim();
  }

  function bucketDoTipo(tipo) {
    var t = normKey(tipo);
    if (t.indexOf("extensao") > -1) return "extensao";
    if (t.indexOf("pesquisa") > -1 || t.indexOf("inovacao") > -1) return "pesquisa";
    return "ensino"; // ensino, monitoria, iniciação à docência (PIBID), etc.
  }

  function periodo(inicio, fim) {
    inicio = String(inicio || "").replace(/\.0$/, "").trim();
    fim = String(fim || "").replace(/\.0$/, "").trim();
    if (inicio && fim) return inicio + " – " + fim;
    return inicio || fim || "";
  }

  function renderProjetos(linhas) {
    var faixas = $all(".projeto-faixa[data-bucket]");
    var grupos = { ensino: [], pesquisa: [], extensao: [] };
    linhas.forEach(function (p) {
      grupos[bucketDoTipo(p.tipo)].push(p);
    });

    faixas.forEach(function (faixa) {
      var bucket = faixa.getAttribute("data-bucket");
      var lista = grupos[bucket] || [];
      var track = $(".carousel__track", faixa);
      if (!lista.length) { faixa.hidden = true; return; }
      faixa.hidden = false;

      track.innerHTML = lista.map(function (p) {
        var titulo = p.titulo || "Projeto";
        var img = driveImgTag(p.thumb, 720, { alt: "" });
        var coord = stripTitulo(p.professor_responsavel);
        var link = (p.link_da_pagina_do_projeto || "").trim();
        var prazo = periodo(p.data_de_inicio, p.data_de_finalizacao);
        return "" +
          '<li class="projeto-card">' +
            img +
            '<p class="eyebrow eyebrow--muted">' + esc(p.tipo || "Projeto") + "</p>" +
            "<h3>" + esc(titulo) + "</h3>" +
            (prazo ? '<p class="projeto-card__meta">' + esc(prazo) + "</p>" : "") +
            (p.descricao ? '<p class="projeto-card__desc">' + esc(p.descricao) + "</p>" : "") +
            (coord ? '<p class="projeto-card__coord">' + esc(coord) + "</p>" : "") +
            (link ? '<a class="btn btn--accent" href="' + esc(link) + '" target="_blank" rel="noopener"><svg><use href="#ic-arrow" /></svg>Saiba mais</a>' : "") +
          "</li>";
      }).join("");
    });
  }

  function renderDocentes(linhas) {
    var ul = $('[data-dyn="docentes"]');
    if (!ul || !linhas.length) return;
    ul.innerHTML = linhas.map(function (d) {
      var nome = d.nome_do_professor || d.nome || "";
      var alt = d.fotografia_do_professor_alt || ("Foto de " + nome);
      var img = driveImgTag(d.fotografia_do_professor, 480, { alt: alt });
      var lattes = normalizeLattes(d.lattes);
      var bio = (d.minibio || "").trim();
      return "" +
        '<li class="docente">' +
          (img || '<div class="docente__sem-foto" aria-hidden="true"></div>') +
          '<div class="docente__info">' +
            "<h3>" + esc(nome) + "</h3>" +
            (d.formacao ? '<p class="docente__formacao">' + esc(d.formacao) + "</p>" : "") +
            (bio ? '<p class="docente__bio">' + esc(bio) + "</p>" : "") +
            (lattes ? '<a class="btn btn--accent" href="' + esc(lattes) + '" target="_blank" rel="noopener"><svg><use href="#ic-lattes" /></svg>Currículo Lattes</a>' : "") +
          "</div>" +
        "</li>";
    }).join("");
  }

  var GENERO = { egresso: "Egresso do curso", egressa: "Egressa do curso", egresse: "Egresse do curso" };
  function renderDepoimentos(linhas) {
    var box = $('[data-dyn="depoimentos"]');
    if (!box || !linhas.length) return;
    box.innerHTML = linhas.map(function (d) {
      var nome = d.egresso || "";
      var img = driveImgTag(d.thumb, 120, { alt: "", width: 50, height: 50 });
      var rotulo = GENERO[normKey(d.genero)] || "Egresso do curso";
      return "" +
        '<figure class="depoimento">' +
          "<blockquote>" + esc(d.depoimento || "") + "</blockquote>" +
          "<figcaption>" +
            img +
            "<span><strong>" + esc(nome) + "</strong><em>" + esc(rotulo) + "</em></span>" +
          "</figcaption>" +
        "</figure>";
    }).join("");
  }

  function renderAreaAluno(linhas) {
    var alvos = {
      documentos: $('[data-dyn="documentos"]'),
      formularios: $('[data-dyn="formularios"]')
    };
    var grupos = { documentos: [], formularios: [] };
    linhas.forEach(function (r) {
      var t = normKey(r.tipo);
      var chave = t.indexOf("formul") > -1 ? "formularios" : "documentos";
      grupos[chave].push(r);
    });
    Object.keys(alvos).forEach(function (chave) {
      var ul = alvos[chave];
      if (!ul || !grupos[chave].length) return;
      ul.innerHTML = grupos[chave].map(function (r) {
        var nome = (r.nome || "").trim();
        var link = (r.link || "").trim() || "#";
        return '<li><a href="' + esc(link) + '" target="_blank" rel="noopener">' +
          '<svg><use href="#ic-pdf" /></svg>' + esc(nome) + "</a></li>";
      }).join("");
    });
  }

  /* Currículo — carrossel dos períodos (aba "curriculo" da planilha).
     Uma linha por disciplina; agrupamos pelos períodos numerados (1º…8º). */
  function renderCurriculo(linhas) {
    var track = $('[data-dyn="curriculo"]');
    if (!track || !linhas.length) return;
    var ordem = [], grupos = {};
    linhas.forEach(function (r) {
      var per = (r.periodo || "").trim();
      if (!/^\d+\s*º/.test(per)) return; // ignora "Ao longo do curso" etc.
      if (!grupos[per]) { grupos[per] = { ch: (r.ch_periodo || "").trim(), discs: [] }; ordem.push(per); }
      if (r.disciplina) grupos[per].discs.push(r.disciplina.trim());
    });
    if (!ordem.length) return;
    track.innerHTML = ordem.map(function (per) {
      var g = grupos[per];
      return '<li class="periodo-card"><h3>' + esc(per) + " Período" +
        (g.ch ? ' <span class="periodo-card__ch">' + esc(g.ch) + "</span>" : "") + "</h3><ul>" +
        g.discs.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") +
        "</ul></li>";
    }).join("");
  }

  /* ---------------------------------------------------------
     Carrossel
     --------------------------------------------------------- */
  function initCarousel(root) {
    if (root.__carousel) { root.__carousel.refresh(); return; }
    var track = $(".carousel__track", root);
    var prevBtn = $("[data-carousel-prev]", root);
    var nextBtn = $("[data-carousel-next]", root);
    var dotsWrap = $("[data-carousel-dots]", root);
    var counter = $("[data-carousel-counter]", root);
    var declaredPerView = parseInt(root.getAttribute("data-per-view"), 10) || 1;
    var perView = declaredPerView;
    var page = 0, pageCount = 1;

    /* Quanto realmente cabe na viewport (o CSS reduz p/ 1 card em telas estreitas). */
    function medirPerView() {
      var first = track.children[0];
      var vp = track.parentElement;
      if (!first || !vp) return declaredPerView;
      var cw = first.getBoundingClientRect().width;
      var vw = vp.getBoundingClientRect().width;
      if (!cw) return declaredPerView;
      return Math.max(1, Math.min(declaredPerView, Math.round(vw / cw)));
    }

    function build() {
      perView = medirPerView();
      var items = Array.prototype.slice.call(track.children);
      pageCount = Math.max(1, Math.ceil(items.length / perView));
      page = Math.min(page, pageCount - 1);
      if (dotsWrap) {
        dotsWrap.innerHTML = "";
        for (var i = 0; i < pageCount; i++) {
          var b = document.createElement("button");
          b.type = "button";
          b.setAttribute("aria-label", "Grupo " + (i + 1));
          b.addEventListener("click", (function (idx) { return function () { goTo(idx); }; })(i));
          dotsWrap.appendChild(b);
        }
      }
      var single = pageCount <= 1;
      if (prevBtn) prevBtn.style.visibility = single ? "hidden" : "";
      if (nextBtn) nextBtn.style.visibility = single ? "hidden" : "";
      if (counter) counter.style.visibility = single ? "hidden" : "";
      update();
    }

    function update() {
      var target = track.children[page * perView];
      track.style.transform = "translateX(" + (-(target ? target.offsetLeft : 0)) + "px)";
      if (dotsWrap) $all("button", dotsWrap).forEach(function (d, i) {
        d.setAttribute("aria-current", i === page ? "true" : "false");
      });
      if (counter) counter.textContent = (page + 1) + " / " + pageCount;
      if (prevBtn) prevBtn.disabled = page === 0;
      if (nextBtn) nextBtn.disabled = page === pageCount - 1;
    }

    function goTo(p) { page = Math.max(0, Math.min(pageCount - 1, p)); update(); }

    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(page - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(page + 1); });
    var t;
    window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(build, 150); });

    root.__carousel = { refresh: build };
    build();
  }

  /* ---------------------------------------------------------
     Inicialização
     --------------------------------------------------------- */
  function initEstaticos() {
    installImgFallback();

    var ano = $("#ano");
    if (ano) ano.textContent = new Date().getFullYear();

    var headerInner = $(".site-header__inner");
    var toggle = $(".nav-toggle");
    if (headerInner && toggle) {
      toggle.addEventListener("click", function () {
        var aberto = headerInner.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", aberto ? "true" : "false");
        toggle.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
      });
      $all(".nav-primaria a", headerInner).forEach(function (a) {
        a.addEventListener("click", function () {
          headerInner.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Carrosséis que já existem no HTML (ex.: Currículo)
    $all(".curriculo [data-carousel]").forEach(initCarousel);

    initGaleria();
    initContadores();
  }

  /* ---------------------------------------------------------
     06 · Número que conta — anima os <span data-contar> do
     bloco "Perfil do curso" de 0 até o valor quando entram
     na tela. É melhoria progressiva: sem JS, o número final
     já está escrito no HTML.
     --------------------------------------------------------- */
  function initContadores() {
    var els = $all("[data-contar]");
    if (!els.length) return;
    var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function anima(el) {
      if (el.__c) return;
      el.__c = 1;
      var alvo = parseFloat(String(el.getAttribute("data-contar")).replace(/\./g, ""));
      if (!alvo) return;
      if (reduz) { el.textContent = alvo.toLocaleString("pt-BR"); return; }
      var t0 = performance.now(), dur = 1050;
      (function passo(now) {
        var p = Math.min(1, (now - t0) / dur);
        var v = alvo * (1 - Math.pow(1 - p, 3)); // ease-out cúbico
        el.textContent = Math.round(v).toLocaleString("pt-BR");
        if (p < 1) requestAnimationFrame(passo);
      })(t0);
    }

    if (reduz || !("IntersectionObserver" in window)) {
      els.forEach(anima);
      return;
    }
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { anima(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });

    // failsafe: se em 1,5s algo já está visível e não contou, conta
    setTimeout(function () {
      els.forEach(function (el) {
        if (el.__c) return;
        var r = el.getBoundingClientRect();
        if (r.top < (window.innerHeight || 800) && r.bottom > 0) anima(el);
      });
    }, 1500);
  }

  /* Galeria digital — sanfona: em repouso as 3 obras dividem o espaço; a que
     recebe o cursor expande e acende (CSS). Aqui: toque (clique) e teclado. */
  function initGaleria() {
    var row = $(".galeria__row");
    if (!row) return;
    var itens = $all(".galeria__item", row);
    itens.forEach(function (it, i) {
      it.addEventListener("click", function () {
        var abrindo = !it.classList.contains("is-open");
        itens.forEach(function (f) { f.classList.remove("is-open"); });
        if (abrindo) it.classList.add("is-open");
      });
      it.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" && itens[i + 1]) { e.preventDefault(); itens[i + 1].focus(); }
        else if (e.key === "ArrowLeft" && itens[i - 1]) { e.preventDefault(); itens[i - 1].focus(); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); it.click(); }
      });
    });
  }

  function hydrate() {
    var jobs = [
      fetchSheet("projetos").then(renderProjetos).catch(logFalha("projetos")),
      fetchSheet("professores").then(renderDocentes).catch(logFalha("professores")),
      fetchSheet("depoimentos").then(renderDepoimentos).catch(logFalha("depoimentos")),
      fetchSheet("areadoaluno").then(renderAreaAluno).catch(logFalha("areadoaluno")),
      fetchSheet("curriculo").then(renderCurriculo).catch(logFalha("curriculo"))
    ];
    Promise.all(jobs).then(function () {
      // Se a planilha de projetos falhou e não havia cópia local, tira o "Carregando…"
      $all('.projeto-faixa[data-bucket]').forEach(function (faixa) {
        var loading = $(".projeto-card--soon", faixa);
        if (loading && /Carregando/.test(loading.textContent)) faixa.hidden = true;
      });
      $all(".projetos [data-carousel], .curriculo [data-carousel]").forEach(initCarousel);
    });
  }

  function logFalha(nome) {
    return function (err) {
      console.warn("[conteúdo] não foi possível carregar \"" + nome + "\". Mantendo conteúdo padrão.", err);
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { initEstaticos(); hydrate(); });
  } else {
    initEstaticos(); hydrate();
  }
})();
