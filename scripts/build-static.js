const fs = require('node:fs');
const path = require('node:path');
const ejs = require('ejs');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const samples = require('../init/data').data;
const imageIndexes = [9,4,7,3,6,1,7,4,2,6,8,5,3,8,0,2,4,0,8,4,2,1,6,8,4,7,5,2,9];
const allListings = samples.map((listing, i) => ({...listing, _id: (i + 1).toString(16).padStart(24,'0')}));
const icon = name => {
  const file = path.join(root,'public/icons',name+'.svg');
  return fs.existsSync(file) ? fs.readFileSync(file,'utf8') : '';
};
const photo = listing => '/images/' + imageIndexes[allListings.findIndex(l=>l._id===listing._id)] + '.jpg';
const capacity = listing => 2 + (allListings.findIndex(l=>l._id===listing._id)%4)*2;
const query = {q:'',checkin:'',checkout:'',guests:'',maxPrice:'',sort:''};
const render = (file, locals) => ejs.render(fs.readFileSync(path.join(root,'views',file+'.ejs'),'utf8'),locals,{
  filename:path.join(root,'views',file+'.ejs')
});
const common = {icon,photo,capacity,query,user:null,allListings,layout:()=>{},saved:false,canEdit:false,booked:[]};
function write(route,html){
  const file = path.join(out,route,'index.html');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,html);
}
function page(file,route,extra={}){
  const locals={...common,path:'/'+route.replace(/\/$/,'') ,...extra};
  let body=render(file,locals);
  if(file==='listings/show'){
    body=body.replace(/<form id="stay-book"[\s\S]*?<\/form>/,
      '<aside id="stay-book" class="static-notice"><h2>Love this stay?</h2><p>Bookings are being prepared. Explore our curated stays while we get everything ready.</p><a class="stay-cta" href="/listings">Explore more stays</a></aside>');
    body=body.replace(/<div class="stay-mobile">[\s\S]*?<\/article>/,'</article>');
  }
  let html=render('layouts/boilerplate',{...locals,body});
  if(file==='listings/index') {
    html=html.replace('<div class="browse-grid">','<p class="static-note">Dates are for trip planning. Live availability and reservations are coming soon.</p><div class="browse-grid">');
    html=html.replace('</body>','<script defer src="/js/static.js"></script></body>');
  }
  write(route,html);
}
fs.rmSync(out,{recursive:true,force:true});
fs.cpSync(path.join(root,'public'),out,{recursive:true});
page('home','');
page('listings/index','listings');
page('listings/index','saved',{saved:true,path:'/saved'});
for(const listing of allListings) page('listings/show','listings/'+listing._id,{listing});
for(const route of ['login','signup','trips','host','listings/new']){
  const body='<section class="paper"><h1>Coming soon</h1><p>Accounts and reservations are being prepared for the live site.</p><a href="/listings">Explore stays</a></section>';
  write(route,render('layouts/boilerplate',{...common,path:'/'+route,body}));
}
console.log('Generated',allListings.length,'stay pages and the homepage in dist/');
