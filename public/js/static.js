(() => {
  const params = new URLSearchParams(location.search);
  const form = document.getElementById('browse-search');
  if (!form) return;
  for (const key of ['q','checkin','checkout','guests','maxPrice','sort']) {
    const input = form.elements.namedItem(key);
    if (input && params.has(key)) input.value = params.get(key);
  }
  const cards = [...document.querySelectorAll('.browse-grid .stay-card')];
  const q = (params.get('q') || '').toLocaleLowerCase().trim();
  const guests = Number(params.get('guests') || 0);
  const max = Number(params.get('maxPrice') || 0);
  cards.forEach(card => {
    const text = card.textContent.toLocaleLowerCase();
    const price = Number(card.querySelector('.stay-meta strong')?.textContent.replace(/[^\d]/g,''));
    const capacity = Number(card.querySelector('.stay-meta span:last-child')?.textContent.match(/\d+/)?.[0]);
    card.hidden = !!((q && !q.split(/[\s,]+/).every(term=>text.includes(term))) || (guests && capacity < guests) || (max && price > max));
  });
  const sort = params.get('sort');
  if(sort === 'asc' || sort === 'desc') cards.sort((a,b) => {
    const price = card => Number(card.querySelector('.stay-meta strong')?.textContent.replace(/[^\d]/g,''));
    return (price(a)-price(b))*(sort==='asc'?1:-1);
  }).forEach(card=>card.parentElement.append(card));
  const count = cards.filter(card=>!card.hidden).length;
  const label=document.querySelector('.browse-tools span');
  if(label) label.textContent=count+' '+(count===1?'stay':'stays');
  const empty=document.querySelector('.browse-empty');
  if(empty) empty.hidden=!!count;
})();
