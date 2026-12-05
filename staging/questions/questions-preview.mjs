export const normalize = value => String(value).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function matches(searchText,category,query,topic) {
  const hay = normalize(searchText);
  return (!topic || category === topic) && normalize(query).split(' ').filter(Boolean).every(term=>hay.includes(term));
}
export function init(root) {
  const controls = root.querySelector('[data-controls]');
  if (!controls) return;
  const search = root.querySelector('#q-search'), topic = root.querySelector('#q-topic'), reset = root.querySelector('[data-reset]');
  const cards = [...root.querySelectorAll('[data-question]')], count = root.querySelector('[data-count]'), empty = root.querySelector('[data-empty]');
  if (!search || !topic || !reset || !count || !empty) return;
  function update() {
    let shown = 0;
    for (const card of cards) {
      const visible = matches(card.dataset.search,card.dataset.category,search.value,topic.value);
      card.hidden = !visible;
      if (visible) shown++;
    }
    count.textContent = shown+' of '+cards.length+' questions';
    empty.hidden = shown !== 0;
  }
  search.addEventListener('input',update);
  topic.addEventListener('change',update);
  reset.addEventListener('click',()=>{search.value='';topic.value='';update();search.focus();});
  controls.hidden = false;
  update();
}
export function initEvidence(root) {
  const details=root.querySelector('.q-evidence');
  if(!details) return;
  const reveal=()=>{
    if(/^#source-\d+$/.test(root.location.hash)) {
      details.open=true;
      root.getElementById(root.location.hash.slice(1))?.scrollIntoView();
    }
  };
  if(!/^#source-\d+$/.test(root.location.hash)) details.open=false;
  root.querySelectorAll('.q-citations a').forEach(a=>a.addEventListener('click',()=>{
    details.open=true;
    const target=root.getElementById(a.hash.slice(1));
    if(target)target.focus({preventScroll:true});
  }));
  root.defaultView.addEventListener('hashchange',reveal);
  reveal();
}
if (typeof document !== 'undefined') {init(document);initEvidence(document);}
