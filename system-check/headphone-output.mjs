import {loadEquipmentCatalog} from '../equipment/catalog-client.mjs';
import {assessHeadphoneChain, headphoneOutput} from '../equipment/headphone-chain-check.mjs';

const panel = document.getElementById('headphone-output');
const headphone = document.getElementById('hp-device');
const output = document.getElementById('hp-output');
const result = document.getElementById('hp-result');
const query = new URLSearchParams(location.search);
if(new URLSearchParams(location.search).get('from')==='digital'){
 const back=document.createElement('a');back.href='/system-builder/digital/';back.textContent='Return to your digital setup';panel.prepend(back);
}
let catalog;
let loading = false;
import {rememberPanel} from '../system-builder/remember-panel.mjs';

function paragraph(parent, text) {
  const p = document.createElement('p');
  p.textContent = text;
  parent.append(p);
}

function render() {
  result.replaceChildren();
  if (!headphone.value || !output.value) {
    paragraph(result,'Choose your headphones and the device you plug them into to check its output.');
    return;
  }
  const check = assessHeadphoneChain(catalog,{headphoneId:headphone.value,amplifierId:output.value});
  paragraph(result,check.checks.find(row => row.code === 'rated_load').summary);
  paragraph(result,check.checks.find(row => row.code === 'connector_evidence').summary);
  paragraph(result,'Check the socket and cable you use. Start with the volume low.');
  if(!check.powerRatingsAtNominalLoad.length)paragraph(result,'No directly comparable output rating is saved for these headphones. That does not mean the output cannot work. Find the manufacturer rating at the same load or try the existing socket at a comfortable volume before buying another amplifier.');
  else paragraph(result,'A rating at this load is available. It does not guarantee clear sound at every volume. Try the existing output before adding a separate amplifier.');
  const detail = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Published test conditions and sources';
  detail.append(summary);
  for (const row of check.powerRatingsAtNominalLoad) {
    paragraph(detail,row.milliwattsPerChannel+' mW per channel at '+row.loadOhms+' Ω. '+row.outputPath+'. '+row.testConditions);
  }
  if (check.reference.conditions) paragraph(detail,check.reference.conditions);
  paragraph(detail,check.disclaimer);
  for (const device of [check.headphone,check.amplifier]) {
    const record = catalog.records.find(r => r.id === device.id);
    for (const source of record.evidence.filter(e => e.url?.startsWith('https://'))) {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.textContent = record.model+' source';
      a.href = source.url;
      p.append(a);
      detail.append(p);
    }
  }
  result.append(detail);
  const outputRecord=catalog.records.find(r=>r.id===output.value);
  if(outputRecord?.categories.some(c=>['source','computer_sound_card','audio_interface','headphone_amplifier'].includes(c))){
    const adopt=document.createElement('a');adopt.className='button button-secondary';
    adopt.textContent='Use these headphones and output in Builder';
    adopt.href='/system-builder/?'+new URLSearchParams({resume:1,adopt:'headphone',headphoneId:headphone.value,headphoneOutputId:output.value});
    result.append(adopt);
  }
}

async function load() {
  if (loading || catalog || !panel.open) return;
  loading = true;
  try {
    catalog = await loadEquipmentCatalog();
    for (const record of catalog.records) {
      if (record.categories.includes('headphone')) headphone.add(new Option(record.model,record.id));
      if (headphoneOutput(record)) output.add(new Option(record.model,record.id));
    }
    for (const [select,key] of [[headphone,'headphoneId'],[output,'headphoneOutputId']]) {
      const requested = query.get(key);
      if (requested && Array.from(select.options).some(option => option.value === requested)) select.value = requested;
    }
    rememberPanel(panel,'headphone').restore();
    render();
  } catch {
    result.textContent = 'Equipment information could not be loaded. Close and reopen this section to try again.';
  } finally {
    loading = false;
  }
}
headphone.addEventListener('change',render);
output.addEventListener('change',render);
panel.addEventListener('toggle',load);
if (query.has('headphoneId') || query.has('headphoneOutputId') || location.hash === '#headphone-output') panel.open = true;
load();
