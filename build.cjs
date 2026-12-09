const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const dir = __dirname;
const target = path.join(dir, 'publish');
const legacy = process.argv[2];
const records = JSON.parse(fs.readFileSync(path.join(dir,'recipe-data.json'), 'utf8'));
const base = 'https://goonx9.github.io/good-healthy-fix/';
const pinBase = 'https://www.pinterest.com/pin/';
const pinterest = 'https://www.pinterest.com/healthyfitfix/';
const by = 'Good Healthy Fix';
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
}
const pages = [...legacyCards,...records];
const header = '<a class="skip" href="#main">Skip to content</a><header class="masthead"><div class="shell mast-row"><a class="wordmark" href="./">Good <i>Healthy</i> Fix<span>.</span></a><nav aria-label="Main"><a href="index.html#recipes">Recipe index</a><a href="index.html#about">About</a><a class="pinterest" href="'+pinterest+'">Pinterest ↗</a></nav></div></header>';
const footer = '<footer class="site-footer"><div class="shell"><a class="wordmark" href="./">Good <i>Healthy</i> Fix<span>.</span></a><a href="'+pinterest+'">Follow on Pinterest ↗</a></div></footer>';
function layout(title,description,relative,body,options={}) {
  const url=base+relative;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="'+escape(description)+'"><title>'+escape(title)+'</title><link rel="canonical" href="'+url+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'"><meta property="og:url" content="'+url+'"><meta property="og:type" content="'+(relative?'article':'website')+'">'+(options.image?'<meta property="og:image" content="'+escape(options.image)+'">':'')+'<link rel="stylesheet" href="editorial.css">'+(options.schema?'<script type="application/ld+json">'+JSON.stringify(options.schema).replace(/</g,'\\u003c')+'</script>':'')+(options.script?'<script defer src="'+options.script+'"></script>':'')+'</head><body>'+ header+body+footer+'</body></html>';
}
function recipeLink(r) { return r.slug+'.html'; }
function cardAnchor(r) { return '<a href="'+recipeLink(r)+'">'+escape(r.title)+'</a>'; }
function credit(r) {
  const c=photoCredit[r.slug];
  return c?'<figcaption>Illustrative photo by <a href="https://commons.wikimedia.org/wiki/File:'+c[1]+'">'+c[0]+'</a>, <a href="'+c[3]+'">'+c[2]+'</a>. Display cropped.</figcaption>':'';
}
function photo(r,loading) {
  return '<img src="'+escape(r.image)+'" alt="'+escape(r.title)+' illustration" loading="'+loading+'" decoding="async">';
}
function writeCard(r) {
  const w=r.written;
  return '<section class="recipe-card" id="recipe" aria-labelledby="card-title"><div class="card-head"><div><h2 id="card-title">'+escape(r.title)+'</h2><p>'+(w.time?w.time+' minutes · ':'')+escape(w.serves)+(String(w.serves).includes('servings')?'':' servings')+'</p></div><button type="button" onclick="window.print()">Print</button></div><div class="card-columns"><section><h3>Ingredients</h3><ul class="checklist">'+w.ingredients.map((v,i)=>'<li><label><input type="checkbox" name="ingredient-'+i+'"> <span>'+escape(v)+'</span></label></li>').join('')+'</ul></section><section><h3>Method</h3><ol>'+w.steps.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ol></section></div></section>';
}
function videoBlock(r) {
  const source=pinBase+r.pins[0]+'/';
  return '<section class="pin-panel" id="video" aria-labelledby="video-title"><h2 id="video-title">From Pinterest</h2>'+(r.credit?'<p class="byline">Clip by '+escape(r.credit)+'</p>':'')+'<div class="video-frame"><a data-pin-do="embedPin" data-pin-width="large" href="'+source+'">Watch '+escape(r.title)+' on Pinterest</a></div><a class="button line" href="'+source+'">Open the source pin ↗</a>'+(r.pins.length>1?'<details><summary>More pins for this recipe</summary><ul>'+r.pins.slice(1).map((p,i)=>'<li><a href="'+pinBase+p+'/">Pinterest clip '+(i+2)+' ↗</a></li>').join('')+'</ul></details>':'')+'</section>';
}
function makeArticle(r) {
  const desc=r.description || r.note;
  const url=base+recipeLink(r);
  const save='https://www.pinterest.com/pin/create/button/?url='+encodeURIComponent(url)+'&description='+encodeURIComponent(r.title)+(r.image?'&media='+encodeURIComponent(r.image):'');
  const related=pages.filter(p=>p!==r&&p.category===r.category).slice(0,4);
  const schema=r.written&&r.image?{'@context':'https://schema.org','@type':'Recipe',name:r.title,author:{'@type':'Organization',name:by},description:desc,image:[r.image],recipeIngredient:r.written.ingredients,recipeInstructions:r.written.steps.map(text=>({'@type':'HowToStep',text})),recipeYield:r.written.serves,...(r.written.time?{totalTime:'PT'+r.written.time+'M'}:{})}:null;
  const hero=r.image?'<figure class="article-photo">'+photo(r,'eager')+credit(r)+'</figure>':'';
  const body='<main class="shell recipe-page" id="main"><nav class="crumb" aria-label="Breadcrumb"><a href="./">Home</a> <span aria-hidden="true">/</span> <a href="index.html#'+slugifier(r.category)+'">'+escape(r.category)+'</a></nav><div class="article-head"><div class="section-tag">'+escape(r.category)+'</div><h1>'+escape(r.title)+'</h1>'+(r.description?'<p class="dek">'+escape(r.description)+'</p>':'')+'<div class="article-actions"><a class="button" href="#'+(r.written?'recipe':'video')+'">'+(r.written?'Jump to recipe':'Watch the recipe')+' ↓</a><a class="quiet" href="'+escape(save)+'">Save on Pinterest ↗</a></div></div><div class="article-grid"><article class="primary">'+hero+(r.written?writeCard(r):'')+(r.pins.length?videoBlock(r):'')+'</article><aside class="article-aside"><div class="tip"><h2>Kitchen note</h2><p>'+escape(r.note)+'</p></div>'+(related.length?'<div class="related"><h2>Also in '+escape(r.category)+'</h2><ul>'+related.map(p=>'<li>'+cardAnchor(p)+'</li>').join('')+'</ul></div>':'')+'</aside></div></main>';
  return layout(r.title+' | '+by,desc,recipeLink(r),body,{schema,image:r.image,script:r.pins.length?'https://assets.pinterest.com/js/pinit.js':null});
}
function home() {
 const r=legacyCards[0];
 const body='<main id="main" class="shell"><section class="home-feature" aria-label="Featured recipe"><figure>'+photo(r,'eager')+credit(r)+'</figure><div><p class="section-tag">Featured recipe</p><h1>'+cardAnchor(r)+'</h1><p class="dek">'+escape(r.description)+'</p><a class="button" href="'+recipeLink(r)+'">Get the recipe →</a></div></section><section class="home-section" aria-labelledby="written"><div class="section-top"><h2 id="written">From the recipe box</h2></div><div class="tiles">'+legacyCards.map(p=>'<article class="tile"><a href="'+recipeLink(p)+'">'+photo(p,'lazy')+'<span>'+escape(p.title)+'</span></a></article>').join('')+'</div></section><section class="home-section" id="recipes"><div class="section-top"><div><h2>Recipe index</h2><p>Browse '+pages.length+' recipes and cooking clips.</p></div><label class="finder" id="finder" hidden>Search recipes <input type="search" id="recipe-search" placeholder="Try chicken or pasta" autocomplete="off"></label></div><nav class="category-nav" aria-label="Recipe categories">'+categories.map(c=>'<a href="#'+slugifier(c)+'">'+escape(c)+'</a>').join('')+'</nav><p class="find-status" id="search-status" role="status" hidden></p><div class="recipe-groups">'+categories.map(c=>'<section class="recipe-group" id="'+slugifier(c)+'"><h3>'+escape(c)+'</h3><ul>'+pages.filter(p=>p.category===c).map(p=>'<li data-recipe>'+cardAnchor(p)+(p.written?'<span>Written recipe</span>':'<span>Pinterest clip</span>')+'</li>').join('')+'</ul></section>').join('')+'</div></section><section id="about" class="about"><h2>About Good Healthy Fix</h2><p>Good Healthy Fix is the home for our recipe archive. Browse weeknight dinners, baking projects and kitchen notes, or open any Pinterest clip from its recipe post.</p></section></main>';
 return layout(by+' | Recipe Index','Explore the Good Healthy Fix recipe archive. Find free written recipes, Pinterest cooking clips and practical kitchen notes.','',body,{image:r.image,script:'recipe-search.js'});
}
fs.mkdirSync(target,{recursive:true});
const output = new Map(pages.map(r=>[recipeLink(r),makeArticle(r)]));
output.set('index.html',home());
output.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...pages.map(recipeLink)].map(url=>'<url><loc>'+base+url+'</loc></url>').join('\n')+'\n</urlset>\n');
for(const name of ['editorial.css','recipe-search.js','README.md']) output.set(name,fs.readFileSync(path.join(dir,name),'utf8'));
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