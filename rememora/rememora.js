/* REMEMORA: monta a grade e as entrevistas e controla a rolagem horizontal. */
(function () {
  "use strict";

  /* ID da planilha DO SITE (a pública, não a de trabalho). Enquanto estiver
     vazio, a página usa dados-previa.json. Ver planilha-instrucoes.md. */
  var SHEET_ID = "1revs_TAWS8SX-_DKebRRBHyjZrsh4W1yEGlKM-zxIa8";
  var POR_PAINEL = 6;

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

  function cartao(f) {
    var ok = sim(f.autorizado);
    var id = ok ? driveId(f.link) : "";
    var fig = el("figure", "foto");
    var ano = parseInt(f.ano, 10) ? (f.data_exibida || String(f.ano)) : "";
    if (ano) fig.appendChild(el("span", "foto__ano", String(ano)));

    var faltas = [];
    if (!ano) faltas.push("falta o ano");

    if (id) {
      var img = el("img");
      img.alt = f.legenda || "Foto do acervo, nº " + f.id;
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.src = "https://lh3.googleusercontent.com/d/" + id + "=w1000";
      img.addEventListener("error", function () {
        img.src = "https://drive.google.com/thumbnail?id=" + id + "&sz=w1000";
      }, { once: true });
      fig.appendChild(img);

      if (!f.autor) faltas.push("falta o autor");
      if (!f.legenda) faltas.push("falta a legenda");
      var partes = [f.legenda, f.local, f.pessoas, f.autor && "Foto: " + f.autor].filter(Boolean).concat(faltas);
      if (partes.length) fig.appendChild(el("figcaption", "", partes.join(" · ")));
    } else {
      fig.classList.add("foto--pendente");
      fig.appendChild(el("strong", "", "Foto nº " + f.id));
      faltas.unshift(ok ? "falta o link" : "aguardando autorização");
      fig.appendChild(el("span", "", faltas.join(" · ")));
    }
    return fig;
  }

  function montarGrade(fotos) {
    fotos.sort(ordenar);
    for (var i = 0; i < fotos.length; i += POR_PAINEL) {
      var grupo = fotos.slice(i, i + POR_PAINEL);
      var anos = grupo.map(function (f) { return parseInt(f.ano, 10); }).filter(Boolean);
      var periodo = anos.length ? anos[0] + (anos[anos.length - 1] !== anos[0] ? " a " + anos[anos.length - 1] : "") : "sem data";
      var sec = el("section", "painel grade");
      sec.setAttribute("aria-label", "Linha do tempo: " + periodo);
      grupo.forEach(function (f) { sec.appendChild(cartao(f)); });
      trilho.insertBefore(sec, agenda);
    }
  }

  /* ---------- entrevistas ---------- */
  function montarEntrevistas(lista) {
    lista.sort(function (a, b) { return Number(a.ordem) - Number(b.ordem); });
    lista.forEach(function (e) {
      var ok = sim(e.autorizado);
      var video = ok ? youtubeId(e.youtube) : "";
      var sec = el("section", "painel painel--creme entrevista");
      sec.setAttribute("aria-label", "Entrevista " + e.ordem);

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
    }
  });

  /* ---------- rolagem horizontal ----------
     A rolagem vertical normal da página move o trilho para o lado. */
  var consulta = window.matchMedia("(min-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)");
  var paineis = [], atual = 0;
  var anterior = document.getElementById("anterior");
  var proximo = document.getElementById("proximo");

  function horizontal() { return raiz.classList.contains("horizontal"); }
  function largura() { return palco.clientWidth; }

  function aoRolar() {
    var total = horizontal() ? (paineis.length - 1) * largura() : raiz.scrollHeight - window.innerHeight;
    var y = Math.max(0, Math.min(window.scrollY, total));
    document.getElementById("progresso").style.transform = "scaleX(" + (total > 0 ? y / total : 0) + ")";
    if (!horizontal()) return;
    trilho.style.transform = "translate3d(" + -y + "px,0,0)";
    atual = Math.round(y / largura());
    document.getElementById("contador").textContent = (atual + 1) + " / " + paineis.length;
    anterior.disabled = atual === 0;
    proximo.disabled = atual === paineis.length - 1;
  }

  function ajustar() {
    var manter = atual;
    paineis = Array.prototype.slice.call(trilho.children);
    raiz.classList.toggle("horizontal", consulta.matches);
    if (horizontal()) {
      area.style.height = (paineis.length - 1) * largura() + window.innerHeight + "px";
      window.scrollTo({ top: manter * largura(), behavior: "instant" });
    } else {
      area.style.height = "";
      trilho.style.transform = "";
    }
    aoRolar();
  }

  function ir(i, direto) {
    i = Math.max(0, Math.min(i, paineis.length - 1));
    var comportamento = direto || !consulta.matches ? "instant" : "smooth";
    if (horizontal()) window.scrollTo({ top: i * largura(), behavior: comportamento });
    else paineis[i].scrollIntoView({ behavior: comportamento });
  }

  window.addEventListener("scroll", aoRolar, { passive: true });
  window.addEventListener("resize", ajustar);
  anterior.addEventListener("click", function () { ir(atual - 1); });
  proximo.addEventListener("click", function () { ir(atual + 1); });

  document.addEventListener("keydown", function (e) {
    if (!horizontal() || e.altKey || e.ctrlKey || e.metaKey) return;
    var destino = { ArrowRight: atual + 1, PageDown: atual + 1, ArrowLeft: atual - 1, PageUp: atual - 1, Home: 0, End: paineis.length - 1 }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    ir(destino);
  });

  /* quem navega por Tab é levado ao painel que recebeu o foco */
  trilho.addEventListener("focusin", function (e) {
    var i = paineis.indexOf(e.target.closest(".painel"));
    if (horizontal() && i >= 0 && i !== atual) ir(i, true);
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var i = paineis.indexOf(document.querySelector(a.getAttribute("href")));
      if (i < 0) return;
      e.preventDefault();
      ir(i);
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
