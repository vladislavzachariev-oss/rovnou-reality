(function(){
"use strict";
var D = window.LISTINGS || [];
var app = document.getElementById("app");
var NB = " ";

/* ---------- helpers ---------- */
function $(s, r){ return (r||document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function store(k, v){ try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch(e){ return null; } }

/* ---------- language ---------- */
var LANGS = {cs: ["CS", "Čeština"], en: ["EN", "English"], uk: ["UA", "Українська"]};
var lang = (function(){
  var s = store("rv_lang"); if (LANGS[s]) return s;
  var n = (navigator.language || "cs").slice(0, 2).toLowerCase();
  return n === "cs" || n === "sk" ? "cs" : n === "uk" || n === "ru" ? "uk" : "en";
})();
/* T("czech text", {vars}) returns the text in the current language; keys live in i18n.js */
function T(s, v){
  var r = s;
  if (lang !== "cs"){ var e = window.I18N && window.I18N[s]; if (e) r = e[lang === "en" ? 0 : 1]; }
  return v ? r.replace(/\{(\w+)\}/g, function(m, k){ return v[k] != null ? v[k] : m; }) : r;
}
/* plural: forms are "1|2-4|5+" in Czech, translated per language */
function P(n, forms){
  var f = T(forms).split("|"), i, m10 = n % 10, m100 = n % 100;
  if (lang === "en") i = n === 1 ? 0 : 1;
  else if (lang === "uk") i = m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
  else i = n === 1 ? 0 : n > 1 && n < 5 ? 1 : 2;
  return f[Math.min(i, f.length - 1)];
}

function num(n){ return Math.round(n).toLocaleString("cs-CZ").replace(/\s/g, NB); }
function kc(n){ return num(n) + NB + T("Kč"); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
function price(x){ return kc(x.cena) + (x.nabidka === "pronajem" ? "<small>" + T("/měsíc") + "</small>" : ""); }
function priceTxt(x){ return kc(x.cena) + (x.nabidka === "pronajem" ? T("/měs.") : ""); }
function short(n){ return n >= 1e6 ? (Math.round(n/1e5)/10).toString().replace(".", lang === "en" ? "." : ",") + NB + T("mil.") : Math.round(n/1000) + NB + T("tis."); }
function title(x){ return T(x.nabidka === "prodej" ? (x.typ === "byt" ? "Prodej bytu" : "Prodej domu") : (x.typ === "byt" ? "Pronájem bytu" : "Pronájem domu")) + " " + x.dispozice + ", " + x.plocha + NB + "m²"; }
function loc(x){ return x.mesto === x.cast ? x.mesto : x.mesto + " – " + x.cast; }
function img(id, small){ return String(id).indexOf("data:") === 0 ? id : "img/" + id + (small ? "s" : "") + ".webp"; }
function ago(d){ return d === 0 ? T("Nový dnes") : d === 1 ? T("Včera") : T("Před {n} dny", {n: d, dd: P(d, "den|dny|dní")}); }
function byId(id){ for (var i=0;i<D.length;i++) if (D[i].id == id) return D[i]; return null; }
var favs = store("rv_favs") || [];
/* listings posted through the form live only in this browser */
var mine = store("rv_mine") || [];
mine.forEach(function(x){ x.dni = Math.max(0, Math.floor((Date.now() - x.t) / 864e5)); D.unshift(x); });
function floor(x){ return x.patro ? T("{n}. patro", {n: x.patro, n1: x.patro + 1}) : T("Přízemí"); }
function list(a){ return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " " + T("a") + " " + a[a.length-1]; }
function cap(s){ return s ? s[0].toUpperCase() + s.slice(1) : s; }
function vyb(a){ return a.map(function(v){ return T(v); }); }
var INS = [{k: "majetek", n: "Pojištění majetku", g: "majetku", d: "Nemovitost a domácnost pojištěná od prvního dne, včetně odpovědnosti za škodu."},
           {k: "zvirata", n: "Pojištění zvířat", g: "zvířat", d: "Veterinární péče pro psa nebo kočku a škody, které v novém bydlení způsobí."}];
function insPick(){ var on = store("rv_ins") || []; return INS.map(function(i){ return '<label class="ins-o"><input type="checkbox" name="ins" value="' + i.k + '"' + (on.indexOf(i.k) > -1 ? " checked" : "") + '><span><b>' + T(i.n) + '</b><small>' + T(i.d) + '</small></span></label>'; }).join(""); }
function insTxt(ks){ return T("pojištění {x}", {x: list(INS.filter(function(i){ return ks.indexOf(i.k) > -1; }).map(function(i){ return T(i.g); }))}); }
function isFav(id){ return favs.indexOf(id) > -1; }
/* membership: demo only, the chosen plan and bought video tours live in this browser */
var PLANS = [
  {k: "free", n: "Zdarma", p: 0, f: ["Hlavní fotka u každého inzerátu", "Popis, parametry a mapa", "Zprávy majitelům", "Ukládání oblíbených"]},
  {k: "plus", n: "Plus", p: 149, f: ["Všechny fotky u všech inzerátů", "Upozornění na nové inzeráty hned, jak vyjdou", "Vše z plánu Zdarma"]},
  {k: "premium", n: "Premium", p: 349, f: ["Všechny video prohlídky v ceně", "Všechny fotky a okamžitá upozornění", "Výpis z katastru ke 3 inzerátům měsíčně"]}];
var VIDEO_PRICE = 79, VIDEOS = {101: 1, 102: 1};
function plan(){ var k = store("rv_plan"); return k === "plus" || k === "premium" ? k : "free"; }
function planName(k){ return T(PLANS.filter(function(x){ return x.k === k; })[0].n); }
function seeAll(x){ return x.mine || plan() !== "free"; }
function hasVideo(x){ return !!VIDEOS[x.id]; }
function canWatch(x){ return plan() === "premium" || (store("rv_videos") || []).indexOf(x.id) > -1; }
function toast(t){ var el = $(".toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function(){ el.classList.remove("show"); }, 2600); }
function updFavCount(){ var c = $(".fav-count"); c.textContent = favs.length; c.hidden = !favs.length; }
var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>';
var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
var SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>';
var NAMES = ["Petra K.","Tomáš V.","Jana N.","Martin H.","Lucie D.","Jiří P.","Eva S.","Ondřej B.","Kateřina M.","Pavel R.","Veronika Š.","David L."];
var CITIES = (function(){ var m = {}; D.forEach(function(x){ m[x.mesto] = (m[x.mesto]||0) + 1; }); return Object.keys(m).sort(function(a,b){ return m[b]-m[a]; }).map(function(k){ return {n:k, c:m[k]}; }); })();
var PM2 = {"Praha":[152000,390],"Brno":[118000,330],"Liberec":[72000,240],"Plzeň":[82000,260],"Ostrava":[52000,210],"Olomouc":[84000,270],"Hradec Králové":[86000,270],"České Budějovice":[78000,250],"Pardubice":[80000,255],"Jablonec nad Nisou":[62000,215],"Zlín":[70000,230],"Ústí nad Labem":[42000,190]};

/* Czech typography: keep one-letter prepositions with the next word */
function tie(root){
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
  while ((n = w.nextNode())){
    if (!n.nodeValue.trim()) continue;
    var v = n.nodeValue.replace(/(^|[\s(„])([vkszaiouVKSZAIOU])\s+/g, "$1$2" + NB);
    v = v.replace(/(\d)\s+(Kč|CZK|m²|min|hodin|dní|let|%)/g, "$1" + NB + "$2");
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}

/* ---------- generated descriptions ---------- */
var STATE_TXT = {"Novostavba": "Jde o novostavbu, vše je nové a v záruce.", "Po rekonstrukci": "Prošel celkovou rekonstrukcí – nová elektřina, rozvody vody, podlahy i koupelna.", "Velmi dobrý": "Je ve velmi dobrém stavu, udržovaný a připravený k nastěhování.", "Dobrý": "Je v dobrém stavu, drobné úpravy si nový majitel může udělat podle sebe."};
function endTxt(sell){ return sell ? T("Prodáváme sami, bez realitní kanceláře, takže neplatíte žádnou provizi. Prohlídku domluvíme podle vašich možností, klidně i o víkendu.")
  : T("Pronajímáme sami, bez realitky a bez provize. Kauce ve výši dvou nájmů, smlouva na rok s možností prodloužení."); }
function desc(x){
  if (x.popis) return x.popis.split(/\n+/).filter(Boolean).map(esc);
  if (x.mine) return compose(x).split("\n").map(esc);
  var r = x.id, sell = x.nabidka === "prodej", v = {d: x.dispozice, p: x.plocha, c: x.cast, z: num(x.pozemek || 0)};
  var open = x.typ === "byt"
    ? [sell ? T("Nabízíme vlastní byt {d} o ploše {p} m² v části {c}.", v) : T("Pronajímáme vlastní byt {d} o ploše {p} m² v části {c}.", v),
       sell ? T("Prodáváme náš byt {d}, ve kterém jsme bydleli posledních několik let.", v) : T("Pronajímáme náš byt {d}, ve kterém jsme bydleli posledních několik let.", v),
       T("Světlý byt {d} v lokalitě {c} s dobrou dostupností do centra.", v)][r % 3]
    : [T("Rodinný dům {d} s pozemkem {z} m² v klidné části {c}.", v),
       sell ? T("Nabízíme náš dům {d} se zahradou, který jsme postavili pro vlastní bydlení.", v) : T("Pronajímáme náš dům {d} se zahradou, který jsme postavili pro vlastní bydlení.", v)][r % 2];
  var feat = x.vybava.length ? T(x.typ === "byt" ? "K bytu patří {v}." : "K domu patří {v}.", {v: list(vyb(x.vybava))}) : "";
  var around = [T("V docházkové vzdálenosti je škola, školka, obchody i zastávka MHD."), T("Za domem začíná park, do centra je to tramvají asi 15 minut."), T("V okolí je klid, obchod a lékař jsou do 5 minut pěšky."), T("Lokalita je oblíbená u rodin s dětmi, hřiště je hned za rohem.")][r % 4];
  return [open + " " + T(STATE_TXT[x.stav]), (feat + " " + around).trim(), endTxt(sell)];
}
var ORD = ["přízemí","prvním","druhém","třetím","čtvrtém","pátém","šestém","sedmém","osmém","devátém","desátém"];
function compose(p){
  var byt = p.typ === "byt", sell = p.nabidka === "prodej";
  var l = p.cast !== p.mesto ? T("v lokalitě {c}, {m}", {c: p.cast, m: p.mesto}) : T("ve městě {m}", {m: p.mesto});
  var a = T(byt ? (sell ? "Prodáváme vlastní byt {d} o užitné ploše {p} m² {l}." : "Pronajímáme vlastní byt {d} o užitné ploše {p} m² {l}.")
                : (sell ? "Prodáváme rodinný dům {d} o užitné ploše {p} m² {l}." : "Pronajímáme rodinný dům {d} o užitné ploše {p} m² {l}."), {d: p.dispozice, p: p.plocha, l: l});
  if (byt){
    if (lang === "cs" && p.patro > 0) a += " Byt je " + (p.patro <= 10 ? (p.patro >= 2 && p.patro <= 4 ? "ve " : "v ") + ORD[p.patro] + " patře" : "v " + p.patro + ". patře") + ".";
    else a += " " + T(p.patro ? "Byt je v {n}. patře." : "Byt je v přízemí.", {n: p.patro, n1: p.patro + 1});
  }
  else if (p.pozemek) a += " " + T("Pozemek má {z} m².", {z: num(p.pozemek)});
  var c = p.vybava.length ? T(byt ? "K bytu patří {v}." : "K domu patří {v}.", {v: list(vyb(p.vybava))}) : "";
  return [a + " " + T(STATE_TXT[p.stav]), c, endTxt(sell)].filter(Boolean).join("\n");
}

/* ---------- cards ---------- */
function card(x){
  return '<article class="card rv" data-id="' + x.id + '">' +
    '<div class="c-img"><img src="' + img(x.foto[0], true) + '" alt="' + esc(title(x)) + '" loading="lazy" width="640" height="427">' +
    '<div class="c-tags">' + (x.mine ? '<span class="tag tag-a">' + T("Váš inzerát") + '</span>' : "") + (!x.mine && x.dni <= 1 ? '<span class="tag tag-a">' + ago(x.dni) + '</span>' : "") + (x.overeno ? '<span class="tag">' + T("Ověřený majitel") + '</span>' : "") + (hasVideo(x) ? '<span class="tag">▶ ' + T("Video prohlídka") + '</span>' : "") + '</div>' +
    '<button class="fav' + (isFav(x.id) ? " on" : "") + '" data-fav="' + x.id + '" aria-label="' + T("Uložit inzerát") + '" aria-pressed="' + isFav(x.id) + '">' + HEART + '</button></div>' +
    '<div class="c-body"><div class="c-price">' + price(x) + '</div><div class="c-title">' + title(x) + '</div><div class="c-loc">' + esc(loc(x)) + '</div>' +
    '<div class="c-meta"><span>' + (x.typ === "byt" ? floor(x) : T("Pozemek") + " " + num(x.pozemek) + NB + "m²") + '</span><span>' + T(x.stav) + '</span>' + (x.nabidka === "prodej" ? '<span>' + kc(x.cena / x.plocha) + '/m²</span>' : "") + '</div></div>' +
    '<a class="c-link" href="#/inzerat/' + x.id + '" aria-label="' + esc(title(x)) + ', ' + esc(loc(x)) + '"></a></article>';
}

/* ---------- router ---------- */
function parse(){
  var h = location.hash.replace(/^#/, "") || "/";
  var q = {}, path = h, i = h.indexOf("?");
  if (i > -1){ path = h.slice(0, i); h.slice(i+1).split("&").forEach(function(p){ var kv = p.split("="); if (kv[0]) q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1]||"").replace(/\+/g, " ")); }); }
  var anchor = null, j = path.indexOf("#");
  if (j > -1){ anchor = path.slice(j+1); path = path.slice(0, j); }
  return {path: path, q: q, anchor: anchor};
}
var map = null, dmap = null;
function killMaps(){ if (map){ map.remove(); map = null; } if (dmap){ dmap.remove(); dmap = null; } }
var lastPath = null;
function route(keepScroll){
  var r = parse(), y = window.scrollY;
  document.body.classList.remove("menu-open");
  $(".burger").setAttribute("aria-expanded", "false");
  var samePage = keepScroll !== true && lastPath === r.path && r.path === "/nabidka";
  if (!samePage) killMaps();
  if (r.path === "/" || r.path === "") home();
  else if (r.path === "/nabidka") results(r.q, samePage);
  else if (r.path.indexOf("/inzerat/") === 0) detail(r.path.split("/")[2]);
  else if (r.path === "/majitele") owners();
  else if (r.path === "/vlozit") postPage(r.q);
  else if (r.path === "/oblibene") favPage();
  else if (r.path === "/pozvi") refPage();
  else if (r.path === "/clenstvi") memberPage();
  else home();
  $$(".nav a").forEach(function(a){
    var k = a.getAttribute("data-nav"), on = false;
    if (r.path === "/nabidka") on = (k === (r.q.nabidka || "prodej"));
    if (r.path === "/vlozit") on = k === "vlozit";
    if (r.path === "/clenstvi") on = k === "clenstvi";
    if (r.path === "/majitele") on = (k === "majitele" && r.anchor !== "odhad") || (k === "odhad" && r.anchor === "odhad");
    a.classList.toggle("on", on);
  });
  if (!samePage){
    tie(app);
    if (keepScroll === true) window.scrollTo(0, y);
    else if (r.anchor){ var t = document.getElementById(r.anchor); if (t) setTimeout(function(){ t.scrollIntoView({behavior:"smooth", block:"start"}); }, 60); }
    else window.scrollTo(0, 0);
  }
  reveal();
  lastPath = r.path;
}
window.addEventListener("hashchange", route);

/* ---------- reveal on scroll ---------- */
var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }); }, {rootMargin:"0px 0px -6% 0px"}) : null;
function reveal(){ $$(".rv:not(.in)").forEach(function(el, i){ if (io){ el.style.transitionDelay = (i % 4) * 60 + "ms"; io.observe(el); } else el.classList.add("in"); }); }

/* ---------- home ---------- */
function home(){
  var sale = D.filter(function(x){ return x.nabidka === "prodej"; }).length, rent = D.length - sale;
  app.innerHTML =
  '<section class="hero"><div class="wrap"><div class="hero-box">' +
    '<img class="hero-img" src="img/26.webp" alt="" width="1400" height="933">' +
    '<div class="hero-in">' +
      '<h1>' + T("Bydlení přímo od majitelů, bez provize realitky") + '</h1>' +
      '<p class="hero-sub">' + T("Každý inzerát vložil člověk, který byt nebo dům vlastní. Napíšete mu napřímo a ušetříte statisíce.") + '</p>' +
      searchBox() +
      '<div class="hero-stats"><div><b>' + D.length + '</b><span>' + T("ověřených nabídek") + '</span></div><div><b>' + kc(0) + '</b><span>' + T("provize pro kupující") + '</span></div><div><b>' + CITIES.length + '</b><span>' + T("měst v ČR") + '</span></div></div>' +
    '</div></div></div></section>' +

  '<section class="sec"><div class="wrap"><div class="aud">' +
    '<div class="aud-c aud-own rv"><span class="aud-k">' + T("Pro majitele") + '</span><h3>' + T("Prodejte nebo pronajměte sami a nechte si celou částku") + '</h3><p>' + T("Vložíte inzerát za pár minut, my ho ukážeme tisícům lidí, kteří hledají. Pomůžeme s cenou, smlouvou i výběrem nájemníka.") + '</p>' +
      '<div class="aud-links"><a class="btn btn-line" href="#/majitele#odhad">' + T("Odhad ceny zdarma") + '</a><a class="btn btn-ghost" href="#/majitele">' + T("Jak to funguje") + '</a></div></div>' +
    '<div class="aud-c aud-buy rv"><span class="aud-k">' + T("Pro zájemce") + '</span><h3>' + T("Hledejte bez prostředníka a jednejte rovnou s majitelem") + '</h3><p>' + T("Hypoteční kalkulačka u každého bytu, mapa se všemi nabídkami a upozornění na nové inzeráty ve vaší lokalitě.") + '</p>' +
      '<div class="aud-links"><a class="btn btn-dark" href="#/nabidka?nabidka=prodej">' + T("Chci koupit") + '</a><a class="btn btn-line" href="#/nabidka?nabidka=pronajem">' + T("Chci pronajmout") + '</a></div></div>' +
  '</div></div></section>' +

  '<section class="sec"><div class="wrap"><div class="sec-h"><div><h2>' + T("Nejnovější nabídky") + '</h2><p>' + T("Inzeráty přidané za poslední dny. Uložte si, co se vám líbí, srdíčkem.") + '</p></div>' +
    '<div class="seg" role="tablist"><button class="on" data-home-tab="prodej">' + T("Prodej") + ' (' + sale + ')</button><button data-home-tab="pronajem">' + T("Pronájem") + ' (' + rent + ')</button></div></div>' +
    '<div class="grid" id="home-grid"></div><div class="more"><a class="btn btn-dark" id="home-more" href="#/nabidka?nabidka=prodej">' + T("Zobrazit všechny nabídky") + ' ' + ARROW + '</a></div></div></section>' +

  '<section class="sec"><div class="wrap"><div class="sec-h"><div><h2>' + T("Jak koupit bez realitky") + '</h2><p>' + T("Bez prostředníka to jde rychleji a levněji. Na nic přitom nezůstanete sami.") + '</p></div></div>' +
    '<div class="how">' +
      '<div class="how-c rv"><b>1</b><h3>' + T("Najdete a napíšete") + '</h3><p>' + T("Zprávu dostane přímo majitel. Odpovídá většinou do 24 hodin a prohlídku domluvíte spolu.") + '</p></div>' +
      '<div class="how-c rv"><b>2</b><h3>' + T("Prověříme nemovitost") + '</h3><p>' + T("Zdarma zkontrolujeme katastr, zástavy a exekuce majitele, než podepíšete rezervaci.") + '</p></div>' +
      '<div class="how-c rv"><b>3</b><h3>' + T("Podepíšete bezpečně") + '</h3><p>' + T("Kupní smlouvu připraví advokát a peníze leží v úschově, dokud se nepřepíše vlastnictví.") + '</p></div>' +
    '</div></div></section>' +

  '<section class="sec"><div class="wrap"><div class="sec-h"><div><h2>' + T("Hledat podle města") + '</h2></div></div><div class="cities">' +
    CITIES.map(function(c){ return '<a class="city rv" href="#/nabidka?mesto=' + encodeURIComponent(c.n) + '"><span>' + c.n + '</span><small>' + c.c + '</small></a>'; }).join("") +
  '</div>' +

  '<div class="band rv"><div><h2>' + T("Kolik ušetříte, když nekupujete přes realitku") + '</h2><p>' + T("U bytu za 6 milionů si běžná realitní kancelář řekne o 3 až 5 % z ceny. Ty peníze zaplatíte vy, i když je to schované v ceně bytu.") + '</p></div>' +
    '<div class="cmp"><div class="cmp-r"><span>' + T("Realitní kancelář (4 %)") + '</span><b>' + kc(240000) + '</b></div><div class="cmp-r"><span>' + T("Realitka s nižší provizí (3 %)") + '</span><b>' + kc(180000) + '</b></div><div class="cmp-r us"><span>' + T("StopRK, přímo od majitele") + '</span><b>' + kc(0) + '</b></div></div></div>' +
  '</div></section>';

  bindSearch();
  function fill(kind){
    var list = D.filter(function(x){ return x.nabidka === kind; }).sort(function(a,b){ return a.dni - b.dni || b.id - a.id; }).slice(0, 8);
    $("#home-grid").innerHTML = list.map(card).join("");
    $("#home-more").setAttribute("href", "#/nabidka?nabidka=" + kind);
    tie($("#home-grid")); reveal();
  }
  fill("prodej");
  $$("[data-home-tab]").forEach(function(b){ b.onclick = function(){ $$("[data-home-tab]").forEach(function(o){ o.classList.toggle("on", o === b); }); fill(b.getAttribute("data-home-tab")); }; });
}

function searchBox(){
  return '<form class="search" id="search" autocomplete="off"><div class="s-tabs"><button type="button" class="s-tab on" data-k="prodej">' + T("Koupit") + '</button><button type="button" class="s-tab" data-k="pronajem">' + T("Pronajmout") + '</button></div>' +
    '<div class="s-row">' +
      '<div class="s-f"><label for="s-loc">' + T("Lokalita") + '</label><input id="s-loc" placeholder="' + T("Město nebo čtvrť") + '" aria-autocomplete="list"><div class="sugg" id="sugg"></div></div>' +
      '<div class="s-f"><label for="s-typ">' + T("Typ") + '</label><select id="s-typ"><option value="">' + T("Byt i dům") + '</option><option value="byt">' + T("Byt") + '</option><option value="dum">' + T("Dům") + '</option></select></div>' +
      '<div class="s-f"><label for="s-disp">' + T("Dispozice") + '</label><select id="s-disp"><option value="">' + T("Jakákoli") + '</option><option>1+kk</option><option>2+kk</option><option>2+1</option><option>3+kk</option><option>3+1</option><option>4+kk</option><option>5+1</option></select></div>' +
      '<div class="s-f"><label for="s-max">' + T("Cena do") + '</label><select id="s-max"></select></div>' +
      '<button class="btn btn-a s-go" type="submit">' + T("Hledat") + '</button>' +
    '</div></form>';
}
function maxOpts(kind){
  var v = kind === "prodej" ? [3e6,5e6,7e6,10e6,15e6,25e6] : [12000,18000,25000,35000,60000];
  return '<option value="">' + T("Bez omezení") + '</option>' + v.map(function(n){ return '<option value="' + n + '">' + (kind === "prodej" ? short(n) + NB + T("Kč") : kc(n)) + '</option>'; }).join("");
}
function bindSearch(){
  var f = $("#search"), kind = "prodej", inp = $("#s-loc"), sg = $("#sugg"), hl = -1;
  $("#s-max").innerHTML = maxOpts(kind);
  $$(".s-tab", f).forEach(function(b){ b.onclick = function(){ kind = b.getAttribute("data-k"); $$(".s-tab", f).forEach(function(o){ o.classList.toggle("on", o === b); }); $("#s-max").innerHTML = maxOpts(kind); }; });
  var places = [];
  CITIES.forEach(function(c){ places.push({v:c.n, m:c.n, t:T("město")}); });
  D.forEach(function(x){ if (!places.some(function(p){ return p.v === x.cast; }) && x.cast !== x.mesto) places.push({v:x.cast, m:x.mesto, t:x.mesto}); });
  function norm(s){ return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function show(){
    var q = norm(inp.value.trim()); hl = -1;
    var hits = places.filter(function(p){ return !q || norm(p.v).indexOf(q) > -1; }).slice(0, 6);
    if (!hits.length){ sg.classList.remove("show"); return; }
    sg.innerHTML = hits.map(function(p){ return '<button type="button" data-v="' + esc(p.v) + '" data-m="' + esc(p.m) + '">' + esc(p.v) + '<small>' + esc(p.t) + '</small></button>'; }).join("");
    sg.classList.add("show");
  }
  inp.addEventListener("focus", show); inp.addEventListener("input", show);
  inp.addEventListener("keydown", function(e){
    var bs = $$("button", sg); if (!bs.length || !sg.classList.contains("show")) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); hl = (hl + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length; bs.forEach(function(b, i){ b.classList.toggle("hl", i === hl); }); }
    else if (e.key === "Enter" && hl > -1){ e.preventDefault(); bs[hl].click(); }
    else if (e.key === "Escape") sg.classList.remove("show");
  });
  sg.addEventListener("mousedown", function(e){ e.preventDefault(); });
  sg.addEventListener("click", function(e){ var b = e.target.closest("button"); if (!b) return; inp.value = b.getAttribute("data-v"); inp.setAttribute("data-m", b.getAttribute("data-m")); sg.classList.remove("show"); });
  inp.addEventListener("blur", function(){ setTimeout(function(){ sg.classList.remove("show"); }, 120); });
  f.onsubmit = function(e){
    e.preventDefault();
    var q = {nabidka: kind}, v = inp.value.trim();
    if (v){ var p = places.filter(function(p){ return norm(p.v) === norm(v); })[0] || places.filter(function(p){ return norm(p.v).indexOf(norm(v)) > -1; })[0]; if (p){ q.mesto = p.m; if (p.v !== p.m) q.cast = p.v; } else q.text = v; }
    if ($("#s-typ").value) q.typ = $("#s-typ").value;
    if ($("#s-disp").value) q.disp = $("#s-disp").value;
    if ($("#s-max").value) q.max = $("#s-max").value;
    go(q);
  };
}
function go(q){
  var s = Object.keys(q).filter(function(k){ return q[k] !== "" && q[k] != null; }).map(function(k){ return encodeURIComponent(k) + "=" + encodeURIComponent(q[k]); }).join("&");
  location.hash = "#/nabidka" + (s ? "?" + s : "");
}

/* ---------- results ---------- */
function filterList(q){
  var kind = q.nabidka || "";
  return D.filter(function(x){
    if (kind && x.nabidka !== kind) return false;
    if (q.typ && x.typ !== q.typ) return false;
    if (q.mesto && x.mesto !== q.mesto) return false;
    if (q.cast && x.cast !== q.cast) return false;
    if (q.disp && x.dispozice !== q.disp) return false;
    if (q.max && x.cena > +q.max) return false;
    if (q.text){ var t = (x.mesto + " " + x.cast + " " + x.kraj).toLowerCase(); if (t.indexOf(q.text.toLowerCase()) < 0) return false; }
    return true;
  }).sort(function(a, b){
    if (q.sort === "levne") return a.cena - b.cena;
    if (q.sort === "drahe") return b.cena - a.cena;
    if (q.sort === "m2") return (a.cena/a.plocha) - (b.cena/b.plocha);
    return a.dni - b.dni || b.id - a.id;
  });
}
function results(q, keep){
  var kind = q.nabidka || "prodej"; q.nabidka = kind;
  var list = filterList(q);
  var h = T(kind === "prodej" ? "Na prodej" : "K pronájmu") + (q.typ === "byt" ? T(": byty") : q.typ === "dum" ? T(": domy") : "") + (q.cast ? ", " + q.cast : q.mesto ? ", " + q.mesto : q.text ? ", „" + esc(q.text) + "“" : T(", celá ČR"));
  var cnt = list.length + " " + P(list.length, "nabídka|nabídky|nabídek") + " " + T("přímo od majitelů");
  if (!keep){
    app.innerHTML =
    '<div class="wrap"><div class="res-top"><div><h1 id="res-h"></h1><p id="res-c"></p></div>' +
      '<div class="seg view-sw" id="view-sw"><button class="on" data-v="list">' + T("Seznam") + '</button><button data-v="map">' + T("Mapa") + '</button></div></div>' +
    '<div class="filters"><div class="f-row" id="f-row"></div></div>' +
    '<div class="res" id="res"><div class="list-col"><div class="grid" id="res-grid"></div></div><div class="map-col"><div id="map"></div></div></div></div>';
    $$("#view-sw button").forEach(function(b){ b.onclick = function(){ $$("#view-sw button").forEach(function(o){ o.classList.toggle("on", o === b); }); $("#res").classList.toggle("show-map", b.getAttribute("data-v") === "map"); if (map) setTimeout(function(){ map.invalidateSize(); fit(); }, 30); }; });
    window.scrollTo(0, 0);
  }
  $("#res-h").textContent = h; $("#res-c").textContent = cnt;
  var mo = kind === "prodej" ? [3e6,5e6,7e6,10e6,15e6,25e6] : [12000,18000,25000,35000,60000];
  $("#f-row").innerHTML =
    '<button class="chip' + (kind === "prodej" ? " on" : "") + '" data-set="nabidka=prodej">' + T("Koupě") + '</button><button class="chip' + (kind === "pronajem" ? " on" : "") + '" data-set="nabidka=pronajem">' + T("Pronájem") + '</button><span class="f-sep"></span>' +
    '<button class="chip' + (!q.typ ? " on" : "") + '" data-set="typ=">' + T("Vše") + '</button><button class="chip' + (q.typ === "byt" ? " on" : "") + '" data-set="typ=byt">' + T("Byty") + '</button><button class="chip' + (q.typ === "dum" ? " on" : "") + '" data-set="typ=dum">' + T("Domy") + '</button><span class="f-sep"></span>' +
    '<select class="chip" data-sel="mesto" aria-label="' + T("Město") + '"><option value="">' + T("Celá ČR") + '</option>' + CITIES.map(function(c){ return '<option' + (q.mesto === c.n ? " selected" : "") + '>' + c.n + '</option>'; }).join("") + '</select>' +
    '<select class="chip" data-sel="disp" aria-label="' + T("Dispozice") + '"><option value="">' + T("Dispozice") + '</option>' + ["1+kk","2+kk","2+1","3+kk","3+1","4+kk","5+1"].map(function(d){ return '<option' + (q.disp === d ? " selected" : "") + '>' + d + '</option>'; }).join("") + '</select>' +
    '<select class="chip" data-sel="max" aria-label="' + T("Cena do") + '"><option value="">' + T("Cena do") + '</option>' + mo.map(function(n){ return '<option value="' + n + '"' + (+q.max === n ? " selected" : "") + '>' + T("do {x}", {x: (kind === "prodej" ? short(n) : num(n)) + NB + T("Kč")}) + '</option>'; }).join("") + '</select>' +
    '<div class="f-right"><select class="chip" data-sel="sort" aria-label="' + T("Řazení") + '"><option value="">' + T("Nejnovější") + '</option><option value="levne"' + (q.sort === "levne" ? " selected" : "") + '>' + T("Nejlevnější") + '</option><option value="drahe"' + (q.sort === "drahe" ? " selected" : "") + '>' + T("Nejdražší") + '</option>' + (kind === "prodej" ? '<option value="m2"' + (q.sort === "m2" ? " selected" : "") + '>' + T("Cena za m²") + '</option>' : "") + '</select></div>';
  $$("[data-set]").forEach(function(b){ b.onclick = function(){ var kv = b.getAttribute("data-set").split("="); var n = Object.assign({}, q); n[kv[0]] = kv[1]; if (kv[0] === "nabidka"){ delete n.max; delete n.sort; } if (kv[0] === "mesto") delete n.cast; go(n); }; });
  $$("[data-sel]").forEach(function(s){ s.onchange = function(){ var n = Object.assign({}, q); n[s.getAttribute("data-sel")] = s.value; if (s.getAttribute("data-sel") === "mesto"){ delete n.cast; delete n.text; } go(n); }; });
  var g = $("#res-grid");
  g.innerHTML = list.length ? list.map(card).join("") : '<div class="empty"><h3>' + T("Tady zatím nic není") + '</h3><p>' + T("Zkuste uvolnit filtry nebo hledat v celé ČR. Nové inzeráty přibývají každý den.") + '</p><a class="btn btn-dark" href="#/nabidka?nabidka=' + kind + '">' + T("Zrušit filtry") + '</a></div>';
  tie(app);
  drawMap(list);
  // hovering a card lights its pin
  $$(".card", g).forEach(function(c){
    c.addEventListener("mouseenter", function(){ var p = document.querySelector('.pin[data-id="' + c.getAttribute("data-id") + '"]'); if (p) p.classList.add("on"); });
    c.addEventListener("mouseleave", function(){ var p = document.querySelector('.pin[data-id="' + c.getAttribute("data-id") + '"]'); if (p) p.classList.remove("on"); });
  });
}
var markers = [];
function tiles(m){
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
}
function fit(){
  if (!map) return;
  if (!markers.length){ map.setView([49.8, 15.5], 7); return; }
  var b = L.latLngBounds(markers.map(function(m){ return m.getLatLng(); }));
  map.fitBounds(b, {padding: [50, 50], maxZoom: 13});
}
function drawMap(list){
  if (!window.L) return;
  if (!map){ map = L.map("map", {scrollWheelZoom: false, zoomControl: true, zoomSnap: 0.25}); tiles(map); map.on("focus", function(){ map.scrollWheelZoom.enable(); }); }
  markers.forEach(function(m){ m.remove(); }); markers = [];
  list.forEach(function(x){
    var icon = L.divIcon({className: "", html: '<span class="pin" data-id="' + x.id + '">' + (x.nabidka === "prodej" ? short(x.cena) : num(x.cena)) + '</span>', iconSize: null});
    var mk = L.marker([x.lat, x.lng], {icon: icon, title: title(x)}).addTo(map);
    mk.bindPopup('<a class="pop" href="#/inzerat/' + x.id + '"><img src="' + img(x.foto[0], true) + '" alt=""><div><b>' + priceTxt(x) + '</b><span>' + title(x) + '<br>' + esc(loc(x)) + '</span></div></a>', {closeButton: false, minWidth: 240});
    mk.on("mouseover", function(){ var c = document.querySelector('.card[data-id="' + x.id + '"]'); if (c) c.classList.add("hl"); });
    mk.on("mouseout", function(){ var c = document.querySelector('.card[data-id="' + x.id + '"]'); if (c) c.classList.remove("hl"); });
    markers.push(mk);
  });
  setTimeout(function(){ map.invalidateSize(); fit(); }, 0);
}

/* ---------- detail ---------- */
function detail(id){
  var x = byId(id);
  if (!x){ app.innerHTML = '<div class="wrap"><div class="empty" style="margin-top:40px"><h3>' + T("Inzerát už není k dispozici") + '</h3><p>' + T("Majitel ho nejspíš prodal nebo pronajal.") + '</p><a class="btn btn-dark" href="#/nabidka">' + T("Zpět na nabídky") + '</a></div></div>'; return; }
  var owner = esc(x.jmeno || NAMES[x.id % NAMES.length]), ini = owner.split(" ").map(function(s){ return s[0]; }).join("").slice(0, 2);
  var d = desc(x), sell = x.nabidka === "prodej";
  var similar = D.filter(function(o){ return o.id !== x.id && o.nabidka === x.nabidka && (o.mesto === x.mesto || o.typ === x.typ); }).slice(0, 4);
  var params = [[T("Cena"), priceTxt(x)], [T("Dispozice"), x.dispozice], [T("Užitná plocha"), x.plocha + NB + "m²"]];
  if (x.typ === "dum") params.push([T("Pozemek"), num(x.pozemek) + NB + "m²"]); else params.push([T("Podlaží"), floor(x)]);
  params = params.concat([[T("Stav"), T(x.stav)], [T("Vlastnictví"), T(x.vlastnictvi)], [T("Energetická třída"), x.energie], [T("Vybavení"), vyb(x.vybava).map(cap).join(", ") || "–"], [T("Lokalita"), esc(loc(x))], [T("Číslo inzerátu"), "RV-" + x.id]]);
  var side = sell
    ? '<div class="box calc"><h3>' + T("Kolik budete splácet") + '</h3>' +
        '<div class="rng"><label for="c-own">' + T("Vlastní zdroje") + ' <b id="c-own-v"></b></label><input type="range" id="c-own" min="10" max="60" step="5" value="20"></div>' +
        '<div class="rng"><label for="c-yrs">' + T("Doba splácení") + ' <b id="c-yrs-v"></b></label><input type="range" id="c-yrs" min="10" max="35" step="5" value="30"></div>' +
        '<div class="rng"><label for="c-rate">' + T("Úrok") + ' <b id="c-rate-v"></b></label><input type="range" id="c-rate" min="3" max="7" step="0.1" value="4.6"></div>' +
        '<div class="calc-out"><span>' + T("Měsíční splátka") + '</span><b id="c-out"></b></div><p class="calc-note" id="c-note"></p></div>'
    : '<div class="box"><h3 style="font-size:18px;margin-bottom:14px">' + T("Měsíční náklady") + '</h3><div class="cost"><div><span>' + T("Nájem") + '</span><b>' + kc(x.cena) + '</b></div><div><span>' + T("Zálohy na služby a energie") + '</span><b>' + kc(x.poplatky) + '</b></div><div><span>' + T("Celkem měsíčně") + '</span><span>' + kc(x.cena + x.poplatky) + '</span></div></div><p class="calc-note">' + T("Vratná kauce {k}. Žádná provize realitce.", {k: kc(x.cena * 2)}) + '</p></div>';
  var avg = (PM2[x.mesto]||[80000])[0], rel = (x.cena / x.plocha) / avg - 1;
  var locked = !seeAll(x) && x.foto.length > 1;

  app.innerHTML =
  '<div class="wrap"><nav class="crumbs" aria-label="' + T("Drobečková navigace") + '"><a href="#/">' + T("Úvod") + '</a><span>/</span><a href="#/nabidka?nabidka=' + x.nabidka + '">' + T(sell ? "Prodej" : "Pronájem") + '</a><span>/</span><a href="#/nabidka?nabidka=' + x.nabidka + '&mesto=' + encodeURIComponent(x.mesto) + '">' + x.mesto + '</a></nav>' +
  '<div class="gal' + (locked ? " locked" : "") + '" data-n="' + Math.min(5, x.foto.length) + '">' + x.foto.slice(0, 5).map(function(f, i){
      if (locked && i) return '<a class="g g-lock" href="#/clenstvi" aria-label="' + T("Fotka {n} je jen pro členy", {n: i+1}) + '"><img src="' + img(f, true) + '" alt="" loading="lazy"></a>';
      return '<button class="g" data-lb="' + i + '" aria-label="' + T("Fotka {n}", {n: i+1}) + '"><img src="' + img(f, i > 0) + '" alt="' + esc(title(x)) + ', ' + T("fotka {n}", {n: i+1}) + '"' + (i ? ' loading="lazy"' : "") + '></button>'; }).join("") +
    (locked ? '<div class="gal-lock"><b>' + T("Dalších {n} fotek jen pro členy", {n: x.foto.length - 1}) + '</b><span>' + T("Hlavní fotku vidí každý. Ostatní odemknete členstvím Plus nebo Premium.") + '</span><a class="btn btn-a btn-sm" href="#/clenstvi">' + T("Odemknout od {p} měsíčně", {p: kc(PLANS[1].p)}) + '</a></div>'
      : '<button class="btn btn-line btn-sm gal-all" data-lb="0">' + T("Všech {n} fotek", {n: x.foto.length}) + '</button>') + '</div>' +
  '<div class="det"><div>' +
    '<div class="det-h"><h1>' + title(x) + '</h1><div class="loc">' + esc(loc(x)) + (x.kraj ? ', ' + T(x.kraj) : "") + '</div>' +
      '<div class="det-tags">' + (x.overeno ? '<span class="tag tag-ok">' + T("Ověřený majitel") + '</span>' : "") + '<span class="tag">' + T("Bez provize") + '</span><span class="tag">' + ago(x.dni) + '</span></div></div>' +
    '<div class="facts"><div><small>' + T("Cena") + '</small><b>' + priceTxt(x) + '</b></div><div><small>' + T("Plocha") + '</small><b>' + x.plocha + NB + 'm²</b></div><div><small>' + T(sell ? "Cena za m²" : "Za m² měsíčně") + '</small><b>' + kc(x.cena / x.plocha) + '</b></div><div><small>' + T(x.typ === "dum" ? "Pozemek" : "Patro") + '</small><b>' + (x.typ === "dum" ? num(x.pozemek) + NB + "m²" : floor(x)) + '</b></div></div>' +
    '<h2>' + T("Popis od majitele") + '</h2><div class="desc">' + d.map(function(p){ return "<p>" + p + "</p>"; }).join("") + '</div>' +
    (hasVideo(x) ? '<h2>' + T("Video prohlídka") + '</h2><div class="vid" id="vid"></div>' : "") +
    '<h2>' + T("Parametry") + '</h2><div class="params">' + params.map(function(p){ return '<div><span>' + p[0] + '</span><b>' + p[1] + '</b></div>'; }).join("") + '</div>' +
    '<h2>' + T("Kde to je") + '</h2><div class="dmap-box"><div id="dmap"></div></div>' +
    (sell ? '<h2>' + T("Cena v okolí") + '</h2><p class="desc">' + T(x.typ === "byt" ? "Průměrná nabídková cena bytů v lokalitě {m} je {p}/m²." : "Průměrná nabídková cena domů v lokalitě {m} je {p}/m².", {m: x.mesto, p: kc(avg)}) + " " +
      (Math.abs(rel) < .03 ? T("Tento inzerát je zhruba na průměru.") : T(rel < 0 ? "Tento inzerát je {n} % pod průměrem." : "Tento inzerát je {n} % nad průměrem.", {n: Math.round(Math.abs(rel) * 100)})) + '</p>' : "") +
  '</div>' +
  '<aside class="side"><div class="box"><div class="box-price">' + priceTxt(x) + '</div><div class="box-sub">' + (sell ? T("{p}/m², bez provize", {p: kc(x.cena / x.plocha)}) : T("+ {p} zálohy na služby", {p: kc(x.poplatky)})) + '</div>' +
    '<div class="owner"><div class="ava">' + ini + '</div><div><b>' + owner + '</b><small>' + T("Majitel, odpovídá obvykle do 1 hodiny") + '</small></div></div>' +
    '<form class="form" id="contact"><input class="inp" required placeholder="' + T("Jméno a příjmení") + '" autocomplete="name"><input class="inp" type="email" required placeholder="E-mail" autocomplete="email"><input class="inp" type="tel" placeholder="' + T("Telefon (nepovinné)") + '" autocomplete="tel"><textarea class="inp" required>' + T("Dobrý den, zaujal mě váš inzerát „{t}“. Rád(a) bych se přišel(a) podívat. Kdy by se vám to hodilo?", {t: title(x)}) + '</textarea>' +
      '<fieldset class="ins"><legend>' + T(sell ? "Před koupí si můžete rovnou sjednat" : "Před nastěhováním si můžete rovnou sjednat") + '</legend>' + insPick() + '</fieldset>' +
      '<button class="btn btn-a" type="submit">' + T("Napsat majiteli") + '</button><div class="form-ok" id="contact-ok"></div></form>' +
    '<button class="btn btn-line" style="width:100%;margin-top:10px" data-fav="' + x.id + '" id="det-fav"></button>' + (x.mine ? '<button class="btn btn-line" style="width:100%;margin-top:10px" id="det-del">' + T("Smazat můj inzerát") + '</button>' : "") + '</div>' + side + '</aside></div>' +
  (similar.length ? '<section class="sec"><div class="sec-h"><div><h2>' + T("Podobné nabídky") + '</h2></div></div><div class="grid">' + similar.map(card).join("") + '</div></section>' : "") +
  '</div>' +
  '<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="' + T("Fotky") + '"><img alt=""><button class="lb-x" aria-label="' + T("Zavřít") + '">✕</button><button class="lb-p" aria-label="' + T("Předchozí") + '">‹</button><button class="lb-n" aria-label="' + T("Další") + '">›</button><div class="lb-c"></div></div>';

  function vid(){
    var v = $("#vid"); if (!v) return;
    if (canWatch(x)){ v.innerHTML = '<video controls playsinline preload="none" poster="video/' + x.id + '.jpg" src="video/' + x.id + '.mp4"></video>'; return; }
    v.innerHTML = '<img src="video/' + x.id + '.jpg" alt=""><div class="vid-lock"><span class="vid-play" aria-hidden="true">▶</span><b>' + T("Projděte si byt z gauče") + '</b><span>' + T("Zhruba 20vteřinová video prohlídka všech místností.") + '</span>' +
      '<div class="vid-act"><button class="btn btn-a" id="vid-buy" type="button">' + T("Odemknout za {p}", {p: kc(VIDEO_PRICE)}) + '</button><a class="btn btn-line" href="#/clenstvi">' + T("V ceně Premium") + '</a></div><small>' + T("Jednorázová platba za tento inzerát, bez předplatného.") + '</small></div>';
    $("#vid-buy").onclick = function(){
      var b = store("rv_videos") || []; b.push(x.id); store("rv_videos", b);
      toast(T("Ukázka: video je odemčené, žádná platba neproběhla.")); vid();
    };
  }
  vid();
  function favLbl(){ $("#det-fav").textContent = T(isFav(x.id) ? "Uloženo v oblíbených" : "Uložit do oblíbených"); }
  favLbl(); $("#det-fav").addEventListener("click", function(){ setTimeout(favLbl, 0); });
  $("#contact").onsubmit = function(e){
    e.preventDefault();
    var ins = $$('#contact [name=ins]:checked').map(function(c){ return c.value; });
    $("#contact-ok").textContent = ins.length ? T("Hotovo. V ostrém provozu by zpráva teď odešla majiteli a nabídka na {i} by vám přišla e-mailem, tady jde jen o ukázku.", {i: insTxt(ins)}) : T("Hotovo. V ostrém provozu by zpráva teď odešla majiteli, tady jde jen o ukázku.");
    $("#contact-ok").style.display = "block"; $("#contact .btn").disabled = true;
  };
  if (x.mine) $("#det-del").onclick = function(){
    if (!confirm(T("Opravdu smazat inzerát?"))) return;
    mine = mine.filter(function(o){ return o.id !== x.id; }); store("rv_mine", mine);
    D.splice(D.indexOf(x), 1); toast(T("Inzerát je smazaný")); location.hash = "#/";
  };
  // lightbox
  var lb = $("#lb"), li = 0;
  function lbShow(i){ li = (i + x.foto.length) % x.foto.length; $("img", lb).src = img(x.foto[li]); $(".lb-c", lb).textContent = (li+1) + " / " + x.foto.length; lb.classList.add("show"); document.body.style.overflow = "hidden"; }
  function lbHide(){ lb.classList.remove("show"); document.body.style.overflow = ""; }
  $$("[data-lb]").forEach(function(b){ b.onclick = function(){ lbShow(+b.getAttribute("data-lb")); }; });
  $(".lb-x", lb).onclick = lbHide; $(".lb-p", lb).onclick = function(){ lbShow(li - 1); }; $(".lb-n", lb).onclick = function(){ lbShow(li + 1); };
  lb.onclick = function(e){ if (e.target === lb) lbHide(); };
  document.onkeydown = function(e){ if (!lb.classList.contains("show")) return; if (e.key === "Escape") lbHide(); if (e.key === "ArrowLeft") lbShow(li - 1); if (e.key === "ArrowRight") lbShow(li + 1); };
  var sx = null; lb.addEventListener("touchstart", function(e){ sx = e.touches[0].clientX; }, {passive: true});
  lb.addEventListener("touchend", function(e){ if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) lbShow(li + (dx < 0 ? 1 : -1)); sx = null; });
  // mortgage
  if (sell){
    var calc = function(){
      var own = +$("#c-own").value, yrs = +$("#c-yrs").value, rate = +$("#c-rate").value;
      var loan = x.cena * (1 - own/100), r = rate/100/12, n = yrs*12;
      var pay = loan * r / (1 - Math.pow(1 + r, -n));
      $("#c-own-v").textContent = own + NB + "% (" + short(x.cena * own/100) + NB + T("Kč") + ")";
      $("#c-yrs-v").textContent = yrs + NB + P(yrs, "rok|roky|let"); $("#c-rate-v").textContent = rate.toFixed(1).replace(".", lang === "en" ? "." : ",") + NB + "%";
      $("#c-out").textContent = kc(pay);
      $("#c-note").textContent = T("Úvěr {k}. Orientační výpočet, přesnou nabídku vám spočítá banka.", {k: kc(loan)}) + (own < 20 ? " " + T("Pod 20 % vlastních zdrojů vám banka hypotéku do 36 let věku půjčí, starším jen do 80 %.") : "");
    };
    ["c-own","c-yrs","c-rate"].forEach(function(i){ $("#" + i).addEventListener("input", calc); }); calc();
  }
  if (window.L){
    dmap = L.map("dmap", {scrollWheelZoom: false}).setView([x.lat, x.lng], 14); tiles(dmap);
    L.circle([x.lat, x.lng], {radius: 260, color: "#2340d0", weight: 2, fillColor: "#2340d0", fillOpacity: .12}).addTo(dmap);
  }
}

/* ---------- owners ---------- */
function owners(){
  var opts = Object.keys(PM2).map(function(c){ return "<option>" + c + "</option>"; }).join("");
  var yes = T("Ano"), no = T("Ne");
  app.innerHTML =
  '<div class="wrap"><section class="own-hero"><div><h1>' + T("Prodejte nebo pronajměte bez realitky a nechte si celou částku") + '</h1><p>' + T("Vložíte inzerát, odpovídáte zájemcům a o všem rozhodujete vy. S cenou, smlouvou a ověřením nájemníka vám pomůžeme, když budete chtít.") + '</p>' +
    '<div class="aud-links" id="vlozit"><a class="btn btn-a" href="#/vlozit">' + T("Vložit inzerát") + '</a><a class="btn btn-line" href="#/majitele#odhad">' + T("Nejdřív odhad ceny") + '</a></div></div>' +
    '<div class="own-img rv"><img src="img/19.webp" alt="' + T("Světlý obývací pokoj připravený k focení inzerátu") + '"></div></section>' +

  '<section class="sec" id="odhad"><div class="sec-h"><div><h2>' + T("Kolik dnes stojí vaše nemovitost") + '</h2><p>' + T("Odhad podle průměrných nabídkových cen ve vašem městě. Přesnou cenu spočítá náš odhadce po prohlídce.") + '</p></div></div>' +
    '<div class="est"><div class="est-in">' +
      '<label>' + T("Město") + '<select class="inp" id="e-city">' + opts + '</select></label>' +
      '<div class="est-two"><label>' + T("Typ") + '<select class="inp" id="e-typ"><option value="byt">' + T("Byt") + '</option><option value="dum">' + T("Dům") + '</option></select></label><label>' + T("Plocha v m²") + '<input class="inp" id="e-m2" type="number" min="15" max="500" value="65" inputmode="numeric"></label></div>' +
      '<label>' + T("Stav") + '<select class="inp" id="e-stav"><option value="1.12">' + T("Novostavba") + '</option><option value="1.05">' + T("Po rekonstrukci") + '</option><option value="1" selected>' + T("Dobrý, udržovaný") + '</option><option value="0.86">' + T("Před rekonstrukcí") + '</option></select></label>' +
      '<div class="est-two"><label>' + T("Balkon nebo terasa") + '<select class="inp" id="e-balk"><option value="1.03">' + yes + '</option><option value="1">' + no + '</option></select></label><label>' + T("Parkování") + '<select class="inp" id="e-park"><option value="1">' + no + '</option><option value="1.04">' + yes + '</option></select></label></div>' +
    '</div><div class="est-out"><small>' + T("Odhadovaná prodejní cena") + '</small><div class="big" id="e-out"></div><div class="est-bar"><i id="e-dot"></i></div><small id="e-range"></small><div class="mid" id="e-rent"></div><p>' + T("Prodejem bez realitky ušetříte asi {x} na provizi.", {x: '<b id="e-save"></b>'}) + '</p><a class="btn" href="#/vlozit" id="e-post">' + T("Vložit inzerát s touto cenou") + '</a></div></div></section>' +

  '<section class="sec"><div class="sec-h"><div><h2>' + T("Jak prodej probíhá") + '</h2></div></div><div class="how">' +
    '<div class="how-c rv"><b>1</b><h3>' + T("Vložíte inzerát") + '</h3><p>' + T("Fotky z mobilu stačí, texty vám pomůžeme učesat. Zveřejníme ho do hodiny.") + '</p></div>' +
    '<div class="how-c rv"><b>2</b><h3>' + T("Ukazujete zájemcům") + '</h3><p>' + T("Zprávy chodí do jedné schránky, prohlídky si plánujete sami v kalendáři.") + '</p></div>' +
    '<div class="how-c rv"><b>3</b><h3>' + T("Podepíšete u advokáta") + '</h3><p>' + T("Smlouvu a úschovu peněz zařídí partnerský advokát za pevnou cenu.") + '</p></div></div></section>' +

  '<section class="sec" id="pojisteni"><div class="sec-h"><div><h2>' + T("Pojištění, které vyřešíte předem") + '</h2><p>' + T("Než prodáte, koupíte nebo se nastěhujete, vyberte si pojištění. Nabídku od partnerské pojišťovny dostanete spolu s potvrzením inzerátu nebo prohlídky.") + '</p></div></div>' +
    '<div class="ins ins-big">' + insPick() + '</div><div class="ins-cta"><button class="btn btn-a" id="ins-go">' + T("Chci nabídku pojištění") + '</button></div></section>' +

  '<section class="sec" id="cenik"><div class="sec-h"><div><h2>' + T("Ceník inzerce") + '</h2><p>' + T("Platíte jednou za inzerát. Žádná provize z prodejní ceny.") + ' <a class="lnk" href="#/pozvi">' + T("Pozvěte kamaráda a oba máte 3 měsíce zdarma") + '</a></p></div></div><div class="price">' +
    '<div class="pr rv"><h3>' + T("Základ") + '</h3><div class="p">' + kc(0) + '</div><ul><li>' + T("Inzerát na 30 dní") + '</li><li>' + T("Až 20 fotek") + '</li><li>' + T("Zprávy od zájemců") + '</li></ul><button class="btn btn-line" data-demo>' + T("Vybrat") + '</button></div>' +
    '<div class="pr top rv"><h3>' + T("Komplet") + '</h3><div class="p">' + kc(2490) + ' <small>' + T("jednorázově") + '</small></div><ul><li>' + T("Inzerát do prodeje") + '</li><li>' + T("Profesionální fotky a půdorys") + '</li><li>' + T("Video prohlídka z vašich fotek") + '</li><li>' + T("Zveřejnění na dalších portálech") + '</li><li>' + T("Odhad ceny odhadcem") + '</li></ul><button class="btn btn-a" data-demo>' + T("Vybrat") + '</button></div>' +
    '<div class="pr rv"><h3>' + T("S advokátem") + '</h3><div class="p">' + kc(9900) + ' <small>' + T("jednorázově") + '</small></div><ul><li>' + T("Vše z balíčku Komplet") + '</li><li>' + T("Kupní smlouva a úschova") + '</li><li>' + T("Návrh na vklad do katastru") + '</li></ul><button class="btn btn-line" data-demo>' + T("Vybrat") + '</button></div></div></section>' +

  '<section class="sec"><div class="sec-h"><div><h2>' + T("Časté otázky") + '</h2></div></div><div class="faq">' +
    '<details><summary>' + T("Opravdu to zvládnu bez realitky?") + '</summary><p>' + T("Většina majitelů ano. Nejvíc práce je s fotkami, prohlídkami a smlouvou. Fotky a smlouvu vám zařídíme, prohlídky si plánujete sami a znáte svůj byt nejlépe.") + '</p></details>' +
    '<details><summary>' + T("Jak ověřujete nájemníky?") + '</summary><p>' + T("Zkontrolujeme jejich totožnost a projdeme registry exekucí, insolvencí a dlužníků. Výsledek uvidíte dřív, než podepíšete smlouvu.") + '</p></details>' +
    '<details><summary>' + T("Co když se mi ozve realitní makléř?") + '</summary><p>' + T("Makléři mají v podmínkách zakázáno nabízet služby přes zprávy u inzerátu. Takovou zprávu nám nahlaste jedním kliknutím a účet zablokujeme.") + '</p></details>' +
    '<details><summary>' + T("Kdy platím za inzerát?") + '</summary><p>' + T("Základní inzerát je zdarma. Za balíček platíte až při zveřejnění, jednou a pevnou částku.") + '</p></details>' +
  '</div></section></div>';

  $$("[data-demo]").forEach(function(b){ b.onclick = function(){ toast(T("Toto je ukázka, platba ani registrace tu nejsou.")); }; });
  $("#ins-go").onclick = function(){ var ins = store("rv_ins") || []; toast(ins.length ? T("Ukázka: nabídka na {i} by teď přišla e-mailem.", {i: insTxt(ins)}) : T("Vyberte aspoň jedno pojištění.")); };
  var est = function(){
    var c = $("#e-city").value, m2 = Math.max(15, Math.min(500, +$("#e-m2").value || 0)), t = $("#e-typ").value;
    var base = PM2[c][0] * (t === "dum" && c !== "Praha" ? .82 : 1) * +$("#e-stav").value * +$("#e-balk").value * +$("#e-park").value;
    var v = base * m2, lo = v * .93, hi = v * 1.07;
    $("#e-out").textContent = kc(Math.round(v / 1e4) * 1e4);
    $("#e-range").textContent = T("Rozpětí {a} až {b}", {a: short(lo), b: short(hi) + NB + T("Kč")});
    $("#e-rent").textContent = T("Pronájem asi {k} měsíčně", {k: kc(Math.round(PM2[c][1] * m2 / 100) * 100)});
    $("#e-save").textContent = kc(Math.round(v * .04 / 1000) * 1000);
    var vy = []; if ($("#e-balk").value !== "1") vy.push("balkon"); if ($("#e-park").value !== "1") vy.push("parkování");
    $("#e-post").setAttribute("href", "#/vlozit?mesto=" + encodeURIComponent(c) + "&typ=" + t + "&plocha=" + m2 + "&stav=" + encodeURIComponent(["Novostavba","Po rekonstrukci","Dobrý","Dobrý"][$("#e-stav").selectedIndex]) + "&vybava=" + encodeURIComponent(vy.join(",")) + "&cena=" + Math.round(v / 1e4) * 1e4);
    var pct = Math.max(4, Math.min(96, (base - 40000) / (170000 - 40000) * 100));
    $("#e-dot").style.left = pct + "%";
  };
  ["e-city","e-typ","e-m2","e-stav","e-balk","e-park"].forEach(function(i){ $("#" + i).addEventListener("input", est); $("#" + i).addEventListener("change", est); });
  est();
}

/* ---------- favourites ---------- */
function favPage(){
  var list = D.filter(function(x){ return isFav(x.id); });
  app.innerHTML = '<div class="wrap"><div class="res-top"><div><h1>' + T("Uložené inzeráty") + '</h1><p>' + (list.length ? T("{n} uložených, zůstanou vám v tomto prohlížeči.", {n: list.length}) : T("Zatím nic. Uložte si inzerát srdíčkem.")) + '</p></div></div>' +
    '<div class="grid">' + (list.length ? list.map(card).join("") : '<div class="empty"><h3>' + T("Seznam je prázdný") + '</h3><p>' + T("Když se vám nějaký byt nebo dům zalíbí, klikněte na srdíčko na jeho fotce.") + '</p><a class="btn btn-dark" href="#/nabidka">' + T("Procházet nabídky") + '</a></div>') + '</div></div>';
}

/* ---------- membership ---------- */
function memberPage(){
  var cur = plan();
  app.innerHTML =
  '<div class="wrap"><div class="res-top"><div><h1>' + T("Členství pro ty, kdo hledají bydlení") + '</h1><p>' + T("Hlavní fotku a všechny údaje vidí každý zdarma. Se členstvím uvidíte všechny fotky, dostanete upozornění jako první a v Premium i video prohlídky.") + '</p></div></div>' +
  '<div class="price">' + PLANS.map(function(pl){
    var on = pl.k === cur;
    return '<div class="pr' + (pl.k === "plus" ? " top" : "") + ' rv">' + (pl.k === "plus" ? '<span class="pr-flag">' + T("Nejoblíbenější") + '</span>' : "") + '<h3>' + T(pl.n) + '</h3><div class="p">' + kc(pl.p) + (pl.p ? ' <small>' + T("měsíčně") + '</small>' : "") + '</div>' +
      '<ul>' + pl.f.map(function(f){ return "<li>" + T(f) + "</li>"; }).join("") + '</ul>' +
      (on ? '<button class="btn btn-line" disabled>' + T("Váš současný plán") + '</button>' : '<button class="btn ' + (pl.k === "plus" ? "btn-a" : "btn-line") + '" data-plan="' + pl.k + '">' + (pl.p ? T("Vybrat {n}", {n: T(pl.n)}) : T("Přejít na Zdarma")) + '</button>') + '</div>';
  }).join("") + '</div>' +
  '<p class="pr-note">' + T("Ceny jsou včetně DPH. Předplatné se platí měsíčně a zrušíte ho kdykoli jedním kliknutím, bez výpovědní lhůty a bez poplatku. Před každým obnovením vám pošleme připomínku e-mailem.") + '</p>' +

  '<section class="sec"><div class="sec-h"><div><h2>' + T("Video prohlídka bez členství") + '</h2><p>' + T("Nechcete předplatné? Video prohlídku jednoho inzerátu si odemknete jednorázově za {p}. U inzerátů s videem uvidíte štítek Video prohlídka.", {p: kc(VIDEO_PRICE)}) + '</p></div></div>' +
    '<div class="grid">' + D.filter(hasVideo).map(card).join("") + '</div></section>' +

  '<section class="sec"><div class="sec-h"><div><h2>' + T("Časté otázky") + '</h2></div></div><div class="faq">' +
    '<details><summary>' + T("Platí majitelé za to, že fotky skryjete?") + '</summary><p>' + T("Ne. Majitel vkládá inzerát za stejných podmínek jako dřív a hlavní fotka, cena i popis jsou vidět všem. Členství platí jen ten, kdo hledá a chce víc.") + '</p></details>' +
    '<details><summary>' + T("Jak členství zruším?") + '</summary><p>' + T("Na této stránce kliknete na Přejít na Zdarma. Členství doběhne do konce zaplaceného měsíce a nic dalšího se nestrhne.") + '</p></details>' +
    '<details><summary>' + T("Mohu odstoupit od smlouvy?") + '</summary><p>' + T("Ano, do 14 dnů od zakoupení bez udání důvodu. Pokud jste členství už začali používat, vrátíme poměrnou část ceny.") + '</p></details>' +
  '</div></section></div>';

  $$("[data-plan]").forEach(function(b){ b.onclick = function(){
    var k = b.getAttribute("data-plan"); store("rv_plan", k);
    toast(k === "free" ? T("Přešli jste na plán Zdarma.") : T("Ukázka: plán {n} je aktivní, žádná platba neproběhla.", {n: planName(k)}));
    memberPage(); reveal();
  }; });
}

/* ---------- invite a friend ---------- */
function refCode(){
  var c = store("rv_ref_code");
  if (!c){ c = ""; for (var i = 0; i < 6; i++) c += "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]; store("rv_ref_code", c); }
  return c;
}
function refPage(){
  var link = location.href.split("#")[0] + "#/vlozit?ref=" + refCode();
  var msg = T("Prodávám a pronajímám bez realitky přes StopRK. Přes můj odkaz máš inzerát na 3 měsíce zdarma:") + " " + link;
  var rule = function(t){ return "<li>" + t + "</li>"; };
  app.innerHTML =
  '<div class="wrap"><section class="own-hero"><div><h1>' + T("Pozvěte kamaráda a oba máte 3 měsíce zdarma") + '</h1><p>' + T("Znáte někoho, kdo prodává nebo pronajímá byt či dům? Pošlete mu svůj odkaz. On dostane inzerát na 3 měsíce zdarma a vy si za každého pozvaného prodloužíte svůj inzerát o 3 měsíce zdarma.") + '</p>' +
    '<div class="aud-links"><a class="btn btn-line" href="#/pozvi#pravidla">' + T("Pravidla akce") + '</a></div></div>' +
    '<div class="box ref-box rv"><small>' + T("Váš odkaz pro kamarády") + '</small><div class="ref-link"><input class="inp" id="ref-link" readonly value="' + esc(link) + '" aria-label="' + T("Váš odkaz pro kamarády") + '"><button class="btn btn-a" id="ref-copy" type="button">' + T("Kopírovat") + '</button></div>' +
    '<div class="ref-share">' + (navigator.share ? '<button class="btn btn-dark" id="ref-share" type="button">' + T("Sdílet") + '</button>' : '') +
      '<a class="btn btn-line" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">WhatsApp</a>' +
      '<a class="btn btn-line" href="mailto:?subject=' + encodeURIComponent(T("Inzerát bez realitky na 3 měsíce zdarma")) + '&body=' + encodeURIComponent(msg) + '">' + T("E-mail") + '</a></div>' +
    '<p class="hint">' + T("Odkaz posíláte sami a jen lidem, které znáte. Jejich kontakty od vás nechceme.") + '</p></div></section>' +

  '<section class="sec"><div class="sec-h"><div><h2>' + T("Jak to funguje") + '</h2></div></div><div class="how">' +
    '<div class="how-c rv"><b>1</b><h3>' + T("Pošlete odkaz") + '</h3><p>' + T("Zkopírujte ho nebo sdílejte přes WhatsApp či e-mail. Kolik kamarádů pozvete, je na vás.") + '</p></div>' +
    '<div class="how-c rv"><b>2</b><h3>' + T("Kamarád vloží inzerát") + '</h3><p>' + T("Přes váš odkaz mu základní inzerát poběží 3 měsíce místo 30 dní, a to zdarma.") + '</p></div>' +
    '<div class="how-c rv"><b>3</b><h3>' + T("Vy dostanete 3 měsíce") + '</h3><p>' + T("Jakmile kamarádův inzerát zveřejníme, prodloužíme ten váš o 3 měsíce zdarma.") + '</p></div></div></section>' +

  '<section class="sec" id="pravidla"><div class="sec-h"><div><h2>' + T("Pravidla akce") + '</h2><p>' + T("Akce „Pozvi kamaráda“ platí od 1. 1. 2027 do 30. 6. 2027.") + '</p></div></div><div class="box ref-rules"><ol>' +
    rule(T("Akci pořádá provozovatel portálu StopRK. Zúčastnit se může každá svéprávná fyzická osoba, která na StopRK nabízí vlastní nemovitost.")) +
    rule(T("Pozvaný kamarád musí být na StopRK nový a inzerát musí vložit přes váš odkaz do 30 dnů od prvního otevření odkazu.")) +
    rule(T("Kamarád získá základní inzerát na 3 měsíce místo 30 dní zdarma. Vy získáte prodloužení svého základního inzerátu o 3 měsíce zdarma, jakmile kamarádův inzerát zveřejníme.")) +
    rule(T("Odměnu lze získat nejvýš za 4 pozvané, tedy až 12 měsíců inzerce zdarma. Nedá se vyměnit za peníze ani převést na jiného člověka.")) +
    rule(T("Akce není určena realitním kancelářím a makléřům. Pozvat sám sebe, zakládat falešné účty nebo inzeráty vede ke ztrátě odměny.")) +
    rule(T("Odkaz posílejte jen lidem, které znáte, a ne hromadně. Kontakty pozvaných nesbíráme, k pozvánce zpracujeme jen kód odkazu.")) +
    rule(T("Po skončení 3 měsíců inzerát nezdražujeme ani automaticky neprodlužujeme za poplatek. Rozhodnete se sami, jestli budete pokračovat.")) +
    rule(T("Akci můžeme ukončit nebo změnit, odměny získané do té doby ale zůstávají v platnosti. Dotazy pište na info@stoprk.example.")) +
  '</ol></div></section>' +

  '<section class="sec"><div class="sec-h"><div><h2>' + T("Časté otázky") + '</h2></div></div><div class="faq">' +
    '<details><summary>' + T("Co přesně znamená 3 měsíce zdarma?") + '</summary><p>' + T("Základní inzerát běžně běží 30 dní. Přes pozvánku poběží 90 dní a nic za něj neplatíte. Placené balíčky Komplet a S advokátem do akce nespadají.") + '</p></details>' +
    '<details><summary>' + T("Kolik kamarádů můžu pozvat?") + '</summary><p>' + T("Kolik chcete. Odměnu dostanete za první 4, kteří vloží inzerát.") + '</p></details>' +
    '<details><summary>' + T("Musí kamarád něco platit?") + '</summary><p>' + T("Ne. Za základní inzerát neplatí nic a po 3 měsících se mu nic samo nezpoplatní.") + '</p></details>' +
  '</div></section></div>';

  $("#ref-copy").onclick = function(){
    var inp = $("#ref-link"), ok = function(){ toast(T("Odkaz je zkopírovaný")); };
    if (navigator.clipboard) navigator.clipboard.writeText(inp.value).then(ok, function(){ inp.select(); });
    else { inp.select(); try { document.execCommand("copy"); ok(); } catch(e){} }
  };
  if ($("#ref-share")) $("#ref-share").onclick = function(){ navigator.share({title: "StopRK", text: msg}).catch(function(){}); };
}

/* ---------- post a listing ---------- */
var STAV = ["Novostavba", "Po rekonstrukci", "Velmi dobrý", "Dobrý"];
var VYB = ["balkon", "terasa", "lodžie", "sklep", "parkování", "garáž", "výtah", "zahrada"];
var DISP = {byt: ["1+kk","1+1","2+kk","2+1","3+kk","3+1","4+kk","4+1","5+kk"], dum: ["3+kk","3+1","4+kk","4+1","5+kk","5+1","6+1"]};
function estimate(p){
  var pm = PM2[p.mesto], f = {"Novostavba":1.12,"Po rekonstrukci":1.05,"Velmi dobrý":1.02,"Dobrý":1}[p.stav] || 1;
  if (p.nabidka === "pronajem") return Math.round(pm[1] * p.plocha * f / 100) * 100;
  var has = function(a){ return a.some(function(v){ return p.vybava.indexOf(v) > -1; }); };
  return Math.round(pm[0] * (p.typ === "dum" && p.mesto !== "Praha" ? .82 : 1) * f * (has(["balkon","terasa","lodžie"]) ? 1.03 : 1) * (has(["parkování","garáž"]) ? 1.04 : 1) * p.plocha / 1e4) * 1e4;
}
function shrink(file, done){
  var r = new FileReader();
  r.onload = function(){
    var im = new Image();
    im.onload = function(){
      var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      done(c.toDataURL("image/jpeg", .8));
    };
    im.onerror = function(){ done(null); };
    im.src = r.result;
  };
  r.readAsDataURL(file);
}

function postPage(q){
  var photos = [], stock = null, priceSet = !!q.cena;
  function radios(n, opts, on){ return '<div class="seg" role="radiogroup">' + opts.map(function(o){ return '<label><input type="radio" name="' + n + '" value="' + o[0] + '"' + (o[0] === on ? " checked" : "") + '><span>' + o[1] + '</span></label>'; }).join("") + '</div>'; }
  function sec(n, h, body){ return '<section class="box post-sec"><h2><b>' + n + '</b>' + h + '</h2>' + body + '</section>'; }
  var floors = '<option value="0">' + T("Přízemí") + '</option>'; for (var i = 1; i <= 20; i++) floors += '<option value="' + i + '"' + (i === 2 ? " selected" : "") + '>' + T("{n}. patro", {n: i, n1: i + 1}) + '</option>';
  var vq = (q.vybava || "").split(",");

  /* a visitor who came through someone's invite link keeps the code in this browser */
  if (q.ref && q.ref !== store("rv_ref_code")) store("rv_ref_from", q.ref);
  var invited = !!store("rv_ref_from");
  app.innerHTML = '<div class="wrap"><div class="res-top"><div><h1>' + T("Vložit inzerát") + '</h1><p>' + T("Vyplníte pár údajů, popis vám napíšeme a cenu doporučíme podle okolí. Bez provize.") + '</p></div></div>' +
  (invited ? '<div class="ref-note">' + T("Přišli jste přes pozvánku od kamaráda, váš inzerát poběží 3 měsíce zdarma.") + ' <a href="#/pozvi#pravidla">' + T("Pravidla akce") + '</a></div>' : '') +
  '<form class="post" id="post"><div class="post-main">' +
    sec(1, T("Co nabízíte"), '<div class="post-row">' + radios("nabidka", [["prodej", T("Prodej")], ["pronajem", T("Pronájem")]], q.nabidka === "pronajem" ? "pronajem" : "prodej") + radios("typ", [["byt", T("Byt")], ["dum", T("Dům")]], q.typ === "dum" ? "dum" : "byt") + '</div>') +
    sec(2, T("Kde to je"), '<div class="post-two"><label>' + T("Město") + '<select class="inp" name="mesto">' + Object.keys(PM2).map(function(c){ return '<option' + (c === q.mesto ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></label>' +
      '<label>' + T("Čtvrť") + '<input class="inp" name="cast" list="p-casti" maxlength="40" placeholder="' + T("Třeba Vinohrady") + '"><datalist id="p-casti"></datalist></label></div><p class="hint">' + T("Přesnou adresu nezveřejňujeme, zájemci uvidí jen čtvrť.") + '</p>') +
    sec(3, T("Parametry"), '<div class="post-two"><label>' + T("Dispozice") + '<select class="inp" name="dispozice"></select></label>' +
      '<label>' + T("Užitná plocha (m²)") + '<input class="inp" name="plocha" type="number" min="15" max="1000" required inputmode="numeric" value="' + (+q.plocha || 60) + '"></label>' +
      '<label data-only="byt">' + T("Patro") + '<select class="inp" name="patro">' + floors + '</select></label>' +
      '<label data-only="dum">' + T("Pozemek (m²)") + '<input class="inp" name="pozemek" type="number" min="50" max="100000" inputmode="numeric" placeholder="650"></label>' +
      '<label>' + T("Stav") + '<select class="inp" name="stav">' + STAV.map(function(s){ return '<option value="' + s + '"' + (s === (q.stav || "Dobrý") ? " selected" : "") + '>' + T(s) + '</option>'; }).join("") + '</select></label></div>' +
      '<div class="lbl">' + T("Vybavení") + '</div><div class="post-chips">' + VYB.map(function(v){ return '<label class="chip"><input type="checkbox" name="vybava" value="' + v + '"' + (vq.indexOf(v) > -1 ? " checked" : "") + '>' + cap(T(v)) + '</label>'; }).join("") + '</div>') +
    sec(4, T("Cena"), '<label><span id="p-cena-l"></span><input class="inp" name="cena" type="number" min="1000" required inputmode="numeric"' + (q.cena ? ' value="' + +q.cena + '"' : "") + '></label><div class="post-est" id="p-est"></div>') +
    sec(5, T("Fotky"), '<label class="post-drop"><input type="file" accept="image/*" multiple id="p-file"><b>' + T("Přidat fotky") + '</b><small>' + T("Až 6 fotek z mobilu, první bude hlavní. Bez fotek použijeme ilustrační.") + '</small></label><div class="post-thumbs" id="p-thumbs"></div>') +
    sec(6, T("Popis"), '<div class="post-ai"><button type="button" class="btn btn-soft btn-sm" id="p-ai">' + SPARK + T("Napsat popis za mě") + '</button><small>' + T("Sestavíme ho z údajů výše, pak ho můžete upravit.") + '</small></div><textarea class="inp" name="popis" rows="7" maxlength="3000" placeholder="' + T("Pár vět o tom, co je na bydlení nejlepší. Nebo nechte prázdné a popis napíšeme za vás.") + '"></textarea>') +
    sec(7, T("Kontakt"), '<div class="post-two"><label>' + T("Jméno, které uvidí zájemci") + '<input class="inp" name="jmeno" required maxlength="40" placeholder="Jana N."></label><label>E-mail<input class="inp" name="email" type="email" required autocomplete="email"></label><label>' + T("Telefon (nepovinné)") + '<input class="inp" name="tel" type="tel" autocomplete="tel"></label></div>') +
    sec(8, T("Pojištění"), '<p class="hint" id="p-ins-h"></p><div class="ins">' + insPick() + '</div>') +
  '</div><aside class="post-side"><div class="box"><div class="lbl">' + T("Náhled inzerátu") + '</div><div id="p-prev"></div>' +
    '<button class="btn btn-a" type="submit">' + T("Zveřejnit inzerát") + '</button><p class="calc-note">' + T("Ukázka: inzerát se uloží jen ve vašem prohlížeči.") + '</p></div></aside></form></div>';

  var f = $("#post");
  function val(){
    var g = function(n){ return f.elements[n].value; };
    var p = {nabidka: g("nabidka"), typ: g("typ"), mesto: g("mesto"), cast: cap(g("cast").trim()) || g("mesto"), dispozice: g("dispozice"), plocha: +g("plocha") || 0,
      patro: +g("patro"), pozemek: +g("pozemek") || 0, stav: g("stav"), vybava: $$("[name=vybava]:checked", f).map(function(c){ return c.value; }), cena: +g("cena") || 0, popis: g("popis").trim(), jmeno: g("jmeno").trim()};
    if (!stock || stock.typ !== p.typ){ var t = D.filter(function(x){ return x.typ === p.typ && !x.mine; }); stock = {typ: p.typ, foto: t[Math.floor(Math.random() * t.length)].foto.slice()}; }
    return p;
  }
  function make(p, id){
    var same = D.filter(function(x){ return x.mesto === p.mesto && !x.mine; }), lat = 0, lng = 0;
    same.forEach(function(x){ lat += x.lat; lng += x.lng; });
    return {id: id || 0, typ: p.typ, nabidka: p.nabidka, dispozice: p.dispozice, plocha: p.plocha, cena: p.cena, poplatky: p.nabidka === "pronajem" ? Math.round(p.plocha * 45 / 100) * 100 : null,
      mesto: p.mesto, cast: p.cast, kraj: same.length ? same[0].kraj : "", lat: same.length ? lat / same.length + (Math.random() - .5) * .02 : 49.8, lng: same.length ? lng / same.length + (Math.random() - .5) * .03 : 15.5,
      stav: p.stav, energie: "C", patro: p.typ === "byt" ? p.patro : null, pozemek: p.typ === "dum" ? p.pozemek : null, vybava: p.vybava, foto: photos.length ? photos.slice() : stock.foto,
      dni: 0, vlastnictvi: "Osobní", overeno: false, popis: p.popis, jmeno: p.jmeno, mine: true, t: Date.now()};
  }
  function update(e){
    var p = val(), rent = p.nabidka === "pronajem", name = e && e.target.name;
    $$("[data-only]", f).forEach(function(l){ l.hidden = l.getAttribute("data-only") !== p.typ; });
    f.elements.pozemek.required = p.typ === "dum";
    if (!e || name === "typ"){
      var cur = p.dispozice || q.disp || "2+kk";
      f.elements.dispozice.innerHTML = DISP[p.typ].map(function(d){ return "<option" + (d === cur ? " selected" : "") + ">" + d + "</option>"; }).join("");
      p.dispozice = f.elements.dispozice.value;
    }
    if (!e || name === "mesto"){
      var parts = []; D.forEach(function(x){ if (x.mesto === p.mesto && x.cast !== x.mesto && parts.indexOf(x.cast) < 0) parts.push(x.cast); });
      $("#p-casti").innerHTML = parts.map(function(c){ return '<option value="' + esc(c) + '">'; }).join("");
    }
    if (name === "cena") priceSet = true;
    var est = p.plocha >= 15 ? estimate(p) : 0;
    if (!priceSet && est){ f.elements.cena.value = est; p.cena = est; }
    $("#p-cena-l").textContent = T(rent ? "Měsíční nájem (Kč)" : "Prodejní cena (Kč)");
    var r = est && p.cena ? p.cena / est - 1 : 0;
    $("#p-est").innerHTML = est ? SPARK + '<div>' + T("Podle cen v okolí doporučujeme {x}.", {x: "<b>" + (rent ? T("{k} měsíčně", {k: kc(est)}) : short(est) + NB + T("Kč")) + "</b>"}) +
      (priceSet && Math.abs(est - p.cena) > 1000 ? ' <button type="button" class="link" id="p-use">' + T("Použít") + '</button>' : "") +
      (Math.abs(r) > .2 ? '<small class="warn">' + T(r > 0 ? "Vaše cena je asi o {n} % vyšší, zájemců může být méně." : "Vaše cena je asi o {n} % nižší, ozve se nejspíš hodně lidí rychle.", {n: Math.round(Math.abs(r) * 100)}) + '</small>' : "") + '</div>' : "";
    $("#p-ins-h").textContent = T(rent ? "Chcete si k pronájmu rovnou sjednat pojištění? Nabídku pošleme spolu s potvrzením inzerátu." : "Chcete si k prodeji rovnou sjednat pojištění? Nabídku pošleme spolu s potvrzením inzerátu.");
    var x = make(p);
    if (!x.jmeno) x.jmeno = T("Majitel");
    $("#p-prev").innerHTML = card(x).replace("card rv", "card");
    tie($("#p-prev")); tie($("#p-est"));
  }
  function thumbs(){
    $("#p-thumbs").innerHTML = photos.map(function(s, i){ return '<div class="post-th"><img src="' + s + '" alt="' + T("Fotka {n}", {n: i+1}) + '"><button type="button" data-rm="' + i + '" aria-label="' + T("Odebrat fotku {n}", {n: i+1}) + '">✕</button>' + (i ? "" : "<span>" + T("Hlavní") + "</span>") + '</div>'; }).join("");
    update();
  }
  f.addEventListener("input", update); f.addEventListener("change", update);
  f.addEventListener("click", function(e){
    if (e.target.id === "p-use"){ priceSet = false; update(); }
    var rm = e.target.closest("[data-rm]"); if (rm){ photos.splice(+rm.getAttribute("data-rm"), 1); thumbs(); }
  });
  $("#p-file").addEventListener("change", function(){
    var files = Array.prototype.slice.call(this.files, 0, 6 - photos.length), left = files.length;
    if (this.files.length > files.length) toast(T("Vejde se maximálně 6 fotek."));
    files.forEach(function(fl){ shrink(fl, function(s){ if (s) photos.push(s); if (!--left) thumbs(); }); });
    this.value = "";
  });
  $("#p-ai").onclick = function(){
    var ta = f.elements.popis;
    if (ta.value.trim() && !confirm(T("Přepsat váš text novým popisem?"))) return;
    ta.value = compose(val()); ta.focus(); toast(T("Popis je hotový, klidně ho upravte."));
  };
  f.onsubmit = function(e){
    e.preventDefault();
    if (!f.reportValidity()) return;
    var x = make(val(), 9e6 + Date.now() % 1e6);
    x.pojisteni = $$("[name=ins]:checked", f).map(function(c){ return c.value; });
    mine.push(x);
    try { localStorage.setItem("rv_mine", JSON.stringify(mine)); }
    catch(err){ x.foto = stock.foto; store("rv_mine", mine); toast(T("Fotky se do prohlížeče nevešly, použili jsme ilustrační.")); }
    D.unshift(x);
    location.hash = "#/inzerat/" + x.id;
    setTimeout(function(){ toast(x.pojisteni.length ? T("Inzerát je zveřejněný, nabídka na {i} přijde e-mailem", {i: insTxt(x.pojisteni)}) : T("Inzerát je zveřejněný")); }, 300);
  };
  update();
}

/* ---------- assistant ---------- */
var bot = (function(){
  var box, fab, log, chipsEl, input, cur = [], queue = [], busy = false, started = false, gen = 0;
  var CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4.2A2.5 2.5 0 0 1 4 13.5z"/></svg>';
  function MAIN(){ return [{t: T("Vložit inzerát"), href: "#/vlozit"}, T("Hledám bydlení"), T("Odhad ceny"), T("Pojištění")]; }
  /* city stems in Czech, English and Ukrainian, matched against normalised input */
  var STEMS = {"Praha":["prah","praz","prague","праг","праз"],"Brno":["brn","брн"],"Liberec":["liber","ліберец","ліберц","либерец"],"Plzeň":["plz","pilsen","пльзен"],"Ostrava":["ostrav","острав"],"Olomouc":["olomou","оломоуц"],"Hradec Králové":["hradec","hradci","градец","градц"],"České Budějovice":["budejovic","будейовіц","будеиовиц"],"Pardubice":["pardub","пардубі"],"Jablonec nad Nisou":["jablon","яблон"],"Zlín":["zlin","злін"],"Ústí nad Labem":["usti","усті"]};
  function nrm(s){ return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim(); }
  function city(t){ t = nrm(t); for (var c in STEMS) if (STEMS[c].some(function(s){ return t.indexOf(nrm(s)) > -1; })) return c; return null; }
  function money(t, rent){
    var m = nrm(t).replace(/(\d)[ .,](?=\d{3}(\D|$))/g, "$1").replace(",", ".").match(/(\d+(?:\.\d+)?)\s*(mil|m(?![a-z²2])|tis|k(?![a-z])|млн|тис)?/);
    if (!m) return NaN;
    var n = parseFloat(m[1]), u = m[2] || "";
    if (/^(m|млн)/.test(u)) n *= 1e6; else if (/^(t|k|тис)/.test(u)) n *= 1e3;
    else if (n < 1000) n *= rent ? 1e3 : 1e6;
    return Math.round(n);
  }

  function build(){
    fab = document.createElement("button");
    fab.className = "ai-fab"; fab.type = "button"; fab.setAttribute("aria-controls", "ai"); fab.setAttribute("aria-expanded", "false");
    box = document.createElement("section");
    box.className = "ai"; box.id = "ai"; box.setAttribute("role", "dialog");
    document.body.appendChild(box); document.body.appendChild(fab);
    fab.onclick = function(){ box.classList.contains("open") ? close() : open(); };
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && box.classList.contains("open")) close(); });
    render();
  }
  /* (re)draws the panel in the current language and starts a fresh conversation */
  function render(){
    gen++; queue = []; busy = false; started = false;
    fab.innerHTML = CHAT + "<span>" + T("Asistent") + "</span>";
    box.setAttribute("aria-label", T("Asistent StopRK"));
    box.innerHTML = '<header class="ai-h"><span class="ai-ava">' + SPARK + '</span><div><b>' + T("Asistent StopRK") + '</b><small>' + T("Najde bydlení, poradí s inzerátem") + '</small></div><button class="ai-x" type="button" aria-label="' + T("Zavřít asistenta") + '">✕</button></header>' +
      '<div class="ai-log" aria-live="polite"></div><div class="ai-chips"></div>' +
      '<form class="ai-f"><input class="ai-in" placeholder="' + T("Napište zprávu…") + '" autocomplete="off" enterkeyhint="send" aria-label="' + T("Zpráva pro asistenta") + '"><button class="ai-send" type="submit" aria-label="' + T("Odeslat") + '">' + ARROW + '</button></form>';
    log = $(".ai-log", box); chipsEl = $(".ai-chips", box); input = $(".ai-in", box);
    $(".ai-x", box).onclick = close;
    $(".ai-f", box).onsubmit = function(e){ e.preventDefault(); var t = input.value.trim(); if (t && !busy){ input.value = ""; send(t); } };
    chipsEl.onclick = function(e){
      var b = e.target.closest("[data-c]"); if (!b) return;
      var c = cur[+b.getAttribute("data-c")];
      if (c.href){ go(c.href); return; }
      send(c.t);
    };
    if (box.classList.contains("open")) greet();
  }
  function greet(){ started = true; say(T("Dobrý den, jsem asistent StopRK. Najdu vám byt nebo dům, odhadnu cenu a poradím s inzerátem, provizí nebo pojištěním. S čím začneme?"), MAIN()); }
  function go(href){ location.hash = href; if (matchMedia("(max-width:640px)").matches) close(); }
  function open(){
    box.classList.add("open"); document.body.classList.add("ai-on"); fab.setAttribute("aria-expanded", "true");
    if (!started) greet();
    if (matchMedia("(hover:hover)").matches) setTimeout(function(){ input.focus({preventScroll: true}); }, 220);
  }
  function close(){ box.classList.remove("open"); document.body.classList.remove("ai-on"); fab.setAttribute("aria-expanded", "false"); }
  function add(cls, html){
    var m = document.createElement("div"); m.className = "ai-m " + cls; m.innerHTML = html;
    log.appendChild(m); tie(m); log.scrollTop = log.scrollHeight; return m;
  }
  function say(html, chips){ queue.push([html, chips]); if (!busy) next(); }
  function next(){
    var m = queue.shift(), g = gen; if (!m){ busy = false; return; }
    busy = true;
    var t = add("bot ai-typing", "<i></i><i></i><i></i>");
    setTimeout(function(){ if (g !== gen) return; t.remove(); add("bot", m[0]); if (m[1]) setChips(m[1]); next(); }, Math.min(1100, 350 + m[0].length * 3));
  }
  function setChips(list){
    cur = list.map(function(c){ return typeof c === "string" ? {t: c} : c; });
    chipsEl.innerHTML = cur.map(function(c, i){ return '<button type="button" class="ai-c' + (c.href ? " go" : "") + '" data-c="' + i + '">' + esc(c.t) + '</button>'; }).join("");
    log.scrollTop = log.scrollHeight;
  }
  function send(text){
    if (busy) return;
    setChips([]); add("me", esc(text)); answer(text);
  }

  function answer(text){
    var t = nrm(text), c = city(t), M = MAIN();
    var post = {t: T("Vložit inzerát"), href: "#/vlozit"};
    var m2 = t.match(/(\d+)\s*(m2|m²|м2|м²|metr|sqm|кв)/) || t.match(/(\d+)\s*m(?![a-z])/);
    if (/^(ahoj|dobry den|cau|zdravim|nazdar|hello|hi|hey|good (morning|afternoon)|привіт|добрии день|вітаю|здравствуите)/.test(t) && t.length < 24) return say(T("Dobrý den! S čím vám můžu pomoct?"), M);
    if (/diky|dekuji|dik(?![a-z])|thank|дякую|спасибі|спасибо/.test(t)) return say(T("Rádo se stalo. Kdyby bylo potřeba ještě něco, jsem tady."), M);
    if (/vloz|inzer.*(podat|pridat)|(podat|pridat).*inzer|zverejn|chci (prodat|pronajmout(?! si))|prodam|prodavam|pronajmu|pronajimam|post (an? )?(ad|listing)|list my|sell my|rent out|place an ad|продат|продаю|розмістит|подати оголош|здати|здам/.test(t)){
      go("#/vlozit");
      return say(T("Otevřel jsem formulář pro vložení inzerátu. Cenu vám v něm doporučíme podle okolí a popis za vás napíše tlačítko „Napsat popis za mě“."), [{t: T("Otevřít formulář"), href: "#/vlozit"}]);
    }
    if (/pojist|zvir|pes(?![a-z])|psa(?![a-z])|kock|mazl|insur|pet(?![a-z])|pets|dog|cat(?![a-z])|страх|тварин|собак|кіт|кот/.test(t))
      return say(T("Před prodejem, koupí i nastěhováním si u nás můžete vybrat:") + "<p><b>" + T(INS[0].n) + "</b>: " + T(INS[0].d) + "</p><p><b>" + T(INS[1].n) + "</b>: " + T(INS[1].d) + "</p>" + T("Zvolit je můžete při vkládání inzerátu, u každého inzerátu ve zprávě majiteli, nebo na stránce pro majitele."),
        [{t: T("Vybrat pojištění"), href: "#/majitele#pojisteni"}, post]);
    if (/odhad|kolik (stoji|je|by)|hodnot|za kolik|how much|worth|valu|estimat|скільки|оцін|вартіст|вартує|коштує/.test(t) && !/inzer/.test(t)){
      if (c && m2){
        var dum = /(^|[^a-z])(dum|domu|house)|будин/.test(t), n = +m2[1], v = PM2[c][0] * (dum && c !== "Praha" ? .82 : 1) * n;
        return say(T(dum ? "Dům o {n} m² ({c}) se nabízí zhruba za {p}, pronájem asi za {r} měsíčně. Přesnější odhad podle stavu a vybavení spočítá kalkulačka." : "Byt o {n} m² ({c}) se nabízí zhruba za {p}, pronájem asi za {r} měsíčně. Přesnější odhad podle stavu a vybavení spočítá kalkulačka.", {n: n, c: c, p: "<b>" + short(v) + NB + T("Kč") + "</b>", r: kc(Math.round(PM2[c][1] * n / 100) * 100)}),
          [{t: T("Otevřít kalkulačku"), href: "#/majitele#odhad"}, {t: T("Vložit inzerát"), href: "#/vlozit?mesto=" + encodeURIComponent(c) + "&typ=" + (dum ? "dum" : "byt") + "&plocha=" + n}]);
      }
      return say(T("Napište mi město a plochu, třeba „byt 65 m² v Plzni“, a řeknu vám orientační cenu. Nebo zkuste podrobnou kalkulačku."), [{t: T("Otevřít kalkulačku"), href: "#/majitele#odhad"}]);
    }
    if (/clenstv|predplat|premium|membership|subscri|членств|підписк|fotk.*skryt|video/.test(t)) return say(T("Hlavní fotku vidí každý zdarma. Členství Plus za {a} měsíčně odemkne všechny fotky, Premium za {b} i video prohlídky. Video jednoho inzerátu odemknete i jednorázově za {c}.", {a: kc(149), b: kc(349), c: kc(VIDEO_PRICE)}), [{t: T("Ceník členství"), href: "#/clenstvi"}]);
    if (/proviz|cenik|kolik stoji inzer|poplat|zdarma|zaplat|fee|commission|pricing|cost to|free|комісі|ціна оголош|безкоштов|скільки кошту/.test(t)) return say(T("Základní inzerát je zdarma na 30 dní. Balíček Komplet s profi fotkami stojí {a}, s advokátem a úschovou {b}. Žádnou provizi z ceny neplatíte.", {a: kc(2490), b: kc(9900)}), [{t: T("Ceník"), href: "#/majitele#cenik"}, post]);
    if (/hypo|splat|uver|mortgage|loan|іпотек|кредит/.test(t)) return say(T("U každého bytu na prodej je hypoteční kalkulačka. Nastavíte vlastní zdroje, dobu splácení a úrok a hned uvidíte měsíční splátku."), [T("Hledám bydlení")]);
    if (/makler|realitk|(^|[^a-z])rk(?![a-z])|agent|broker|рієлтор|ріелтор|риелтор|маклер/.test(t)) return say(T("Makléři mají u nás zakázáno nabízet služby přes zprávy u inzerátu. Když se vám nějaký ozve, nahlaste to jedním kliknutím a účet zablokujeme."), M);
    if (/najemnik|overen|exeku|insolv|tenant|screen|орендар|перевір/.test(t)) return say(T("Nájemníky prověříme: totožnost, registr exekucí, insolvencí a dlužníků. Výsledek uvidíte dřív, než podepíšete smlouvu."), M);
    if (/smlouv|advokat|uschov|katastr|vklad|contract|lawyer|escrow|договір|юрист|адвокат/.test(t)) return say(T("Kupní smlouvu, úschovu peněz a návrh na vklad do katastru zařídí partnerský advokát v balíčku S advokátem za {p}.", {p: kc(9900)}), [{t: T("Ceník"), href: "#/majitele#cenik"}]);
    if (/kontakt|telefon|e-?mail|podpor|clovek|operator|contact|phone|support|human|контакт|підтрим|людин/.test(t)) return say(T("Jsme tu Po–Pá 8:00–17:00 na info@stoprk.example."), M);
    if (c || /hled|koupi|najit|shan|bydlen|(^|[^a-z])(byt|dum|domy)|pronaj|podnaj|\d\s*\+\s*(kk|\d)|look|search|find|buy|rent|flat|apartment|house|home|шука|купит|квартир|будин|оренд|житл/.test(t)){
      var q = {nabidka: /pronaj|najem|podnaj|rent|оренд|винайм/.test(t) ? "pronajem" : "prodej"};
      if (c) q.mesto = c;
      if (/(^|[^a-z])(dum|domy|domu|domek|domecek|house)|будин/.test(t)) q.typ = "dum"; else if (/(^|[^a-z])byt|flat|apartment|квартир/.test(t)) q.typ = "byt";
      var d = t.replace(/\s/g, "").match(/(\d)\+(kk|\d)/); if (d) q.disp = d[1] + "+" + d[2];
      var mx = t.match(/(do|under|up to|max|до)\s*(\d[\d\s.,]*\s*(mil|tis|k(?![a-z])|млн|тис)?)/); if (mx){ var n2 = money(mx[2], q.nabidka === "pronajem"); if (n2) q.max = n2; }
      if (!c && !q.typ && !q.disp && !q.max) return say(T("Co hledáte? Napište třeba „2+kk v Brně do 6 mil.“, nebo „pronájem domu v Plzni“."));
      var res = filterList(q), href = "#/nabidka?" + Object.keys(q).map(function(k){ return k + "=" + encodeURIComponent(q[k]); }).join("&");
      if (!res.length) return say(T("Na tohle teď nic nemáme. Zkuste uvolnit cenu nebo dispozici, nové inzeráty přibývají každý den."), [{t: T("Zobrazit podobné"), href: "#/nabidka?nabidka=" + q.nabidka + (c ? "&mesto=" + encodeURIComponent(c) : "")}]);
      return say(T("Našel jsem {n} {w}. Tady jsou nejnovější:", {n: res.length, w: P(res.length, "nabídku|nabídky|nabídek")}) + '<div class="ai-res">' +
        res.slice(0, 3).map(function(x){ return '<a href="#/inzerat/' + x.id + '"><b>' + priceTxt(x) + '</b><span>' + title(x) + ", " + esc(loc(x)) + '</span></a>'; }).join("") + "</div>",
        [{t: T("Zobrazit všech {n}", {n: res.length}), href: href}]);
    }
    say(T("Tomu úplně nerozumím. Umím najít bydlení, odhadnout cenu a poradit s inzerátem, pojištěním, provizí nebo smlouvou."), M);
  }

  build();
  return {render: render};
})();

/* ---------- language switch ---------- */
var STATIC = $$("[data-t]"), STATIC_A = $$("[data-ta]");
function applyLang(){
  document.documentElement.lang = lang;
  var S = window.I18N_STATIC || {}, k = lang === "cs" ? 0 : lang === "en" ? 1 : 2;
  STATIC.forEach(function(el){ var e = S[el.getAttribute("data-t")]; if (e) el.innerHTML = e[k]; });
  STATIC_A.forEach(function(el){ el.getAttribute("data-ta").split(",").forEach(function(p){ var a = p.split(":"), e = S[a[1]]; if (e) el.setAttribute(a[0], e[k]); }); });
  if (S.docTitle) document.title = S.docTitle[k];
  var md = $('meta[name="description"]'); if (md && S.docDesc) md.setAttribute("content", S.docDesc[k]);
  $(".lang-cur").textContent = LANGS[lang][0];
  $$(".lang-m [data-lang]").forEach(function(b){ b.setAttribute("aria-checked", b.getAttribute("data-lang") === lang); });
  tie(document.querySelector(".top")); tie(document.querySelector(".foot"));
}
function setLang(l){
  if (!LANGS[l] || l === lang) return;
  lang = l; store("rv_lang", l);
  applyLang(); bot.render(); route(true);
}
var langBtn = $(".lang-b"), langBox = $(".lang");
function langMenu(open){ langBox.classList.toggle("open", open); langBtn.setAttribute("aria-expanded", open); }
langBtn.addEventListener("click", function(e){ e.stopPropagation(); langMenu(!langBox.classList.contains("open")); });
$(".lang-m").addEventListener("click", function(e){ var b = e.target.closest("[data-lang]"); if (!b) return; langMenu(false); setLang(b.getAttribute("data-lang")); langBtn.focus(); });
document.addEventListener("click", function(e){ if (!e.target.closest(".lang")) langMenu(false); });
document.addEventListener("keydown", function(e){ if (e.key === "Escape" && langBox.classList.contains("open")){ langMenu(false); langBtn.focus(); } });

/* ---------- global events ---------- */
document.addEventListener("change", function(e){
  if (e.target.name !== "ins") return;
  store("rv_ins", $$("[name=ins]:checked", e.target.closest(".ins")).map(function(c){ return c.value; }));
});
document.addEventListener("click", function(e){
  var f = e.target.closest("[data-fav]");
  if (f){
    e.preventDefault(); e.stopPropagation();
    var id = +f.getAttribute("data-fav"), i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else favs.push(id);
    store("rv_favs", favs); updFavCount();
    $$('[data-fav="' + id + '"]').forEach(function(b){ b.classList.toggle("on", isFav(id)); b.setAttribute("aria-pressed", isFav(id)); });
    toast(T(isFav(id) ? "Uloženo do oblíbených" : "Odebráno z oblíbených"));
  }
});
$(".burger").addEventListener("click", function(){ var o = document.body.classList.toggle("menu-open"); this.setAttribute("aria-expanded", o); });

updFavCount();
applyLang();
route();
})();
