(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const DATA = window.PEPS_DATA || [];
  const CATS = window.PEPS_CATEGORIES || [];
  const SOURCES = window.PEPS_SOURCES || [];
  const favKey = "pepsguide:favorites";
  let favorites = new Set();
  try { favorites = new Set(JSON.parse(localStorage.getItem(favKey) || "[]")); } catch {}
  let currentFilter = "all";
  let favoritesOnly = false;

  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const categoryFor = id => CATS.find(c => c.id === id);
  const peptideCard = item => `
    <article class="peptide-card" tabindex="0" role="button" data-open-peptide="${escapeHtml(item.id)}" aria-label="Abrir ficha de ${escapeHtml(item.name)}">
      <div class="card-overline"><span class="card-code">PG / ${String(item.idx).padStart(2,"0")}</span><span class="content-pill ${item.hasDetails ? "" : "index"}">${item.hasDetails ? "FICHA ESTRUTURADA" : "NO ÍNDICE"}</span></div>
      <h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.summary || "Composto localizado no índice temático do handbook. Consulte a ficha para ver a referência documental e o estado da extração.")}</p>
      <div class="card-footer"><span class="card-category">${escapeHtml(item.category)}</span><span class="card-arrow">↗</span></div>
    </article>`;
  const categoryCard = cat => `
    <button class="category-card" data-category-open="${cat.id}">
      <div class="category-top"><span class="category-number">0${cat.number} / BLOCK</span><span class="category-glyph">${cat.glyph}</span></div>
      <h3>${escapeHtml(cat.title)}</h3><p>${escapeHtml(cat.short)}</p><span class="category-count">${DATA.filter(p=>p.cat===cat.id).length.toString().padStart(2,"0")} ENTRADAS</span>
    </button>`;
  function setView(name) {
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-"+name));
    $$(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === name));
    const names = {overview:"Visão geral",library:"Biblioteca",categories:"Categorias",calculator:"Calculadora",fundamentals:"Fundamentos",sources:"Fontes & método"};
    $("#breadcrumb-current").textContent = names[name] || "Visão geral";
    $("#sidebar").classList.remove("open");
    window.scrollTo({top:0,behavior:"smooth"});
    if(name==="library") $("#library-search")?.focus({preventScroll:true});
  }
  function fillCategories() {
    $("#overview-categories").innerHTML = CATS.map(categoryCard).join("");
    $("#all-categories").innerHTML = CATS.map(cat=>`
      <article class="category-list-card" tabindex="0" role="button" data-category-open="${cat.id}">
        <span class="category-list-number">${cat.number}</span><div class="category-list-main"><h3>${escapeHtml(cat.title)}</h3><p>${escapeHtml(cat.description)}</p><small>HANDBOOK · PÁGINAS ${cat.pages}</small></div><span class="category-list-count">${DATA.filter(p=>p.cat===cat.id).length} ↗</span>
      </article>`).join("");
    $("#category-filter").innerHTML = '<option value="all">Todas as categorias</option>' + CATS.map(cat=>`<option value="${cat.id}">${escapeHtml(cat.title)}</option>`).join("");
  }
  function renderFeatured() {
    const featured = ["semaglutida","tirzepatida","retatrutida","bpc-157","aod9604","mots-c"].map(id=>DATA.find(p=>p.id===id)).filter(Boolean);
    $("#featured-grid").innerHTML = featured.map(peptideCard).join("");
  }
  function renderLibrary() {
    const term = ($("#library-search").value || "").trim().toLocaleLowerCase("pt-BR");
    const category = $("#category-filter").value;
    const status = $("#status-filter").value;
    const items = DATA.filter(item=>{
      const matchesTerm = !term || [item.name,...(item.aliases||[]),item.summary,item.mechanism,item.context,item.category].join(" ").toLocaleLowerCase("pt-BR").includes(term);
      const matchesCategory = category==="all" || item.cat===category;
      const matchesStatus = status==="all" || (status==="detailed" ? item.hasDetails : !item.hasDetails);
      const matchesFav = !favoritesOnly || favorites.has(item.id);
      return matchesTerm && matchesCategory && matchesStatus && matchesFav;
    }).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
    $("#peptide-grid").innerHTML = items.map(peptideCard).join("");
    $("#result-count").textContent = String(items.length).padStart(2,"0")+" COMPOSTOS";
    $("#empty-state").classList.toggle("hidden",items.length!==0);
    $("#peptide-grid").classList.toggle("hidden",items.length===0);
  }
  function renderSources() {
    $("#source-list").innerHTML = SOURCES.map((source,i)=>`
      <article class="source-card"><div class="source-icon">${source.icon}</div><div><h3>${escapeHtml(source.name)}</h3><p>${escapeHtml(source.description)}</p></div><div class="source-pages">${escapeHtml(source.pages)}</div></article>`).join("");
  }
  function openDetail(id) {
    const item = DATA.find(p=>p.id===id);
    if(!item) return;
    const category = categoryFor(item.cat);
    const saved = favorites.has(id);
    const detailed = item.hasDetails;
    $("#detail-content").innerHTML = `
      <div class="detail-kicker">PEPSGUIDE / FICHA ${String(item.idx).padStart(2,"0")} · ${escapeHtml(category?.title || "OUTROS")}</div>
      <div class="detail-title-row"><div><h2 id="detail-title">${escapeHtml(item.name)}</h2><p>${escapeHtml((item.aliases||[]).join(" · ") || "Registro do handbook")}</p></div><span class="detail-tag">${escapeHtml(item.status || (detailed ? "CONTEÚDO DOCUMENTADO" : "ÍNDICE DO HANDBOOK"))}</span></div>
      ${detailed ? `
        <p class="detail-description">${escapeHtml(item.summary)}</p>
        <div class="detail-sections">
          ${item.mechanism ? `<section class="detail-block"><h4>MECANISMO / BIOLOGIA</h4><p>${escapeHtml(item.mechanism)}</p></section>` : ""}
          ${item.context ? `<section class="detail-block"><h4>CONTEXTO DESCRITO</h4><p>${escapeHtml(item.context)}</p></section>` : ""}
          ${item.attention ? `<section class="detail-block"><h4>PONTOS DE ATENÇÃO</h4><p>${escapeHtml(item.attention)}</p></section>` : ""}
          ${item.pharmacokinetics ? `<section class="detail-block"><h4>FARMACOCINÉTICA</h4><p>${escapeHtml(item.pharmacokinetics)}</p></section>` : ""}
        </div>
        <div class="detail-caveat">Esta ficha resume o que consta nos documentos enviados. Não constitui confirmação independente, recomendação terapêutica ou orientação de uso. ${escapeHtml(item.sourceNote || "")}</div>
      ` : `
        <div class="detail-index-note"><strong>Registro localizado no índice do handbook</strong>O sumário do PDF lista este composto no bloco ${escapeHtml(category?.number || "")}, ficha ${String(item.idx).padStart(2,"0")}. O conteúdo detalhado desta ficha ainda não foi transcrito para o catálogo digital; por isso, não exibimos informações não verificadas.</div>
      `}
      <div class="detail-source"><span>FONTE: ${escapeHtml(item.source || ("Peps · índice visual · ficha "+String(item.idx).padStart(2,"0")))}</span><button class="detail-save" id="toggle-favorite">${saved ? "★ SALVO" : "☆ SALVAR FICHA"}</button></div>`;
    $("#detail-backdrop").classList.remove("hidden");
    document.body.style.overflow="hidden";
    $("#toggle-favorite").addEventListener("click",()=>{
      if(favorites.has(id)) favorites.delete(id); else favorites.add(id);
      try{localStorage.setItem(favKey,JSON.stringify([...favorites]));}catch{}
      $("#toggle-favorite").textContent=favorites.has(id)?"★ SALVO":"☆ SALVAR FICHA";
      renderLibrary();
    });
  }
  function closeDetail() {
    $("#detail-backdrop").classList.add("hidden");
    document.body.style.overflow="";
  }
  function searchFromHero() {
    const term=$("#hero-search").value.trim();
    setView("library");
    $("#library-search").value=term;
    renderLibrary();
  }
  function calcConcentration() {
    const mass=Number($("#mass-value").value);
    const unit=$("#mass-unit").value;
    const volume=Number($("#volume-value").value);
    const mg=unit==="g"?mass*1000:unit==="mcg"?mass/1000:mass;
    if(!Number.isFinite(mg)||!Number.isFinite(volume)||mg<=0||volume<=0){
      $("#result-mgml").textContent="—";$("#result-mcgml").textContent="Insira valores maiores que zero";$("#result-ratio").textContent="";return;
    }
    const concentration=mg/volume;
    const fmt=n=>n.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
    $("#result-mgml").textContent=fmt(concentration);
    $("#result-mcgml").textContent=fmt(concentration*1000)+" µg/mL";
    $("#result-ratio").textContent=fmt(mg)+" mg em "+fmt(volume)+" mL";
  }
  function bindEvents() {
    $$("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
    $$("[data-view-link]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();setView(b.dataset.viewLink);}));
    $("#mobile-menu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
    $("#hero-search").addEventListener("keydown",e=>{if(e.key==="Enter")searchFromHero();});
    $("#hero-search").addEventListener("input",e=>{if(e.target.value.length>2){/* intentionally wait for Enter */}});
    $("#library-search").addEventListener("input",renderLibrary);
    $("#category-filter").addEventListener("change",renderLibrary);
    $("#status-filter").addEventListener("change",renderLibrary);
    $("#clear-filters").addEventListener("click",()=>{$("#library-search").value="";$("#category-filter").value="all";$("#status-filter").value="all";favoritesOnly=false;renderLibrary();});
    $("#top-search-focus").addEventListener("click",()=>setView("library"));
    $("#detail-backdrop").addEventListener("click",e=>{if(e.target.id==="detail-backdrop")closeDetail();});
    $("#close-detail").addEventListener("click",closeDetail);
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape")closeDetail();
      if(e.key==="/"&&!["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();setView("library");}
    });
    ["mass-value","mass-unit","volume-value"].forEach(id=>$("#"+id).addEventListener("input",calcConcentration));
    $("#reset-calc").addEventListener("click",()=>{$("#mass-value").value="10";$("#mass-unit").value="mg";$("#volume-value").value="2";calcConcentration();});
    $("#copy-formula").addEventListener("click",async()=>{try{await navigator.clipboard.writeText("concentração = massa ÷ volume");$("#copy-formula").textContent="✓";setTimeout(()=>$("#copy-formula").textContent="⧉",1200);}catch{}});
    document.addEventListener("click",e=>{
      const card=e.target.closest("[data-open-peptide]");
      if(card)openDetail(card.dataset.openPeptide);
      const cat=e.target.closest("[data-category-open]");
      if(cat){setView("library");$("#category-filter").value=cat.dataset.categoryOpen;renderLibrary();}
    });
    document.addEventListener("keydown",e=>{
      if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-open-peptide],[data-category-open]")){e.preventDefault();e.target.click();}
    });
  }
  fillCategories();renderFeatured();renderLibrary();renderSources();calcConcentration();bindEvents();
})();