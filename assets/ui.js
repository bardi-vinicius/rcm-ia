/* RCM-IA v0.8 · recolher/expandir em todas as caixas, submenu no trilho, cascata clicável, alternância de painéis · listas com busca, filtros por coluna, ordenação e menu (CSV, colunas, limpar); abas; menu móvel */
(function () {
  "use strict";
  const ICO = {
    busca: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    menu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    csv: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16"/></svg>',
    limpar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    copiar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>'
  };
  const txt = (el) => (el.dataset.v !== undefined ? el.dataset.v : el.textContent).trim();
  const num = (s) => {
    const t = s.replace(/[^\d,.\-−]/g, "").replace("−", "-");
    if (!/\d/.test(t)) return NaN;
    return parseFloat(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  };

  function lista(tab) {
    const nome = tab.dataset.lista || "lista";
    if (!tab.tHead && tab.rows.length) { const th = tab.createTHead(); th.append(tab.rows[0]); }
    const head = tab.tHead ? tab.tHead.rows[0] : null;
    const corpo = tab.tBodies[0];
    if (!head || !corpo) return;
    const ths = Array.from(head.cells);
    const linhas = Array.from(corpo.rows);
    const wrap = document.createElement("div");
    wrap.className = "lista";
    const barra = document.createElement("div");
    barra.className = "barra-lista";
    const cx = document.createElement("div");
    cx.className = "tabela";
    tab.parentNode.insertBefore(wrap, tab);
    wrap.append(barra, cx);
    cx.append(tab);

    const busca = document.createElement("label");
    busca.className = "busca";
    busca.innerHTML = ICO.busca + '<input type="search" placeholder="Buscar nesta lista" aria-label="Buscar em ' + nome + '">';
    barra.append(busca);
    const filtros = [];
    ths.forEach((th, i) => {
      if (th.dataset.filtro === undefined) return;
      const vals = Array.from(new Set(linhas.map((r) => r.cells[i] && txt(r.cells[i])))).filter(Boolean).sort((a, b) => a.localeCompare(b, "pt"));
      if (vals.length < 2) return;
      const s = document.createElement("select");
      s.setAttribute("aria-label", "Filtrar por " + th.textContent.trim());
      s.innerHTML = '<option value="">' + th.textContent.trim() + ": todos</option>" + vals.map((v) => '<option>' + v.replace(/</g, "&lt;") + "</option>").join("");
      s.dataset.col = i;
      if (th.dataset.filtro) s.value = th.dataset.filtro;
      barra.append(s);
      filtros.push(s);
    });
    const cont = document.createElement("span");
    cont.className = "cont";
    cont.setAttribute("aria-live", "polite");
    barra.append(cont);
    const menu = document.createElement("details");
    menu.className = "menu-lista";
    menu.innerHTML = "<summary>" + ICO.menu + "Menu da lista</summary><div class='painel'>" +
      "<button type='button' data-a='csv'>" + ICO.csv + "Exportar CSV (linhas visíveis)</button>" +
      "<button type='button' data-a='copiar'>" + ICO.copiar + "Copiar para planilha</button>" +
      "<button type='button' data-a='limpar'>" + ICO.limpar + "Limpar busca e filtros</button><hr>" +
      "<div style='font:600 12px Barlow;color:#55636a;padding:2px 10px'>Colunas visíveis</div><div class='cols'>" +
      ths.map((th, i) => "<label><input type='checkbox' checked data-c='" + i + "'>" + th.textContent.trim() + "</label>").join("") + "</div></div>";
    barra.append(menu);
    const vazio = document.createElement("div");
    vazio.className = "vazio";
    vazio.textContent = "Nenhuma linha com esse filtro. Limpe a busca ou os filtros.";
    vazio.hidden = true;
    cx.append(vazio);

    const inp = busca.querySelector("input");
    function aplicar() {
      const q = inp.value.trim().toLowerCase();
      let n = 0;
      linhas.forEach((r) => {
        let ok = !q || r.textContent.toLowerCase().includes(q);
        filtros.forEach((s) => { if (ok && s.value) ok = r.cells[+s.dataset.col] && txt(r.cells[+s.dataset.col]) === s.value; });
        r.hidden = !ok;
        if (ok) n++;
      });
      cont.textContent = n + " de " + linhas.length + " linhas";
      vazio.hidden = n > 0;
    }
    inp.addEventListener("input", aplicar);
    filtros.forEach((s) => s.addEventListener("change", aplicar));
    ths.forEach((th, i) => {
      if (th.dataset.semord !== undefined) return;
      th.dataset.ord = "";
      th.tabIndex = 0;
      const ordenar = () => {
        const asc = th.getAttribute("aria-sort") !== "ascending";
        ths.forEach((t) => t.removeAttribute("aria-sort"));
        th.setAttribute("aria-sort", asc ? "ascending" : "descending");
        const numerico = linhas.filter((r) => r.cells[i] && !isNaN(num(txt(r.cells[i])))).length > linhas.length * 0.6;
        linhas.sort((a, b) => {
          const x = a.cells[i] ? txt(a.cells[i]) : "", y = b.cells[i] ? txt(b.cells[i]) : "";
          const d = numerico ? (num(x) || 0) - (num(y) || 0) : x.localeCompare(y, "pt");
          return asc ? d : -d;
        });
        linhas.forEach((r) => corpo.append(r));
      };
      th.addEventListener("click", ordenar);
      th.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ordenar(); } });
    });
    const visiveis = () => linhas.filter((r) => !r.hidden);
    const colsOn = () => ths.map((th, i) => i).filter((i) => !ths[i].hidden);
    const linhaTxt = (r, sep) => colsOn().map((i) => '"' + (r.cells[i] ? txt(r.cells[i]) : "").replace(/"/g, '""') + '"').join(sep);
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.a === "csv") {
        const csv = [colsOn().map((i) => '"' + ths[i].textContent.trim() + '"').join(";")].concat(visiveis().map((r) => linhaTxt(r, ";"))).join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
        a.download = nome.replace(/[^\w\-]+/g, "_") + ".csv";
        a.click();
      } else if (b.dataset.a === "copiar") {
        const t = [colsOn().map((i) => ths[i].textContent.trim()).join("\t")].concat(visiveis().map((r) => colsOn().map((i) => r.cells[i] ? txt(r.cells[i]) : "").join("\t"))).join("\n");
        navigator.clipboard && navigator.clipboard.writeText(t).then(() => { b.lastChild.textContent = "Copiado"; setTimeout(() => (b.lastChild.textContent = "Copiar para planilha"), 1500); });
      } else if (b.dataset.a === "limpar") {
        inp.value = ""; filtros.forEach((s) => (s.value = "")); aplicar();
      }
    });
    menu.addEventListener("change", (e) => {
      const c = e.target.dataset.c;
      if (c === undefined) return;
      const on = e.target.checked;
      ths[c].hidden = !on;
      linhas.forEach((r) => { if (r.cells[c]) r.cells[c].hidden = !on; });
    });
    document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.open = false; });
    aplicar();
  }

  function abas(grupo) {
    const bts = Array.from(grupo.querySelectorAll("[role=tab]"));
    const chave = "aba-" + (grupo.id || "x") + "-" + location.pathname.split("/").pop();
    const ativar = (b, foco) => {
      bts.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
      if (foco) b.focus();
      try { localStorage.setItem(chave, b.id); } catch (_) {}
      window.dispatchEvent(new Event("resize"));
    };
    bts.forEach((b, i) => {
      b.addEventListener("click", () => ativar(b));
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") ativar(bts[(i + 1) % bts.length], true);
        if (e.key === "ArrowLeft") ativar(bts[(i - 1 + bts.length) % bts.length], true);
      });
    });
    let ini = bts[0];
    try { const s = localStorage.getItem(chave); if (s && document.getElementById(s)) ini = document.getElementById(s); } catch (_) {}
    if (location.hash) { const alvo = document.querySelector(location.hash); const p = alvo && alvo.closest("[role=tabpanel]"); if (p) ini = bts.find((b) => b.getAttribute("aria-controls") === p.id) || ini; }
    ativar(ini);
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[role=tablist]").forEach(abas);
    document.querySelectorAll("table[data-lista]").forEach(lista);
    const bt = document.querySelector(".menu-mob"), rail = document.querySelector(".rail");
    if (bt && rail) {
      bt.addEventListener("click", () => { const a = rail.classList.toggle("aberto"); bt.setAttribute("aria-expanded", a); });
      rail.addEventListener("click", (e) => { if (e.target.closest("a")) rail.classList.remove("aberto"); });
    }
    document.querySelectorAll("select[data-mostra]").forEach((s) => {
      const alvo = document.querySelectorAll(s.dataset.mostra);
      const f = () => alvo.forEach((el) => (el.hidden = el.dataset.chave !== s.value));
      s.addEventListener("change", f); f();
    });
    document.querySelectorAll("a[data-abre]").forEach((a) => a.addEventListener("click", (ev) => {
      const s = document.getElementById("sel-fta");
      if (!s) return;
      ev.preventDefault(); s.value = a.dataset.abre; s.dispatchEvent(new Event("change"));
      document.getElementById("fta-detalhe").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }));
  });

  /* ---------- recolher e expandir: toda caixa (.bloco, .secao e seções h2 das páginas envelopadas) */
  const PG = location.pathname.split("/").pop() || "index.html";
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let nRec = 0;
  function recolhivel(box, cab) {
    if (box.dataset.rec) return;
    box.dataset.rec = "1";
    const i = nRec++;
    let head = cab;
    if (cab.parentElement && cab.parentElement.tagName === "HEADER" && cab.parentElement.parentElement === box) head = cab.parentElement;
    if (head === cab) {
      const w = document.createElement("div");
      w.className = "cab-rec";
      box.insertBefore(w, cab);
      w.append(cab);
      head = w;
    } else head.classList.add("cab-rec");
    const corpo = document.createElement("div");
    corpo.className = "rec-corpo";
    corpo.id = "rc-" + i;
    let n = head.nextSibling;
    while (n) { const nx = n.nextSibling; corpo.append(n); n = nx; }
    box.append(corpo);
    const bt = document.createElement("button");
    bt.type = "button";
    bt.className = "bt-rec";
    bt.setAttribute("aria-controls", corpo.id);
    const nome = cab.textContent.trim().slice(0, 80);
    const chave = "rec:" + PG + ":" + nome;
    const por = (aberto, salvar) => {
      bt.setAttribute("aria-expanded", aberto);
      bt.innerHTML = '<svg style="width:14px;height:14px;max-width:14px;border:0;background:none;flex:none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
        (aberto ? "Recolher" : "Expandir") + '<span class="sr"> ' + nome.replace(/</g, "&lt;") + "</span>";
      corpo.hidden = !aberto;
      box.classList.toggle("recolhida", !aberto);
      if (salvar) { try { localStorage.setItem(chave, aberto ? "1" : "0"); } catch (_) {} }
      if (aberto) window.dispatchEvent(new Event("resize"));
    };
    bt.addEventListener("click", (ev) => { ev.stopPropagation(); por(bt.getAttribute("aria-expanded") !== "true", true); });
    box._rec = por;
    head.append(bt);
    // layout inline: título por extenso à esquerda, botão pequeno à direita (resiste a CSS externo e a cache)
    head.style.cssText += ";display:flex;flex-wrap:" + (head.tagName === "HEADER" ? "wrap" : "nowrap") + ";align-items:center;justify-content:space-between;gap:12px;cursor:pointer";
    cab.style.cssText += ";flex:1 1 auto;min-width:0;margin-top:0;word-break:normal;overflow-wrap:normal";
    bt.style.cssText += ";flex:0 0 auto;width:auto;max-width:max-content;white-space:nowrap;margin-left:auto";
    head.addEventListener("click", (ev) => { if (ev.target.closest("a,button,input,select,label")) return; por(bt.getAttribute("aria-expanded") !== "true", true); });
    // sempre abre recolhida; só abre se o link apontar para dentro dela
    let ini = !!(location.hash && (box.id === location.hash.slice(1) || box.querySelector(location.hash)));
    por(ini, false);
  }
  function envelopadas() {
    document.querySelectorAll(".conteudo main:not(.miolo)").forEach((m) => {
      const hs = Array.from(m.children).filter((x) => x.tagName === "H2");
      hs.forEach((h) => {
        const sec = document.createElement("section");
        sec.className = "bloco env";
        m.insertBefore(sec, h);
        let n = h;
        while (n && !(n !== h && n.tagName === "H2")) { const nx = n.nextElementSibling; sec.append(n); n = nx; }
      });
    });
  }
  function caixas() {
    envelopadas();
    document.querySelectorAll(".bloco, section.passo").forEach((b) => {
      if (b.querySelector(":scope > details.recolhe")) return;
      const cab = b.querySelector(":scope > header > h2, :scope > h2, :scope > header > h3, :scope > h3");
      if (cab) recolhivel(b, cab);
    });
    document.querySelectorAll(".secao").forEach((b) => { const cab = b.querySelector(":scope > h3"); if (cab) recolhivel(b, cab); });
    const ct = document.querySelector(".rec-tudo");
    if (ct && nRec > 1) {
      ct.hidden = false;
      ct.querySelectorAll("button").forEach((x) => (x.style.cssText += ";width:auto;display:inline-flex;flex:0 0 auto"));
      ct.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const ab = b.dataset.rec === "1";
        document.querySelectorAll(".bloco, .secao, section.passo").forEach((x) => x._rec && x._rec(ab, true));
      });
    }
  }

  /* ---------- cascata clicável: linha → máquina → subconjunto → componente → sintoma */
  function cascata(el) {
    const D = JSON.parse(document.getElementById(el.dataset.src).textContent);
    const niveis = D.niveis || ["Máquina", "Subconjunto", "Componente", "Sintoma (modo de falha)"];
    const N = niveis.length, sel = new Array(N - 1).fill(0);
    const un = D.unid || "h";
    const f1 = (x) => (un === "h" ? x.toFixed(1).replace(".", ",") + " h" : x.toLocaleString("pt-BR") + " " + un);
    const extra = (x) => (x.iq != null ? '<span class="vl">IQ ' + x.iq + (x.re != null ? " · reinc. " + x.re + "%" : "") + "</span>" : "");
    function desenha() {
      let nos = D.filhos, html = "";
      for (let k = 0; k < N; k++) {
        const tot = nos.reduce((a, b) => a + b.h, 0) || 1, mx = Math.max(...nos.map((x) => x.h), 0.01);
        html += '<div class="col"><h4>' + niveis[k] + "</h4>" + nos.slice(0, 8).map((x, i) =>
          '<button type="button" data-k="' + k + '" data-i="' + i + '" aria-pressed="' + (k < N - 1 && i === sel[k]) + '"' + (k === N - 1 ? " disabled" : "") + ">" +
          '<span class="nm">' + x.nome.replace(/</g, "&lt;") + "</span>" +
          '<span class="br"><i style="width:' + (100 * x.h / mx).toFixed(0) + '%"></i></span>' +
          '<span class="vl">' + f1(x.h) + " · " + Math.round(100 * x.h / tot) + "%</span>" + extra(x) + "</button>").join("") +
          (nos.length > 8 ? '<p class="nota">+ ' + (nos.length - 8) + " itens menores</p>" : "") + "</div>";
        if (k < N - 1) { const pr = nos[Math.min(sel[k], nos.length - 1)]; nos = (pr && pr.filhos) || []; if (!nos.length) break; }
      }
      el.innerHTML = html;
    }
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-k]"); if (!b || b.disabled) return;
      const k = +b.dataset.k; sel[k] = +b.dataset.i; for (let j = k + 1; j < N - 1; j++) sel[j] = 0; desenha();
      const nb = el.querySelector('button[data-k="' + k + '"][data-i="' + sel[k] + '"]'); if (nb) nb.focus();
    });
    desenha();
  }

  /* ---------- alternância de painéis por botões (ex.: máquina na estatística da linha) */
  function alterna(g) {
    const bts = Array.from(g.querySelectorAll("button[data-alvo]"));
    const pn = document.querySelectorAll(g.dataset.alterna);
    const ir = (b) => { bts.forEach((x) => x.setAttribute("aria-pressed", x === b)); pn.forEach((p) => (p.hidden = p.dataset.chave !== b.dataset.alvo)); window.dispatchEvent(new Event("resize")); };
    bts.forEach((b) => b.addEventListener("click", () => ir(b)));
    if (bts[0]) ir(bts[0]);
  }

  // link interno (#id) abre a caixa recolhida que contém o alvo
  function abreAlvo() {
    if (!location.hash) return;
    let el; try { el = document.querySelector(location.hash); } catch (_) { return; }
    for (let b = el; b; b = b.parentElement) if (b._rec && b.classList.contains("recolhida")) b._rec(true, false);
    if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 30);
  }
  window.addEventListener("hashchange", abreAlvo);
  document.addEventListener("click", (ev) => { const a = ev.target.closest('a[href^="#"]'); if (a && a.getAttribute("href").length > 1) setTimeout(abreAlvo, 0); });
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".drill[data-src]").forEach(cascata);
    document.querySelectorAll("[data-alterna]").forEach(alterna);
    caixas();
    abreAlvo();
  });

  // v0.9.3 · botão Tema: alterna claro/escuro e lembra a escolha
  (function tema() {
    const K = "rcmia-tema", R = document.documentElement;
    let s = null; try { s = localStorage.getItem(K); } catch (_) {}
    // v1.0: sem escolha salva, segue a aparência do sistema (como as apps da Apple)
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const aplica = (esc) => { if (esc) R.dataset.tema = "escuro"; else delete R.dataset.tema; };
    if (s === "escuro" || s === "claro") aplica(s === "escuro"); else aplica(mq.matches);
    try { mq.addEventListener("change", (e) => { let x = null; try { x = localStorage.getItem(K); } catch (_) {} if (!x) aplica(e.matches); }); } catch (_) {}
    function botao() {
      const rail = document.querySelector(".rail"); if (!rail || rail.querySelector(".tema-bt")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "tema-bt";
      b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg><span>Tema</span>';
      const sinc = () => { const e = R.dataset.tema === "escuro"; b.setAttribute("aria-pressed", e); b.title = e ? "Mudar para o tema claro" : "Mudar para o tema escuro"; b.setAttribute("aria-label", b.title); };
      b.addEventListener("click", () => {
        if (R.dataset.tema === "escuro") delete R.dataset.tema; else R.dataset.tema = "escuro";
        try { localStorage.setItem(K, R.dataset.tema === "escuro" ? "escuro" : "claro"); } catch (_) {}
        sinc();
      });
      sinc();
      const marca = rail.querySelector(".marca"); marca ? marca.after(b) : rail.prepend(b);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", botao); else botao();
  })();

  // v1.0 · entrada coreografada (título → números → caixas, 70 ms entre elas) e números que contam até o valor
  (function entrada() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const R = document.documentElement;
    function vai() {
      // só o Painel tem entrada coreografada (é o momento de leitura); nas telas de trabalho nada espera
      if (!document.querySelector(".hero")) return;
      let i = 0;
      document.querySelectorAll(".topo-pg>*, .miolo>*").forEach((el) => el.style.setProperty("--i", Math.min(i++, 6)));
      document.querySelectorAll(".hero-num>div, .etapa").forEach((el, k) => el.style.setProperty("--i", 2 + k));
      R.classList.add("anima");
      setTimeout(() => R.classList.remove("anima"), 2600); // solta as transformações depois da entrada
      document.querySelectorAll("[data-conta]").forEach((el) => {
        const fim = parseFloat(el.dataset.conta), dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = 1100;
        if (!isFinite(fim)) return;
        const fmt = (x) => x.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
        const final = el.textContent;
        const passo = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(fim * e); if (p < 1) requestAnimationFrame(passo); else el.textContent = final; };
        requestAnimationFrame(passo);
      });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vai); else vai();
  })();
})();
