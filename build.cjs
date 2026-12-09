const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const dir = __dirname;
const target = path.join(dir, 'publish');
const legacy = process.argv[2] || dir;
const upgrades = JSON.parse(fs.readFileSync(path.join(dir,'recipe-upgrades.json'),'utf8'));
const affiliateLinks = JSON.parse(fs.readFileSync(path.join(dir,'affiliate-links.json'),'utf8'));
const records = JSON.parse(fs.readFileSync(path.join(dir,'recipe-data.json'), 'utf8'));
const base = 'https://goonx9.github.io/good-healthy-fix/';
const pinBase = 'https://www.pinterest.com/pin/';
const pinterest = 'https://www.pinterest.com/healthyfitfix/';
const by = 'The Weekend Made Easy';
const categories = ['Chicken','Wraps & tacos','Sandwiches & bread','Pasta','Bowls & salads','Soups & mains','Sides & snacks','Breakfast','Baking & sweets','Drinks','Seasonal'];
const photoCredit = {
  'smoky-chicken-wraps': ['Robert Loescher','Chicken_Taco_Wraps.jpg','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
  'lemon-chicken-rice-bowl': ['JaswanthKS','Chicken_Rice_Bowl.jpg','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
  'garlic-chicken-alfredo': ['Audrey Freemy','Chicken_Alfredo_Pasta.jpg','CC0','https://creativecommons.org/publicdomain/zero/1.0/']
};
const legacyCards = [
  ['smoky-chicken-wraps','Wraps & tacos','Pat the lettuce and cabbage dry before filling the tortillas.'],
  ['lemon-chicken-rice-bowl','Bowls & salads','Cut the cucumber and carrot while the rice cooks and keep them cool until serving.'],
  ['garlic-chicken-alfredo','Pasta','Stir in finely grated Parmesan off the heat to keep the sauce smooth.']
].map(([slug,category,note]) => {
  const old = fs.readFileSync(path.join(legacy,slug+'.html'),'utf8');
  const schema = JSON.parse(old.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]);
  return {slug, category, note, title:schema.name, description:schema.description, image:schema.image[0], pins:[],
    written:{time:Number(schema.totalTime.replace(/\D/g,'')),serves:schema.recipeYield,ingredients:schema.recipeIngredient,steps:schema.recipeInstructions.map(x=>x.text)}};
});
function escape(s) {
  return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function slugifier(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
const slugSet = new Set(legacyCards.map(r=>r.slug));
for (const r of records) {
  const slug = slugifier(r.title);
  r.slug = slugSet.has(slug) ? slug+'-video' : slug;
  assert(!slugSet.has(r.slug), 'Duplicate slug '+r.slug);
  assert(r.pins.every(p=>/^\d{18}$/.test(p)), 'Invalid pin on '+r.title);
  assert(categories.includes(r.category), 'Invalid category');
  slugSet.add(r.slug);
  const upgrade = upgrades[r.slug];
  if(upgrade){
    r.description=upgrade.desc;
    r.keywords=upgrade.keywords;
    r.tips=upgrade.tips;
    r.image=upgrade.image;
    r.alt=upgrade.alt;
    r.photo=upgrade.photo;
    r.adaptation=true;
    r.written={time:upgrade.time,serves:upgrade.serves,ingredients:upgrade.ingredients,steps:upgrade.steps};
  }
}
const pages = [...legacyCards,...records];
for(const slug of Object.keys(upgrades)) assert(records.some(r=>r.slug===slug), 'Unknown upgrade '+slug);
const establishedAlt={'smoky-chicken-wraps':'Two toasted chicken taco wraps cut open on a wooden board','lemon-chicken-rice-bowl':'Chicken and rice served in a bowl','garlic-chicken-alfredo':'A plate of chicken fettuccine Alfredo'};
const header = '<a class="skip" href="#main">Skip to content</a><header class="masthead"><div class="shell mast-row"><a class="wordmark" href="./">The <i>Weekend</i> Made Easy<span>.</span></a><nav aria-label="Main"><a href="index.html#recipes">Recipe index</a><a href="index.html#about">About</a><a class="pinterest" href="'+pinterest+'">Pinterest ↗</a></nav></div></header>';
const footer = '<footer class="site-footer"><div class="shell"><a class="wordmark" href="./">The <i>Weekend</i> Made Easy<span>.</span></a><a href="'+pinterest+'">Follow on Pinterest ↗</a></div></footer>';
function layout(title,description,relative,body,options={}) {
  const url=base+relative;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="'+escape(description)+'"><title>'+escape(title)+'</title><link rel="canonical" href="'+url+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="'+(relative?'article':'website')+'">'+(options.image?'<meta property="og:image" content="'+escape(options.image)+'">':'')+'<link rel="stylesheet" href="pinterest-catalogue.css">'+(options.schema?'<script type="application/ld+json">'+JSON.stringify(options.schema).replace(/</g,'\\u003c')+'</script>':'')+(options.script?'<script defer src="'+options.script+'"></script>':'')+'</head><body>'+ header+body+footer+'</body></html>';
}
function recipeLink(r) { return r.slug+'.html'; }
function cardAnchor(r) { return '<a href="'+recipeLink(r)+'">'+escape(r.title)+'</a>'; }
function credit(r) {
  const c=r.photo||photoCredit[r.slug];
  return c?'<figcaption>Illustrative photo by <a href="https://commons.wikimedia.org/wiki/File:'+c[1]+'">'+c[0]+'</a>, <a href="'+c[3]+'">'+c[2]+'</a>. Display cropped.</figcaption>':'';
}
function photo(r,loading) {
  return '<img src="'+escape(r.image)+'" alt="'+escape(r.alt||establishedAlt[r.slug]||r.title)+'" loading="'+loading+'" decoding="async">';
}
function writeCard(r) {
  const w=r.written;
  return '<section class="recipe-card" id="recipe" aria-labelledby="card-title"><div class="card-head"><div><h2 id="card-title">'+escape(r.title)+'</h2><p>'+(w.time?w.time+' minutes · ':'')+escape(w.serves)+(String(w.serves).includes('servings')?'':' servings')+'</p></div><button type="button" onclick="window.print()">Print</button></div><div class="card-columns"><section><h3>Ingredients</h3><ul class="checklist">'+w.ingredients.map((v,i)=>'<li><label><input type="checkbox" name="ingredient-'+i+'"> <span>'+escape(v)+'</span></label></li>').join('')+'</ul></section><section><h3>Method</h3><ol>'+w.steps.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ol></section></div></section>';
}
function videoBlock(r) {
  const source=pinBase+r.pins[0]+'/';
  return '<section class="pin-panel" id="video" aria-labelledby="video-title"><h2 id="video-title">From Pinterest</h2>'+(r.credit?'<p class="byline">Clip by '+escape(r.credit)+'</p>':'')+'<div class="video-frame"><a data-pin-do="embedPin" data-pin-width="large" href="'+source+'">Watch '+escape(r.title)+' on Pinterest</a></div><a class="button line" href="'+source+'">Open the source pin ↗</a>'+(r.pins.length>1?'<details><summary>More pins for this recipe</summary><ul>'+r.pins.slice(1).map((p,i)=>'<li><a href="'+pinBase+p+'/">Pinterest clip '+(i+2)+' ↗</a></li>').join('')+'</ul></details>':'')+'</section>';
}
function affiliatePanel(entries,title) {
  const safe = entries.filter(p => {
    if(typeof p.name!=='string'||!p.name.trim()||typeof p.url!=='string')return false;
    try { const u=new URL(p.url); return u.protocol==='https:'&&!u.username&&!u.password; } catch {return false;}
  });
  if(!safe.length) return '';
  return '<section class="affiliate-panel"><h2>'+escape(title)+'</h2><p class="paid-disclosure">We may earn a commission if you buy through the links below.</p><ul>'+safe.map(p=>'<li><a href="'+escape(p.url)+'" rel="sponsored nofollow">'+escape(p.name)+'</a>'+(p.note?' <span>'+escape(p.note)+'</span>':'')+'</li>').join('')+'</ul></section>';
}
function recipeTips(r) {
  if(!r.tips?.length)return '';
  return '<section class="cooking-answers" aria-label="Cooking questions"><h2>Cooking questions</h2>'+r.tips.map(([q,a])=>'<details><summary>'+escape(q)+'</summary><p>'+escape(a)+'</p></details>').join('')+'</section>';
}
function catalogCard(r) {
  const cat=slugifier(r.category);
  const media=r.image?'<span class="catalog-cover">'+photo(r,'lazy')+'</span>':'';
  const copy=r.description||r.note;
  const label=r.written?(r.written.time?r.written.time+' min · Written recipe':'Written recipe'):'Pinterest video';
  return '<li class="catalog-card '+(r.image?'with-photo':'without-photo')+'" data-recipe data-category="'+cat+'" data-written="'+(r.written?'yes':'no')+'" data-keywords="'+escape(r.keywords||'')+'">'+media+'<div class="catalog-card-body"><p class="section-tag">'+escape(r.category)+'</p><h3><a href="'+recipeLink(r)+'">'+escape(r.title)+'</a></h3><p class="catalog-description">'+escape(copy)+'</p><p class="catalog-type">'+label+'</p></div></li>';
}
function makeArticle(r) {
  const desc=r.description || r.note;
  const url=base+recipeLink(r);
  const save='https://www.pinterest.com/pin/create/button/?url='+encodeURIComponent(url)+'&description='+encodeURIComponent(r.title)+(r.image?'&media='+encodeURIComponent(r.image):'');
  const related=pages.filter(p=>p!==r&&p.category===r.category).slice(0,4);
  const schema=r.written&&r.image&&!r.adaptation?{'@context':'https://schema.org','@type':'Recipe',name:r.title,author:{'@type':'Organization',name:by},description:desc,image:[r.image],recipeIngredient:r.written.ingredients,recipeInstructions:r.written.steps.map(text=>({'@type':'HowToStep',text})),recipeYield:r.written.serves,...(r.written.time?{totalTime:'PT'+r.written.time+'M'}:{})}:null;
  const articleIntro=r.adaptation?'<p class="recipe-origin">The Weekend Made Easy’s written version. The Pinterest clip below shows the inspiration.</p>':(!r.written?'<p class="recipe-origin">Video recipe with a kitchen note</p>':'');
  const hero=r.image?'<figure class="article-photo">'+photo(r,'eager')+credit(r)+'</figure>':'';
  const body='<main class="shell recipe-page" id="main"><nav class="crumb" aria-label="Breadcrumb"><a href="./">Home</a> <span aria-hidden="true">/</span> <a href="index.html#'+slugifier(r.category)+'">'+escape(r.category)+'</a></nav><div class="article-head"><div class="section-tag">'+escape(r.category)+'</div><h1>'+escape(r.title)+'</h1>'+(r.description?'<p class="dek">'+escape(r.description)+'</p>':'')+'<div class="article-actions"><a class="button" href="#'+(r.written?'recipe':'video')+'">'+(r.written?'Jump to recipe':'Watch the recipe')+' ↓</a><a class="quiet" href="'+escape(save)+'">Save on Pinterest ↗</a></div></div><div class="article-grid"><article class="primary">' +articleIntro+hero+(r.written?writeCard(r):'')+recipeTips(r)+(r.pins.length?videoBlock(r):'')+affiliatePanel(affiliateLinks.recipes?.[r.slug] || [],'Tools for this recipe')+'</article><aside class="article-aside"><div class="tip"><h2>Kitchen note</h2><p>'+escape(r.note)+'</p></div>'+(related.length?'<div class="related"><h2>Also in '+escape(r.category)+'</h2><ul>'+related.map(p=>'<li>'+cardAnchor(p)+'</li>').join('')+'</ul></div>':'')+'</aside></div></main>';
  return layout(r.title+' | '+by,desc,recipeLink(r),body,{schema,image:r.image,script:r.pins.length?'https://assets.pinterest.com/js/pinit.js':null});
}
function home() {
  const photoFirst=pages.filter(r=>r.image);
  const top=photoFirst.find(r=>r.slug==='cornflake-hot-honey-chicken-tenders')||legacyCards[0];
  const other=pages.filter(r=>!r.image);
  const sorted=[top,...photoFirst.filter(r=>r!==top),...other];
  const links=categories.map(c=>'<a href="#'+slugifier(c)+'">'+escape(c)+'</a>').join('');
  const body='<main id="main" class="shell"><section class="catalog-hero" aria-labelledby="catalog-title"><div><p class="section-tag">The Weekend Made Easy</p><h1 id="catalog-title">Find your next recipe.</h1><p class="dek">Chicken dinners, crispy wraps, quick bowls and weekend baking from the Healthy Fix Pinterest archive.</p><a class="button" href="#recipes">Browse recipes ↓</a></div><figure><a href="'+recipeLink(top)+'">'+photo(top,'eager')+'<span>'+escape(top.title)+' ↗</span></a>'+credit(top)+'</figure></section><section class="home-section" id="recipes" aria-labelledby="catalog-heading"><div class="section-top"><div><h2 id="catalog-heading">Recipe catalogue</h2><p class="catalog-count">'+pages.length+' recipes and cooking videos</p></div><div class="catalog-controls" hidden><label class="finder">Search recipes <input type="search" id="recipe-search" placeholder="Try hot honey or pasta" autocomplete="off"></label><label class="recipe-toggle"><input type="checkbox" id="written-only"> Written recipes only</label></div></div><nav class="category-nav catalog-nav" aria-label="Recipe categories"><a href="#recipes" data-filter="all">All recipes</a>'+links+'</nav><p id="search-status" class="find-status" role="status" hidden></p>'+categories.map(c=>'<span class="catalog-anchor" id="'+slugifier(c)+'"></span>').join('')+'<ul class="catalog-grid">'+sorted.map(catalogCard).join('')+'</ul><div class="catalog-more"><button type="button" id="show-more" hidden>Show more recipes</button></div></section>'+affiliatePanel(affiliateLinks.catalogue||[],'Kitchen picks')+'<section id="about" class="about"><h2>The Weekend Made Easy</h2><p>Find the dish that brought you here, save it to Pinterest, or explore more recipes in the same collection.</p></section></main>';
  return layout('Easy Recipes for the Weekend | '+by,'Browse The Weekend Made Easy for crispy chicken, wraps, pasta and easy dinners. Search for a dish or find written recipes and Pinterest cooking videos.','',body,{image:top.image,script:'catalogue.js'});
}
fs.mkdirSync(target,{recursive:true});
const output = new Map(pages.map(r=>[recipeLink(r),makeArticle(r)]));
output.set('index.html',home());
output.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...pages.map(recipeLink)].map(url=>'<url><loc>'+base+url+'</loc></url>').join('\n')+'\n</urlset>\n');
for(const name of ['pinterest-catalogue.css','catalogue.js']) output.set(name,fs.readFileSync(path.join(dir,name),'utf8'));
for (const [name, value] of output) {
  if(name.endsWith('.html')) {
    assert.equal((value.match(/<h1(?: |>)/g)||[]).length,1,name);
    for (const [,href] of value.matchAll(/href="([^"]+)"/g)) {
      const [file]=href.split('#');
      assert(/^(https:|\.\/|$)/.test(file)||output.has(file), name+' broken link '+href);
    }
  }
  fs.writeFileSync(path.join(target,name),value);
}
console.log(JSON.stringify({articles:pages.length,sourcePins:new Set(records.flatMap(r=>r.pins)).size,written:pages.filter(r=>r.written).length,files:output.size}));
