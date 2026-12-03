/* REMEMORA: monta a grade e as entrevistas e controla a rolagem horizontal. */
(function () {
  "use strict";

  /* ID da planilha DO SITE (a pública, não a de trabalho). Enquanto estiver
     vazio, a página usa dados-previa.json. Ver planilha-instrucoes.md. */
  var SHEET_ID = "1revs_TAWS8SX-_DKebRRBHyjZrsh4W1yEGlKM-zxIa8";

  var raiz = document.documentElement;
  var area = document.getElementById("area");
  var palco = document.getElementById("palco");
  var trilho = document.getElementById("trilho");
  var agenda = document.getElementById("agenda");

  /* ---------- utilidades ---------- */
  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto) n.textContent = texto;
    return n;
  }
  function sim(v) { return String(v || "").trim().toLowerCase() === "sim"; }
  function driveId(url) {
    var m = String(url || "").match(/\/d\/([-\w]{20,})/) || String(url || "").match(/[?&]id=([-\w]{20,})/);
    return m ? m[1] : "";
  }
  function youtubeId(url) {
    var m = String(url || "").match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([-\w]{11})/);
    return m ? m[1] : "";
  }

  /* ---------- chegada na tela ---------- */
  /* O que entra na tela surge em sequência, da esquerda para a direita. */
  var vistos = "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    new IntersectionObserver(function (itens) {
      itens.filter(function (i) { return i.isIntersecting; })
        .sort(function (a, b) {
          return a.boundingClientRect.left - b.boundingClientRect.left || a.boundingClientRect.top - b.boundingClientRect.top;
        })
        .forEach(function (i, k) {
          var passo = i.target.classList.contains("foto") ? 0.07 : 0.18;
          i.target.style.animationDelay = Math.min(k * passo, 1) + "s";
          i.target.classList.replace("espera", "chegou");
          vistos.unobserve(i.target);
        });
    }, { threshold: 0.15 });
  function aoChegar(alvo) {
    if (!vistos) return;
    alvo.classList.add("espera");
    vistos.observe(alvo);
  }
  document.querySelectorAll(".projeto > div:not(.fundo), .agenda > div:not(.fundo)").forEach(aoChegar);

  /* ---------- dados ---------- */
  function aba(nome) {
    var url = "https://docs.google.com/spreadsheets/d/" + SHEET_ID +
      "/gviz/tq?tqx=out:json&headers=1&sheet=" + encodeURIComponent(nome);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(nome + " HTTP " + r.status);
      return r.text();
    }).then(function (t) {
      var d = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
      if (d.status === "error") throw new Error(nome + ": erro na planilha");
      var cols = d.table.cols.map(function (c) { return String(c.label).trim().toLowerCase(); });
      return d.table.rows.map(function (row) {
        var o = {};
        row.c.forEach(function (c, i) { o[cols[i]] = c && c.v != null ? String(c.v).trim() : ""; });
        return o;
      });
    });
  }
  function dadosLocais() {
    return fetch("dados-previa.json").then(function (r) { return r.json(); });
  }
  function carregar() {
    if (!SHEET_ID) return dadosLocais();
    return Promise.all([aba("fotos"), aba("entrevistas")]).then(function (r) {
      return {
        fotos: r[0].filter(function (f) { return f.id; }),
        entrevistas: r[1].filter(function (e) { return e.ordem; })
      };
    }).catch(function (erro) {
      console.warn("Planilha indisponível:", erro.message);
      return dadosLocais();
    });
  }

  /* ---------- grade de fotos, em ordem de data ---------- */
  function ordenar(a, b) {
    var x = parseInt(a.ano, 10) || 9999, y = parseInt(b.ano, 10) || 9999;
    return x - y ||
      String(a.data_exibida || "").localeCompare(String(b.data_exibida || "")) ||
      Number(a.id) - Number(b.id);
  }

  /* Só entram fotos autorizadas e com link. A proporção de cada uma é lida
     da própria imagem, para o espaço ter o formato dela (sem tarjas). */
  function cartao(f) {
    var id = driveId(f.link);
    var fig = el("figure", "foto");
    var ano = parseInt(f.ano, 10) ? (f.data_exibida || String(f.ano)) : "";
    if (ano) fig.appendChild(el("span", "foto__ano", String(ano)));
    fig.style.setProperty("--r", fig.dataset.r = "1.333");

    var img = el("img");
    var reserva = false;
    img.alt = f.legenda || "Foto do acervo, nº " + f.id;
    img.referrerPolicy = "no-referrer";
    img.addEventListener("load", function () {
      fig.style.setProperty("--r", fig.dataset.r = (img.naturalWidth / img.naturalHeight).toFixed(4));
      remontar();
    });
    img.addEventListener("error", function () {
      if (reserva) { fig.remove(); remontar(); return; }
      reserva = true;
      img.src = "https://drive.google.com/thumbnail?id=" + id + "&sz=w1000";
    });
    img.src = "https://lh3.googleusercontent.com/d/" + id + "=h700";
    fig.appendChild(img);

    var faltas = [];
    if (!ano) faltas.push("falta o ano");
    if (!f.autor) faltas.push("falta o autor");
    if (!f.legenda) faltas.push("falta a legenda");
    var partes = [f.legenda, f.local, f.pessoas, f.autor && "Foto: " + f.autor].filter(Boolean).concat(faltas);
    if (partes.length) {
      fig.appendChild(el("figcaption", "", partes.join(" · ")));
      fig.tabIndex = 0; /* para abrir a legenda com toque ou teclado */
    }
    return fig;
  }

  function montarGrade(fotos) {
    var visiveis = fotos.filter(function (f) { return sim(f.autorizado) && driveId(f.link); }).sort(ordenar);
    if (!visiveis.length) return;
    var anos = visiveis.map(function (f) { return parseInt(f.ano, 10); }).filter(Boolean);
    var sec = el("section", "painel grade");
    sec.id = "fotos";
    sec.setAttribute("aria-label", anos.length ? "Linha do tempo: " + anos[0] + " a " + anos[anos.length - 1] : "Fotos");
    visiveis.forEach(function (f) { var c = cartao(f); sec.appendChild(c); aoChegar(c); });
    trilho.insertBefore(sec, agenda);
  }

  /* Rolagem horizontal: três linhas. Cada foto vai para a linha mais curta
     (a ordem de data corre da esquerda para a direita) e as larguras são
     ajustadas de leve para as três linhas terminarem juntas. */
  function distribuir() {
    var sec = document.getElementById("fotos");
    if (!sec) return;
    var fotos = Array.prototype.slice.call(sec.children);
    if (!horizontal()) {
      sec.style.flexBasis = "";
      fotos.forEach(function (f) { f.style.left = f.style.top = f.style.width = f.style.height = ""; });
      return;
    }
    var vao = 4;
    var altura = (sec.clientHeight - 4 * vao) / 3;
    var linhas = [[], [], []], somas = [0, 0, 0];
    fotos.forEach(function (f) {
      var i = somas.indexOf(Math.min.apply(null, somas));
      linhas[i].push(f);
      somas[i] += f.dataset.r * altura + vao;
    });
    var media = (somas[0] + somas[1] + somas[2]) / 3 - vao;
    var esticar = media >= largura();
    var total = esticar ? media : Math.max.apply(null, somas) - vao;
    linhas.forEach(function (linha, i) {
      var natural = somas[i] - vao * linha.length;
      var fator = esticar ? (total - vao * (linha.length - 1)) / natural : 1;
      var x = vao;
      linha.forEach(function (f) {
        var w = f.dataset.r * altura * fator;
        f.style.left = x + "px";
        f.style.top = vao + i * (altura + vao) + "px";
        f.style.width = w + "px";
        f.style.height = altura + "px";
        x += w + vao;
      });
    });
    sec.style.flexBasis = total + 2 * vao + "px";
  }

  /* ---------- entrevistas ---------- */
  function montarEntrevistas(lista) {
    lista.sort(function (a, b) { return Number(a.ordem) - Number(b.ordem); });
    lista.forEach(function (e) {
      var ok = sim(e.autorizado);
      var video = ok ? youtubeId(e.youtube) : "";
      var sec = el("section", "painel entrevista");
      sec.setAttribute("aria-label", "Entrevista " + e.ordem);

      var fundo = el("div", "fundo");
      fundo.setAttribute("aria-hidden", "true");
      sec.appendChild(fundo);

      var caixa = el("div", "entrevista__video");
      if (video) {
        var quadro = el("iframe");
        quadro.src = "https://www.youtube-nocookie.com/embed/" + video;
        quadro.title = "Entrevista com " + (e.nome || "participante");
        quadro.loading = "lazy";
        quadro.allowFullscreen = true;
        quadro.referrerPolicy = "strict-origin-when-cross-origin";
        caixa.appendChild(quadro);
      } else {
        caixa.textContent = "Vídeo pendente";
      }
      sec.appendChild(caixa);

      var texto = el("div");
      texto.appendChild(el("p", "rotulo", "Entrevista #" + e.ordem));
      texto.appendChild(el("h2", "", (ok && e.nome) || "Nome a confirmar"));
      if (ok && e.vinculo) texto.appendChild(el("p", "", e.vinculo));
      if (ok && e.resumo) texto.appendChild(el("p", "", e.resumo));
      if (!ok) texto.appendChild(el("p", "pendencia", "Aguardando autorização"));
      else if (!video) texto.appendChild(el("p", "pendencia", "Falta o link do vídeo"));
      sec.appendChild(texto);
      aoChegar(caixa);
      aoChegar(texto);
      trilho.insertBefore(sec, agenda);
    });
  }

  function resumir(d) {
    var autorizadas = d.fotos.filter(function (f) { return sim(f.autorizado); }).length;
    var semAno = d.fotos.filter(function (f) { return !parseInt(f.ano, 10); }).length;
    var videos = d.entrevistas.filter(function (e) { return sim(e.autorizado) && youtubeId(e.youtube); }).length;
    document.getElementById("resumo").textContent =
      autorizadas + " de " + d.fotos.length + " fotos autorizadas · " + semAno + " sem ano · " +
      videos + " de " + d.entrevistas.length + " entrevistas prontas";
  }

  /* depois da data, o evento passa a "Realizado" */
  document.querySelectorAll("[data-evento]").forEach(function (s) {
    if (new Date() > new Date(s.dataset.evento + "T23:59:59")) {
      s.textContent = "Realizado";
      s.classList.remove("selo--destaque");
      var risco = s.parentNode.querySelector(".risco");
      if (risco) risco.classList.remove("risco");
    }
  });

  /* ---------- rolagem horizontal ----------
     A rolagem vertical normal da página move o trilho para o lado. */
  var consulta = window.matchMedia("(min-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)");
  var paineis = [], atual = 0;
  /* paradas das setas: o começo de cada painel; a grade, mais larga, tem várias */
  var paradas = [0], inicios = [];
  var anterior = document.getElementById("anterior");
  var proximo = document.getElementById("proximo");

  function horizontal() { return raiz.classList.contains("horizontal"); }
  function largura() { return palco.clientWidth; }

  function aoRolar() {
    var total = horizontal() ? paradas[paradas.length - 1] : raiz.scrollHeight - window.innerHeight;
    var y = Math.max(0, Math.min(window.scrollY, total));
    document.getElementById("progresso").style.transform = "scaleX(" + (total > 0 ? y / total : 0) + ")";
    if (!horizontal()) return;
    trilho.style.transform = "translate3d(" + -y + "px,0,0)";
    atual = 0;
    paradas.forEach(function (p, i) { if (Math.abs(p - y) < Math.abs(paradas[atual] - y)) atual = i; });
    document.getElementById("contador").textContent = (atual + 1) + " / " + paradas.length;
    anterior.disabled = atual === 0;
    proximo.disabled = atual === paradas.length - 1;
  }

  function medir() {
    paineis = Array.prototype.slice.call(trilho.children);
    raiz.classList.toggle("horizontal", consulta.matches);
    distribuir();
    if (!horizontal()) {
      area.style.height = "";
      trilho.style.transform = "";
      return;
    }
    var x = 0;
    paradas = [];
    inicios = paineis.map(function (p) {
      var inicio = x, w = p.offsetWidth;
      paradas.push(inicio);
      for (var k = largura(); k < w - 1; k += largura()) paradas.push(inicio + Math.min(k, w - largura()));
      x += w;
      return inicio;
    });
    area.style.height = paradas[paradas.length - 1] + window.innerHeight + "px";
  }

  function ajustar() {
    var manter = atual;
    medir();
    if (horizontal()) window.scrollTo({ top: paradas[Math.min(manter, paradas.length - 1)], behavior: "instant" });
    aoRolar();
  }

  /* quando as fotos chegam, recalcula sem tirar a pessoa de onde está */
  var espera = 0;
  function remontar() {
    clearTimeout(espera);
    espera = setTimeout(function () {
      var fim = paineis.indexOf(agenda);
      var antes = inicios[fim];
      var depois = horizontal() && window.scrollY >= antes - 1;
      medir();
      if (depois) window.scrollTo({ top: window.scrollY + inicios[fim] - antes, behavior: "instant" });
      aoRolar();
    }, 120);
  }

  function ir(i, direto) {
    i = Math.max(0, Math.min(i, paradas.length - 1));
    var comportamento = direto || !consulta.matches ? "instant" : "smooth";
    window.scrollTo({ top: paradas[i], behavior: comportamento });
  }
  function irAoPainel(i, direto) {
    if (horizontal()) ir(paradas.indexOf(inicios[i]), direto);
    else paineis[i].scrollIntoView({ behavior: direto || !consulta.matches ? "instant" : "smooth" });
  }

  window.addEventListener("scroll", aoRolar, { passive: true });
  window.addEventListener("resize", ajustar);
  anterior.addEventListener("click", function () { ir(atual - 1); });
  proximo.addEventListener("click", function () { ir(atual + 1); });

  document.addEventListener("keydown", function (e) {
    if (!horizontal() || e.altKey || e.ctrlKey || e.metaKey) return;
    var destino = { ArrowRight: atual + 1, PageDown: atual + 1, ArrowLeft: atual - 1, PageUp: atual - 1, Home: 0, End: paradas.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    ir(destino);
  });

  /* quem navega por Tab é levado ao que recebeu o foco (clique e toque não movem) */
  trilho.addEventListener("focusin", function (e) {
    var i = paineis.indexOf(e.target.closest(".painel"));
    if (!horizontal() || i < 0 || !e.target.matches(":focus-visible")) return;
    if (!e.target.classList.contains("foto")) {
      if (paradas[atual] !== inicios[i]) irAoPainel(i, true);
      return;
    }
    /* na grade, mais larga que a tela, só anda se a foto estiver fora da vista */
    var x = inicios[i] + e.target.offsetLeft;
    if (x >= window.scrollY && x + e.target.offsetWidth <= window.scrollY + largura()) return;
    window.scrollTo({ top: Math.min(x - 4, paradas[paradas.length - 1]), behavior: "instant" });
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var i = paineis.indexOf(document.querySelector(a.getAttribute("href")));
      if (i < 0) return;
      e.preventDefault();
      irAoPainel(i);
    });
  });

  ajustar();
  carregar().then(function (d) {
    montarGrade(d.fotos);
    montarEntrevistas(d.entrevistas);
    resumir(d);
    ajustar();
  }).catch(function (erro) {
    console.error(erro);
    document.getElementById("resumo").textContent = "não foi possível carregar os dados";
  });
})();
