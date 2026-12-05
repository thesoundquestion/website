'use strict';

const form = document.querySelector('#check');
const field = name => form.elements.namedItem(name);
const num = name => field(name).valueAsNumber;
const ratings = document.querySelector('#ratings');
const status = document.querySelector('#result-status');
const body = document.querySelector('#result-body');
const output = document.querySelector('#results');
const format = new Intl.NumberFormat('en-CA', { maximumSignificantDigits: 3 });
const show = value => format.format(value);
const db = value => value.toFixed(1);
const referenceFeet = 1 / 0.3048;
let levelAnchor = 'peak';

function addRating(watts = '', load = '', type = 'continuous', conditions = '', sourceUrl = '') {
  const row = document.createElement('div');
  row.className = 'sc-rating';
  row.innerHTML = '<label>Watts per channel<input data-watts type="number" min="0.001" max="100000" step="any" placeholder="e.g. 80"></label>'
    + '<label>Test load (Ω)<input data-ohms type="number" min="0.5" max="32" step="any" list="impedances" placeholder="e.g. 8"></label>'
    + '<label>Rating type<select><option value="continuous">Continuous</option><option value="burst">Short burst</option><option value="unknown">Unspecified</option></select></label>'
    + '<label>Test conditions (optional)<input data-conditions maxlength="140" placeholder="e.g. 20 Hz–20 kHz, 0.1% THD, both channels"></label>'
    + '<button class="sc-button" type="button">Remove rating</button>';
  row.querySelector('[data-watts]').value = watts;
  row.querySelector('[data-ohms]').value = load;
  row.querySelector('select').value = type;
  row.querySelector('[data-conditions]').value = conditions;
  if (sourceUrl) {
    row.dataset.sourceUrl = sourceUrl;
    row.addEventListener('input', () => delete row.dataset.sourceUrl);
  }
  row.querySelector('button').addEventListener('click', () => {
    row.remove();
    if (!ratings.children.length) addRating();
    document.querySelector('#add-rating').focus();
  });
  ratings.append(row);
  return row;
}

function sync() {
  const target = field('targetMode').value;
  const visible = { peak: true, average: target !== 'peak', gap: target !== 'peak' };
  for (const label of form.querySelectorAll('[data-target]')) {
    label.hidden = !visible[label.dataset.target];
    label.querySelector('input').disabled = label.hidden;
  }
  const amp = document.querySelector('#amp-fields');
  amp.hidden = field('mode').value === 'upgrade';
  amp.disabled = amp.hidden;
  syncLevels();
}

function syncLevels() {
  if (field('targetMode').value === 'peak') return;
  const anchor = num(levelAnchor);
  const gap = num('gap');
  if (!Number.isFinite(anchor) || !Number.isFinite(gap)) return;
  const fromPeak = levelAnchor === 'peak';
  const linkedLevel = fromPeak ? anchor - gap : anchor + gap;
  field(fromPeak ? 'average' : 'peak').value = Number(linkedLevel.toFixed(2));
}

// External specification searches live independently in spec-search.mjs.
// Calculator engineering logic and manual-entry fields remain unchanged.

// Result-only Google links remain useful even without the former embedded engine.
// This helper never fetches results or populates calculator fields.
function searchLink(label, model, terms) {
  const link = document.createElement('a');
  const query = [String(model ?? '').trim(), String(terms ?? '').trim()].filter(Boolean).join(' ');
  link.textContent = label + ' ↗';
  link.href = 'https://www.google.com/search?' + new URLSearchParams({ q: query }).toString();
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}


function readRatings() {
  const entries = [];
  for (const row of ratings.children) {
    const watts = row.querySelector('[data-watts]').valueAsNumber;
    const load = row.querySelector('[data-ohms]').valueAsNumber;
    if (Number.isNaN(watts) && Number.isNaN(load)) continue;
    if (!Number.isFinite(watts) || !Number.isFinite(load)) throw new Error('Enter both watts and test load for each amplifier rating you use.');
    entries.push({
      watts, load, type: row.querySelector('select').value,
      conditions: row.querySelector('[data-conditions]').value.trim(),
      sourceUrl: row.dataset.sourceUrl
    });
  }
  return entries;
}

function table(headers, rows) {
  const result = document.createElement('table');
  const head = result.createTHead().insertRow();
  for (const label of headers) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    head.append(th);
  }
  const content = result.createTBody();
  for (const values of rows) {
    const row = content.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  return result;
}

function addText(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  body.append(element);
  return element;
}

function curveReading(peakV, averageV, speakerLoad) {
  const raw = field('curve').value.trim();
  if (!raw) return;
  addText('h3', 'What your distortion curve shows');
  const load = num('curveLoad');
  const hz = num('curveHz');
  const type = field('curveType').value;
  if (!load || !hz) {
    addText('p', 'Enter the test load and frequency to use the distortion points.');
    return;
  }
  const points = raw.split(/\r?\n/).filter(line => line.trim()).map(line => {
    const pair = line.split(',').map(part => part.trim());
    return pair.length === 2 && pair.every(Boolean) ? pair.map(Number) : [];
  }).sort((a, b) => a[0] - b[0]);
  if (!points.length || points.some(([w, percent], index) => !Number.isFinite(w) || w <= 0 || !Number.isFinite(percent) || percent < 0 || points[index - 1]?.[0] === w)) {
    addText('p', 'Check the distortion points. Use unique positive watt values and nonnegative percentages, one watts, percent pair per line.');
    return;
  }
  function estimate(watts) {
    const exact = points.find(([w]) => Math.abs(w - watts) < 1e-8);
    if (exact) return { percent: exact[1], exact: true };
    const upper = points.findIndex(([w]) => w > watts);
    if (upper <= 0) return null;
    const [leftW, leftPct] = points[upper - 1];
    const [rightW, rightPct] = points[upper];
    const fraction = Math.log(watts / leftW) / Math.log(rightW / leftW);
    const percent = leftPct > 0 && rightPct > 0 ? leftPct * (rightPct / leftPct) ** fraction : leftPct + (rightPct - leftPct) * fraction;
    return { percent, leftW, rightW, leftPct, rightPct };
  }

  const peakW = peakV ** 2 / load;
  const peak = estimate(peakW);
  const context = 'Bench test: ' + show(load) + ' Ω at ' + show(hz) + ' Hz.';
  if (!peak) {
    const edge = peakW > points.at(-1)[0] ? points.at(-1)[0] : points[0][0];
    const direction = peakW > edge ? 'above' : 'below';
    addText('p', 'Your peak would ask for about ' + show(peakW) + ' W in this test, ' + direction + ' the entered curve’s ' + show(edge) + ' W boundary. Add measurements that bracket the target power to estimate distortion there. ' + context);
  } else {
    addText('p', 'At your peak, the curve ' + (peak.exact ? 'shows ' : 'suggests about ') + show(peak.percent) + '% ' + type + ' at ' + show(peakW) + ' W. ' + context);
    if (!peak.exact) {
      const trend = peak.rightPct > peak.leftPct ? 'rises' : peak.rightPct < peak.leftPct ? 'falls' : 'stays steady';
      addText('p', 'Distortion ' + trend + ' around this part of the curve, from ' + show(peak.leftPct) + '% at ' + show(peak.leftW) + ' W to ' + show(peak.rightPct) + '% at ' + show(peak.rightW) + ' W.');
    }
  }
  if (averageV !== null) {
    const averageW = averageV ** 2 / load;
    const average = estimate(averageW);
    if (average) {
      addText('p', 'At your average level (' + show(averageW) + ' W in this test), ' + (average.exact ? 'the curve shows ' : 'the estimate is ') + show(average.percent) + '% ' + type + '.');
      if (peak && average.percent > 0 && peak.percent >= average.percent * 2) {
        addText('p', 'The peak figure is about ' + show(peak.percent / average.percent) + ' times the average-level figure on this test.');
      }
    } else {
      addText('p', 'Your average level maps to ' + show(averageW) + ' W in this test, outside the points you entered.');
    }
  }
  if (load !== speakerLoad) addText('p', 'Your speaker is rated ' + show(speakerLoad) + ' Ω. Use a curve at ' + show(speakerLoad) + ' Ω to check distortion at the nominal load. The figures above describe the ' + show(load) + ' Ω bench test at the same target voltage.');
  addText('p', 'These figures describe the bench test. Audibility depends on the signal, speaker and listening conditions.');
}

function renderConnections(volts, entries, speakerLoad) {
  // The results explain whether the specified source and amplifier can work
  // together, not every intermediate calculation or every missing input.
  const source = num('sourceVoltage');
  const sourceZ = num('sourceZ');
  const inputZ = num('inputZ') * 1000;
  const gain = num('gain');
  const sensitivity = num('inputSensitivity');
  const outputZ = num('outputZ');
  const minimum = num('minimum');
  const maximum = num('maximum');

  const reference = entries.find(item=>item.type==='continuous' &&
    Number.isFinite(item.watts)&&item.watts>0&&item.load>0);
  const voltageGain = Number.isFinite(gain) ? 10 ** (gain/20) :
    reference&&sensitivity>0 ? Math.sqrt(reference.watts*reference.load)/sensitivity : NaN;
  const required = voltageGain>0&&volts>0 ? volts/voltageGain : NaN;
  const hasImpedances=Number.isFinite(sourceZ)&&sourceZ>=0 &&
    Number.isFinite(inputZ)&&inputZ>0;
  const attenuation=hasImpedances?inputZ/(inputZ+sourceZ):1;
  const available=source>0?source*attenuation:NaN;

  if(source>0&&required>0){
    addText('h3','Source and amplifier connection');
    addText('p',available>=required?
      'Your source should provide enough signal for the listening level you selected.':
      'Your source may not provide enough signal for the listening level you selected.');
    // A clear, nontrivial, modelled loss is worth showing. Tiny losses are not.
    const inputLoss=hasImpedances?-20*Math.log10(attenuation):0;
    if(inputLoss>=1)
      addText('p','The entered source and amplifier impedances suggest about '+
        db(inputLoss)+' dB of signal loss at the input.');
  }

  // Speaker-load interaction belongs in the results only when the user has
  // actual minimum AND maximum impedance and a material predicted variation.
  if(outputZ>=0&&minimum>0&&maximum>minimum){
    const low=minimum/(minimum+outputZ),high=maximum/(maximum+outputZ);
    const variation=20*Math.log10(high/low);
    if(variation>=1){
      addText('h3','Amplifier and speaker interaction');
      addText('p','The entered amplifier output impedance and speaker impedance range suggest about '+
        db(variation)+' dB of level variation. The actual frequency response depends on the speaker.');
    }
  }
}

function powerPercent(ratio) {
  const percent = ratio * 100;
  if (percent > 0 && percent < 0.1) return 'less than 0.1%';
  return new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 }).format(percent) + '%';
}

function coversDemand(demand, watts) {
  return demand <= watts * (1 + 1e-12);
}

function sameVoltageWatts(rating, load) {
  return rating.watts * rating.load / load;
}

function powerTarget(load, peakWatts, averageWatts) {
  return show(load) + ' Ω · about ' + show(peakWatts) + ' W per channel for short peaks'
    + (averageWatts === null ? '.' : ' and ' + show(averageWatts) + ' W per channel for the average level.');
}

function appendRatingSource(element, rating) {
  if (!rating.sourceUrl) return;
  const link = document.createElement('a');
  link.href = rating.sourceUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Rating source';
  element.append(' ', link);
}


const speakerPowerFields = [
  'speakerPowerContinuous', 'speakerPowerPeak', 'speakerPowerNominal',
  'speakerPowerMaxInput', 'speakerRecommendedAmpMax'
];

function speakerPowerValue(name) {
  const value = field(name)?.valueAsNumber;
  return Number.isFinite(value) && value > 0 ? value : null;
}

function appendSpeakerPowerSafety(card, { peakW, averageW }) {
  const continuous = speakerPowerValue('speakerPowerContinuous');
  const nominal = speakerPowerValue('speakerPowerNominal');
  const peak = speakerPowerValue('speakerPowerPeak');
  const maxInput = speakerPowerValue('speakerPowerMaxInput');
  const box = document.createElement('section');
  box.className = 'sc-speaker-safety';
  box.setAttribute('aria-label', 'Speaker power handling and risk');
  const title = document.createElement('h5');
  title.textContent = 'Speaker power handling · Your Speakers';
  box.append(title);

  function message(level, description) {
    const line = document.createElement('p');
    line.className = 'sc-safety-msg sc-safety-msg--' + level;
    line.textContent = description;
    box.append(line);
  }

  let flagged = false;
  if (averageW !== null && continuous !== null && averageW > continuous) {
    flagged = true;
    message('danger', 'Speaker stress warning: the estimated average demand ' + show(averageW)
      + ' W per speaker exceeds the published continuous-handling rating of ' + show(continuous)
      + ' W. Sustained playback at this target may overheat or damage the speaker.');
  }
  if (averageW !== null && nominal !== null && averageW > nominal) {
    flagged = true;
    message('caution', 'Speaker power caution: average demand ' + show(averageW)
      + ' W exceeds the published nominal input rating of ' + show(nominal)
      + ' W. Nominal is not a verified continuous thermal-test limit.');
  }
  if (peak !== null && peakW > peak) {
    flagged = true;
    message('danger', 'Speaker stress warning: peak demand ' + show(peakW)
      + ' W per speaker exceeds the manufacturer’s published ' + show(peak)
      + ' W peak-handling rating. Reduce the target or confirm the actual programme content; this is a risk indicator, not a prediction of immediate failure.');
  }
  if (maxInput !== null && Math.max(peakW, averageW ?? 0) > maxInput) {
    flagged = true;
    message('caution', 'Speaker power caution: the estimated '
      + (averageW !== null && averageW > maxInput ? 'average' : 'peak') + ' demand '
      + show(averageW !== null && averageW > maxInput ? averageW : peakW)
      + ' W exceeds the published maximum input of ' + show(maxInput)
      + ' W. The test duration for this maximum is unspecified, so it cannot be treated as a continuous or short-burst rating.');
  }

  const sourceInput = speakerPowerFields.map(name => field(name))
    .find(input => input?.dataset?.powerSourceUrl);
  if (sourceInput) {
    const source = document.createElement('a');
    source.textContent = 'Published speaker-power source';
    source.href = sourceInput.dataset.powerSourceUrl;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    box.append(source);
  }
  if (flagged) card.append(box);
  return flagged;
}

function summarizePower({ mode, entries, load, minimum, distance, peakV, averageV, peakW, averageW, peak, average }) {
  // Compare the ACTUAL speaker load only. Hypothetical 4/6/8 ohm cards
  // used to look like additional manufacturer performance measurements.
  const testLoads = [load];

  const section = document.createElement('section');
  section.className = 'sc-load-results';
  section.setAttribute('aria-label', 'Amplifier headroom results by speaker impedance');
  const heading = document.createElement('h3');
  heading.textContent = mode === 'upgrade' || !entries.length
    ? 'Power required for your speakers'
    : 'Amplifier specifications at your speaker load';
  section.append(heading);

  const explanation = document.createElement('p');
  explanation.className = 'sc-load-intro';
  explanation.textContent = 'This comparison uses only the speaker impedance you entered. The listening-level power requirement is a model estimate. Manufacturer wattage at another impedance is not silently treated as a measured rating for your speakers.';
  section.append(explanation);

  const stack = document.createElement('div');
  stack.className = 'sc-load-stack';
  section.append(stack);

  function chooseRating(testLoad, type) {
    return entries.filter(rating => rating.type === type && rating.load === testLoad)
      .sort((a, b) => b.watts - a.watts)[0] || null;
  }

  function interpolateRating(testLoad, type) {
    // Interpolate only BETWEEN two specified ratings of the SAME duration.
    // Never extrapolate from one load, mix bursts with continuous output, or
    // call the calculated result a measured manufacturer power specification.
    const candidates = entries.filter(rating =>
      rating.type === type && Number.isFinite(rating.watts) && rating.watts > 0);
    const lower = candidates.filter(r => r.load < testLoad)
      .sort((a,b) => b.load - a.load || a.watts - b.watts)[0];
    const upper = candidates.filter(r => r.load > testLoad)
      .sort((a,b) => a.load - b.load || a.watts - b.watts)[0];
    if (!lower || !upper) return null;
    const fraction = (testLoad - lower.load) / (upper.load - lower.load);
    const watts = lower.watts + fraction * (upper.watts - lower.watts);
    return {
      watts, source: upper, projected: true, interpolated: true, lower, upper,
      conditionsDiffer: String(lower.conditions||'').trim() !== String(upper.conditions||'').trim()
    };
  }

  function directRating(rating) {
    return rating ? { watts: rating.watts, source: rating, projected: false } : null;
  }


  function explainMissedTarget(row, {classification, verdict, demand, available, enteredSPL, sourceType}) {
    if (!['fail','unverified'].includes(verdict) || !(demand > available && available > 0)) return;
    const isPeak=classification==='peak';
    const shortfallDb=10*Math.log10(demand/available);
    const boundarySPL=enteredSPL-shortfallDb;
    const guide=document.createElement('details');
    guide.className='sc-headroom-adjustments';
    const heading=document.createElement('summary');
    heading.textContent='What could you do?';
    guide.append(heading);
    const reason=document.createElement('p');
    reason.textContent=verdict==='fail'
      ? 'Why the '+(isPeak?'peak':'average')+' target failed: '+db(enteredSPL)+' dB needs '+show(demand)+' W/ch, versus '+show(available)+' W/ch documented '+sourceType+' output ('+db(shortfallDb)+' dB short).'
      : 'Why peak capacity is not verified: '+db(enteredSPL)+' dB needs '+show(demand)+' W/ch, above '+show(available)+' W/ch continuous output. Burst capacity is unknown.';
    guide.append(reason);
    const actions=document.createElement('ul');
    const addAction=description=>{
      const li=document.createElement('li');
      li.textContent=description;
      actions.append(li);
    };
    if(Number.isFinite(distance)&&distance>0){
      const closer=distance*Math.sqrt(available/demand);
      if(closer>=3){
        // Round down, not up, so display rounding cannot understate demand.
        const targetFeet=Math.floor(closer*10)/10;
        addAction('Sit closer: from '+show(distance)+' ft to about '+show(targetFeet)+' ft. The simplified distance model predicts roughly '+show(available)+' W/ch would then be needed for the same level.');
      }else addAction('Sit closer to reduce the estimated demand. Reaching this particular target by distance alone could require an impractically near seat.');
    }
    addAction('Lower the '+(isPeak?'peak':'average')+' target by about '+db(shortfallDb)+' dB, to roughly '+db(boundarySPL)+' dB SPL. If average and peak are linked, adjust both to match how loudly you really listen.');
    if(verdict==='fail')
      addAction('For equipment changes, look for about '+db(shortfallDb)+' dB higher comparable speaker sensitivity or a verified '+sourceType+' rating of at least '+show(demand)+' W/ch at this load.');
    guide.append(actions);
    // A maximum of one saved amp and one saved speaker suggestion. They are
    // evidence-backed model leads, not a shopping list or compatibility proof.
    if(isPeak&&verdict==='fail'&&typeof systemCheckGear!=='undefined'){
      const pick=window.systemCheckHeadroomAlternatives?.suggestions?.({
        catalog:systemCheckGear,
        speakerModel:field('speakerModel').value.trim(),
        ampModel:field('ampModel').value.trim(),
        sensitivity:num('sensitivity'),basis:field('basis').value,load,
        distance,room:num('room')||0,pair:Number(field('speakers').value),
        average,peak,averageWatts:averageW,peakWatts:peakW,
        amplifierRatings:entries
      });
      if(pick){
        const alternatives=document.createElement('div');
        alternatives.className='sc-headroom-model-options';
        const title=document.createElement('h6');
        title.textContent='Equipment alternatives from saved specifications';
        alternatives.append(title);
        const list=document.createElement('ul');
        const addGear=(kind,option)=>{
          if(!option)return;
          const li=document.createElement('li');
          li.append(kind+' ');
          if(typeof option.url==='string'&&option.url.startsWith('https://')){
            const a=document.createElement('a');
            a.href=option.url;
            a.target='_blank';
            a.rel='noopener noreferrer';
            a.textContent=option.model;
            li.append(a);
          }else li.append(option.model);
          li.append(' · '+option.note);
          list.append(li);
        };
        addGear('Keep speakers, change amplifier:',pick.amplifiers[0]);
        addGear('Keep amplifier, change speakers:',pick.speakers[0]);
        if(list.children.length)alternatives.append(list);
        else {
          const none=document.createElement('p');
          none.textContent='No saved model meets all our current documentation checks for this target. This is not proof that no suitable equipment exists.';
          alternatives.append(none);
        }
        guide.append(alternatives);
      }
    }
    const caution=document.createElement('p');
    caution.className='sc-headroom-adjustments-note';
    caution.textContent=verdict==='unverified'
      ? 'These changes reduce modeled demand relative to the continuous rating; they cannot establish actual short-burst capability.'
      : 'These changes bring demand toward the published rating, not a guaranteed distortion-free level. Room response, speaker power handling and the actual amplifier test conditions still matter.';
    guide.append(caution);
    row.append(guide);
  }

  function metricLine(row, label, demand, enteredSPL, chosen, duration, classification, testLoadForMetric) {
    const title = document.createElement('p');
    title.className = 'sc-load-metric-title';
    title.textContent = label + ' · Required ' + show(demand) + ' W/ch';
    row.append(title);

    if (!chosen) {
      // Required watts are already shown. If no comparable amplifier
      // rating exists, omit the capacity verdict and headroom commentary.
      return { code: 'not_assessed', projected: false };
    }

    const available = chosen.watts;
    const covers = coversDemand(demand, available);
    const dbMargin = 10 * Math.log10(available / demand);
    const reserve = (1 - demand / available) * 100;
    const sourceType = chosen.source.type === 'burst' ? 'short-burst' : 'continuous';
    const sourceBasis = chosen.interpolated
      ? 'calculated between ' + show(chosen.lower.watts) + ' W at ' + show(chosen.lower.load)
        + ' Ω and ' + show(chosen.upper.watts) + ' W at ' + show(chosen.upper.load) + ' Ω'
      : 'entered ' + sourceType + ' rating at ' + show(chosen.source.load) + ' Ω';

    let statusText;
    let verdict;
    if (!covers && classification === 'peak' && chosen.source.type !== 'burst') {
      verdict = 'unverified';
      statusText = 'Unverified · peak exceeds continuous rating';
    } else if (chosen.interpolated) {
      // Interpolated power that covers the demand earns a pass. The value
      // remains labelled as calculated, not a published rating at this load.
      // An interpolated shortfall remains an estimate, not a proven clip.
      verdict = covers ? 'pass' : 'estimate';
      statusText = covers ? 'Pass · interpolated power covers target' : 'Estimated power below target';
    } else {
      verdict = covers ? 'pass' : 'fail';
      statusText = covers ? 'Pass' : 'Fail';
    }

    const badge = document.createElement('p');
    badge.className = 'sc-load-verdict sc-load-verdict--' + verdict;
    badge.textContent = statusText;
    row.append(badge);

    const supplied = document.createElement('p');
    supplied.className = 'sc-load-capacity';
    supplied.textContent = (chosen.interpolated ? 'Interpolated: ' : 'Published / entered: ')
      + show(available) + ' W/ch · ' + sourceBasis;
    row.append(supplied);
    const conditions = chosen.source.conditions?.trim();
    if (!chosen.interpolated && conditions) {
      const qualification = document.createElement('p');
      qualification.className = 'sc-load-test-conditions';
      qualification.textContent = 'Power-rating test conditions: ' + conditions
        + '. These qualify the rated watts; they do not predict distortion at your listening level.';
      row.append(qualification);
    }

    const headroom = document.createElement('p');
    headroom.className = 'sc-load-headroom';
    const pct = Math.abs(reserve) < .05 ? 0 : reserve;
    const decibels = Math.abs(dbMargin) < .05 ? 0 : dbMargin;
    const signedDb = (decibels > 0 ? '+' : '') + db(decibels);
    const signedPct = (pct > 0 ? '+' : '') + powerPercent(pct / 100);
    headroom.textContent = (chosen.interpolated ? 'Estimated headroom: ' : 'Headroom relative to rating: ')
      + signedDb + ' dB · ' + signedPct
      + (pct >= 0 ? ' of available power in reserve' : ' (needs ' + powerPercent(-pct / 100) + ' more power)');
    row.append(headroom);

    if (!covers && !chosen.interpolated) {
      const boundary = document.createElement('p');
      boundary.className = 'sc-load-boundary';
      const estimatedSPL = enteredSPL + dbMargin;
      const limitLabel = chosen.projected ? 'Projected voltage-equivalent boundary'
        : chosen.source.type === 'burst' ? 'At the entered short-burst rating, estimated level boundary'
        : 'At the entered continuous rating, estimated level boundary';
      boundary.textContent = limitLabel + ': about ' + db(estimatedSPL)
        + ' dB SPL at the assumed seat, versus ' + db(enteredSPL) + ' dB target ('
        + db(Math.abs(dbMargin)) + ' dB short). '
        + (chosen.source.type === 'burst' && !chosen.projected
          ? 'This is the rated-power threshold, not an independently measured clipping point.'
          : chosen.projected
            ? 'This extrapolation is not a measured clipping threshold.'
            : 'Actual short-burst clipping level is unknown without a burst test.');
      row.append(boundary);
    }
    return { code: verdict, projected: chosen.projected, classification, verdict, demand, available, enteredSPL, sourceType, covers };
  }

  // A pass for the average is never a pass for the whole listening goal.
  // Direct short-burst shortfalls are failures; missing burst evidence is
  // unverified, not a proven clip or a green light.
  function combinedVerdict(averageResult, peakResult, speakerConcern) {
    const averageCode = averageResult?.code;
    const peakCode = peakResult?.code;
    const averageFailed = averageCode === 'fail';
    const peakFailed = peakCode === 'fail';
    const footer = speakerConcern ? ' Speaker power-handling concerns are shown below.' : '';
    if (averageFailed || peakFailed) {
      const label = averageFailed && peakFailed ? 'Average and peak targets not met'
        : peakFailed ? 'Peak target not met' : 'Average target not met';
      const detail = peakFailed && !averageFailed
        ? (averageCode === 'pass'
          ? 'The average demand fits the entered rating, but the requested musical peaks exceed the documented short-burst capacity. This setup does not meet the full listening target.'
          : 'The documented short-burst rating is below the required musical peaks. The average comparison is shown separately, and the full listening target is not met.')
        : averageFailed && !peakFailed
          ? 'The average demand exceeds the entered continuous rating. A separate short-burst result cannot make sustained demand pass.'
          : 'Both average and musical-peak demands exceed the corresponding entered ratings.';
      return { code: 'fail', label, detail: detail + footer };
    }
    if (averageCode === 'unverified' || peakCode === 'unverified') {
      return { code: 'unverified', label: 'Peak headroom not verified',
        detail: 'The requested musical peak exceeds the continuous rating, and no comparable short-burst rating establishes the needed capacity. An average-level pass does not verify musical peaks.' + footer };
    }
    if (averageCode === 'not_assessed' || peakCode === 'not_assessed') {
      return { code: 'not_assessed', label: 'Full listening target not assessed',
        detail: 'The entered ratings do not establish both required power comparisons.' + footer };
    }
    if (averageCode === 'estimate' || peakCode === 'estimate') {
      return { code: 'estimate', label: 'Estimated power below target at this load',
        detail: 'The interpolated available power falls below at least one requested level. This is a calculated shortfall, not a directly measured clipping limit.' + footer };
    }
    const usedInterpolation = Boolean(averageResult?.projected || peakResult?.projected);
    if (speakerConcern) return { code: 'caution', label: 'Amplifier power meets targets · check speaker handling',
      detail: 'Average and peak power demands fit the entered amplifier ratings' +
        (usedInterpolation ? ' using interpolated wattage at this speaker load' : '') +
        ', but a documented speaker power-handling concern remains.' };
    if (usedInterpolation) return { code: 'pass', label: 'Pass · average and peak power targets met',
      detail: 'Both power demands fit the interpolated amplifier wattage at this speaker load. The calculation uses published ratings at neighboring impedances; the interpolated value is not a separate manufacturer measurement.' };
    return { code: 'pass', label: 'Average and peak power targets met',
      detail: 'Both demands fit the corresponding entered amplifier ratings at this speaker load. This compares rated watts, not measured distortion or real-room maximum sound level.' };
  }

  let hasDefinitiveFailure = false;
  let overallResult = null;

  for (const testLoad of testLoads) {
    const actual = testLoad === load;
    const card = document.createElement('article');
    card.className = 'sc-load-card' + (actual ? ' sc-load-card--yours' : ' sc-load-card--estimate');
    const name = document.createElement('h4');
    name.className = 'sc-load-heading';
    name.textContent = 'Your Speakers';
    card.append(name);
    const subtitle = document.createElement('p');
    subtitle.className = 'sc-load-subheading';
    subtitle.textContent = show(testLoad) + ' Ω nominal speaker load you entered';
    card.append(subtitle);
    const overall = document.createElement('div');
    overall.className = 'sc-overall-verdict';
    if (mode === 'check' && entries.length) card.append(overall);

    const avgDemand = averageV === null ? null : averageV ** 2 / testLoad;
    const peakDemand = peakV ** 2 / testLoad;
    const cont = chooseRating(testLoad, 'continuous');
    const burst = chooseRating(testLoad, 'burst');
    const projectedCont = cont ? null : interpolateRating(testLoad, 'continuous');
    const projectedBurst = burst ? null : interpolateRating(testLoad, 'burst');
    const loadRange = projectedCont;
    if (loadRange && mode === 'check') {
      const notice = document.createElement('p');
      notice.className = 'sc-load-range-info';
      notice.textContent = show(testLoad) + ' Ω lies between published '
        + show(loadRange.lower.load) + ' Ω and ' + show(loadRange.upper.load)
        + ' Ω continuous test loads. '
        + 'The wattage shown below is interpolated rather than directly measured at this impedance.';
      card.append(notice);
    }

    const items = document.createElement('div');
    items.className = 'sc-load-metrics';
    card.append(items);

    let avgAssessment=null;
    if (avgDemand !== null) {
      const avgItem = document.createElement('div');
      avgItem.className = 'sc-load-metric';
      avgAssessment = metricLine(avgItem, 'Average', avgDemand, average,
        directRating(cont) || projectedCont, 'continuous', 'average', testLoad);
      items.append(avgItem);
      if (avgAssessment.code === 'fail') hasDefinitiveFailure = true;
    }

    const peakItem = document.createElement('div');
    peakItem.className = 'sc-load-metric';
    let peakRating;
    // Prefer verified short-burst data for musical peaks. When the precise
    // load was not bench-tested, same-duration burst tests on either side of
    // the nominal load can provide an explicitly labelled interpolation.
    // Do not discard that evidence just because continuous watts happen to
    // be published at the exact speaker impedance.
    if (burst) peakRating = directRating(burst);
    else if (projectedBurst) peakRating = projectedBurst;
    else peakRating = directRating(cont) || projectedCont;

    const peakAssessment = metricLine(peakItem, 'Short peaks', peakDemand, peak, peakRating,
      'short-burst or continuous', 'peak', testLoad);
    items.append(peakItem);
    if (peakAssessment.code === 'fail') hasDefinitiveFailure = true;

    // One collapsed explanation per result card, even if average AND peak
    // miss their ratings. Peak advice takes priority when both are short.
    const needsAdvice=a=>a&&(a.code==='fail'||a.code==='unverified');
    const selectedAdvice=needsAdvice(peakAssessment)?peakAssessment:
      needsAdvice(avgAssessment)?avgAssessment:null;
    if(selectedAdvice)explainMissedTarget(card,selectedAdvice);
    const speakerConcern = actual ? appendSpeakerPowerSafety(card, { peakW, averageW }) : false;
    if (mode === 'check' && entries.length) {
      const combined = combinedVerdict(avgAssessment, peakAssessment, speakerConcern);
      overall.className = 'sc-overall-verdict sc-overall-verdict--' + combined.code;
      const heading = document.createElement('strong');
      heading.textContent = combined.label;
      const explanation = document.createElement('p');
      explanation.textContent = combined.detail;
      overall.append(heading, explanation);
      overallResult = combined;
    }
    stack.append(card);
  }

  body.append(section);
  if (hasDefinitiveFailure) addText('p',
    'A listening-level shortfall is not proof of an electrically incompatible speaker/amplifier pair.');
  return overallResult;
}

function calculate() {
  const mode = field('mode').value;
  const load = num('load');
  const enteredRatings = mode === 'check' ? readRatings() : [];
  const entries = enteredRatings.filter(rating => rating.load !== 2 || load === 2);
  const target = field('targetMode').value;
  const average = target === 'peak' ? null : num('average');
  const peak = num('peak');
  if (average !== null && peak < average) throw new Error('Enter a peak level at or above the average level.');
  if (peak > 135) throw new Error('Use a peak target of 135 dB SPL or less for this model.');
  const minimum = num('minimum');
  const maximum = num('maximum');
  if (Number.isFinite(maximum) && Number.isFinite(minimum) && maximum < minimum) throw new Error('Maximum impedance must be at or above minimum impedance.');
  const sensitivity = num('sensitivity');
  const distance = num('distance');
  const room = num('room') || 0;
  const pair = Number(field('speakers').value);
  const reference = field('basis').value === 'voltage' ? 2.83 : Math.sqrt(load);
  const referenceAtSeat = sensitivity - 20 * Math.log10(distance / referenceFeet) + room + pair;
  const voltageAt = spl => reference * 10 ** ((spl - referenceAtSeat) / 20);
  const peakV = voltageAt(peak);
  const averageV = average === null ? null : voltageAt(average);
  const peakW = peakV ** 2 / load;
  const averageW = averageV === null ? null : averageV ** 2 / load;
  const rows = [[db(peak) + ' dB peak', show(peakW) + ' W', show(peakV) + ' V', show(peakV / load) + ' A']];
  if (averageV !== null) rows.unshift([db(average) + ' dB average', show(averageW) + ' W', show(averageV) + ' V', show(averageV / load) + ' A']);
  status.textContent = mode === 'upgrade' ? 'Here’s the output to look for at your seat.' : 'Here’s what your speakers ask for at your seat.';
  const overall = summarizePower({ mode, entries, load, minimum, distance, peakV, averageV, peakW, averageW, average, peak });
  if (overall) status.textContent = overall.label + '. ' + overall.detail;
  addText('h3','What should I do next?');
  addText('p',mode==='upgrade'?'Look for an amplifier with documented output at your speakers’ load. These estimated requirements are a starting point, not a safety guarantee.':!overall?'Find the published amplifier power rating for your speakers’ impedance and enter its test conditions.':overall.code==='fail'||overall.code==='estimate'?'Try a lower listening level or a shorter distance and calculate again. If you cannot change either, compare an amplifier with more documented output at the supported speaker load, or speakers that need less power.':overall.code==='unverified'||overall.code==='not_assessed'?'Keep your equipment for now. Find a published rating at the missing load or duration before deciding you need another amplifier.':overall.code==='caution'?'The amplifier meets the entered targets, but the speakers have a separate power-handling concern. Review that warning before raising the volume.':'The entered ratings cover the estimated listening target. No power-related reason to replace the amplifier has been established; the actual speaker load and connections must still be suitable.');
  if (minimum > 0) {
    const hz = num('minimumHz');
    const phase = num('phase');
    addText('h3', 'What the speaker’s impedance dip means');
    addText('p', 'At ' + show(minimum) + ' Ω' + (hz ? ' near ' + show(hz) + ' Hz' : '') + ', a peak at the target voltage could ask for about ' + show(peakV / minimum) + ' A, compared with ' + show(peakV / load) + ' A at the speaker’s nominal rating.' + (Number.isFinite(phase) ? ' The entered phase is ' + show(phase) + '°. The amp can face extra stress from a reactive load.' : ''));
  } else if (Number.isFinite(num('minimumHz')) || Number.isFinite(num('phase'))) {
    addText('p', 'Add the minimum measured impedance to use its frequency or phase.');
  }
  if (room || pair) {
    addText('p', 'Your room and speaker settings shift the estimate by ' + db(room + pair) + ' dB combined. With those settings at zero, the same peak would call for about ' + show(peakW * 10 ** ((room + pair) / 10)) + ' W per channel.');
  }
  if (mode === 'check') {
    curveReading(peakV, averageV, load);
    renderConnections(peakV, enteredRatings, load);
  }
  const summaryCount = body.children.length;
  body.append(table(['Listening goal', 'Power/ch.', 'Voltage RMS', 'Current RMS'], rows));
  addText('p', 'The watt and current estimates use ' + show(load) + ' Ω nominal as a fixed load. Assumed seat distance: ' + show(distance) + ' ft. Speaker summation: +' + pair + ' dB. Room adjustment: ' + room + ' dB.');
  if (!Number.isFinite(minimum) && field('speakerModel').value.trim()) {
    const paragraph = addText('p', 'A measured impedance dip can help check how much current this speaker could ask for. ');
    paragraph.append(searchLink('Find an impedance measurement', field('speakerModel').value.trim(), 'speaker measured impedance minimum phase'));
  }
  if (mode === 'check') {
    addText('h3', 'Compare with your amplifier');
    if (!entries.length) addText('p', 'Add a wattage and its test load to compare your amplifier against this demand.');
    if (entries.length) {
      const lines = document.createElement('ul');
      for (const rating of entries) {
        const { watts, load: testLoad, type, conditions } = rating;
        const maxV = Math.sqrt(watts * testLoad);
        const label = type === 'continuous' ? 'continuous' : type === 'burst' ? 'short-burst' : 'duration unspecified';
        let line = show(watts) + ' W into ' + show(testLoad) + ' Ω (' + label + ') implies ' + show(maxV) + ' V RMS. The speaker model estimates ' + db(referenceAtSeat + 20 * Math.log10(maxV / reference)) + ' dB at the seat at that voltage. ';
        line += 'The peak target corresponds to ' + show(peakV ** 2 / testLoad) + ' W at this load.';
        if (averageV !== null && type === 'continuous') line += ' The average target corresponds to ' + show(averageV ** 2 / testLoad) + ' W.';
        if (conditions) line += ' Entered test conditions: ' + conditions + '.';
        if (testLoad !== load) line += ' This rating uses a different load from your speaker’s nominal impedance.';
        const item = document.createElement('li');
        item.textContent = line;
        appendRatingSource(item, rating);
        if (testLoad > load && field('ampModel').value.trim()) {
          item.append(' ', searchLink('Find a lower-load amp test',
            field('ampModel').value.trim(), 'amplifier continuous power test '+show(load)+' ohm load'));
        }
        lines.append(item);
      }
      body.append(lines);
    }
  }
  addText('h3', 'If you want more headroom');
  addText('p', 'For about 3 dB more room for loud peaks (roughly double the required clean power), look for about ' + show(peakW * 10 ** .3) + ' W into the same load. Speakers rated 3 dB more sensitive on the same basis would cut the estimated power needed for your current goal roughly in half.');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Show the math and test conditions';
  details.append(summary, ...Array.from(body.children).slice(summaryCount));
  body.append(details);
}

const presetFields = {
  speaker: ['sensitivity', 'basis', 'load', 'minimum', 'minimumHz', 'phase', 'maximum', ...speakerPowerFields],
  amp: ['inputZ', 'inputSensitivity', 'gain', 'outputZ', 'curveLoad', 'curveHz', 'curveType', 'curve'],
  source: ['sourceVoltage', 'sourceZ']
};

function normalizeSpeakerPresetModel(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\bv[.\s]*(\d+)\b/g, 'v$1')
    .replace(/\s*\((?:original|us\/canada)\)$/, '')
    .trim();
}

function findExactSpeakerPresetIndex(value, options) {
  const model = normalizeSpeakerPresetModel(value);
  if (!model) return -1;
  // Only exact unambiguous matches. Never confuse revisions such as RP-600M and RP-600M II.
  const matches = options.reduce((indexes, gear, i) =>
    normalizeSpeakerPresetModel(gear.model) === model ? indexes.concat(i) : indexes, []);
  return matches.length === 1 ? matches[0] : -1;
}

function mountGearPresets(catalog) {
  const selections = new URLSearchParams(location.search);
  for (const picker of document.querySelectorAll('[data-gear]')) {
    const kind = picker.dataset.gear;
    const options = catalog[kind];
    if (!options?.length) continue;
    const select = picker.querySelector('select');
    const note = picker.querySelector('p');
    options.forEach((gear, index) => select.add(new Option(gear.model, String(index))));
    picker.hidden = false;

    select.addEventListener('change', () => {
      const gear = select.value === '' ? null : options[Number(select.value)];
      note.replaceChildren();
      if (!gear) {
        if (kind === 'speaker' || kind === 'amp') {
          // Keep manually edited values when a model is changed or cleared.
          for (const name of presetFields[kind]) {
            const input = field(name);
            const stored = input.dataset.presetValue;
            if (stored !== undefined && input.value === stored) {
              input.value = name === 'basis' ? 'voltage' : name === 'curveType' ? 'THD+N' : '';
            }
            delete input.dataset.presetValue;
            delete input.dataset.powerSourceUrl;
          }
          if (kind === 'speaker') {
            const provenance = document.querySelector('#speaker-power-provenance');
            if (provenance) provenance.textContent = 'No saved power specification selected. Enter published values for the exact speaker model; unknown categories remain blank.';
          } else {
            // Only catalogue-sourced rows are removed, not manually edited ratings.
            for (const row of Array.from(ratings.children)) {
              if (row.dataset.sourceUrl) row.remove();
            }
            if (!ratings.children.length) addRating();
            const panel = document.querySelector('#amp-distortion-research');
            if (panel) panel.textContent = 'No amplifier preset selected. Enter verified test values manually; published THD limits are not measured distortion curves.';
          }
        }
        return;
      }
      for (const name of presetFields[kind] || []) {
        const fallback = name === 'basis' ? 'voltage' : name === 'curveType' ? 'THD+N' : '';
        const control = field(name);
        control.value = gear.values?.[name] ?? fallback;
        if (kind === 'speaker' || kind === 'amp') control.dataset.presetValue = control.value;
      }
      if (kind === 'speaker') {
        const powerNote = document.querySelector('#speaker-power-provenance');
        for (const name of speakerPowerFields) {
          const powerInput = field(name);
          delete powerInput.dataset.powerSourceUrl;
          if (gear.values?.speakerPowerSource && Number.isFinite(gear.values[name])) {
            powerInput.dataset.powerSourceUrl = gear.values.speakerPowerSource;
          }
        }
        if (powerNote) {
          powerNote.replaceChildren();
          const available = speakerPowerFields.filter(name => Number.isFinite(gear.values?.[name]));
          powerNote.append(available.length
            ? available.length + ' published power-related value' + (available.length === 1 ? '' : 's') + ' filled. '
              + (gear.values?.speakerPowerNote || 'See the exact published rating and its test conditions.')
            : 'No published power-related values currently stored for this exact model. Leave unknown fields blank or enter sourced figures manually.');
          if (gear.values?.speakerPowerSource) {
            const link = document.createElement('a');
            link.href = gear.values.speakerPowerSource;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Read published source';
            powerNote.append(' ', link);
          }
        }
      }
      if (kind === 'amp') {
        ratings.replaceChildren();
        gear.ratings.forEach(rating => addRating(...rating, gear.url));
        const researchPanel = document.querySelector('#amp-distortion-research');
        if (researchPanel) {
          researchPanel.replaceChildren();
          const research = gear.distortionResearch;
          const message = document.createElement('span');
          message.textContent = research
            ? 'Independent distortion plots located. Graph coordinates are NOT auto-entered: '
              + research.note + ' '
            : 'The preset fills available published rating conditions and electrical inputs. No independently verified numeric distortion curve is stored for this model. ';
          researchPanel.append(message);
          if (research) {
            const link = document.createElement('a');
            link.href = research.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = research.label + ' ↗';
            researchPanel.append(link);
          }
        }
      }
      if (kind === 'speaker' || kind === 'amp') {
        const model = field(kind + 'Model');
        model.value = gear.model.replace(/ \(US\/Canada\)$/, '');
        model.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const source = document.createElement('a');
      source.href = gear.url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'View source';
      if (kind === 'headphone' && gear.values?.sensitivity) {
        const { load, sensitivity, basis } = gear.values;
        const reference = basis === 'power' ? '1 mW' : '1 V RMS';
        note.append(show(load) + ' Ω nominal, ' + show(sensitivity) + ' dB SPL at ' + reference + '. ');
      }
      note.append(gear.note + ' ', source);
      if (gear.extra) {
        const more = source.cloneNode();
        more.textContent = gear.extra[0];
        more.href = gear.extra[1];
        note.append(' · ', more);
      }
      if (kind === 'amp' && gear.distortionResearch) {
        const lab = document.createElement('a');
        lab.href = gear.distortionResearch.url;
        lab.target = '_blank';
        lab.rel = 'noopener noreferrer';
        lab.textContent = 'Read independent distortion measurements ↗';
        note.append(' · ', lab);
      }
      const compare = document.createElement('a');
      compare.href = '/system-check/compare/?' + new URLSearchParams({ type: kind, left: gear.model });
      compare.textContent = 'Compare this gear';
      note.append(' · ', compare);
    });

    if (kind === 'speaker' || kind === 'amp') {
      const modelInput = field(kind + 'Model');
      const suggestions = document.querySelector(kind === 'speaker' ? '#speaker-model-suggestions' : '#amp-model-suggestions');
      if (suggestions) {
        suggestions.replaceChildren(...options.map(gear => new Option(gear.model, gear.model)));
      }
      modelInput.addEventListener('input', () => {
        const index = findExactSpeakerPresetIndex(modelInput.value, options);
        if (index >= 0) {
          if (select.value !== String(index)) {
            select.value = String(index);
            select.dispatchEvent(new Event('change', { bubbles: true }));
          }
          return;
        }
        if (select.value !== '') {
          select.value = '';
          select.dispatchEvent(new Event('change', { bubbles: true }));
          if (modelInput.value.trim()) note.textContent = 'No exact saved preset match. Enter this model’s published specifications manually or choose a model from the suggestions.';
        }
      });
    }

    const selected = (kind === 'speaker' || kind === 'amp')
      ? findExactSpeakerPresetIndex(selections.get(kind), options)
      : options.findIndex(gear => gear.model === selections.get(kind));
    if (selected >= 0) {
      select.value = String(selected);
      select.dispatchEvent(new Event('change'));
      const details = picker.closest('details');
      if (details) details.open = true;
    } else if ((kind === 'speaker' || kind === 'amp') && selections.get(kind)?.trim()) {
      // Carry identity through without inventing another model's watts,
      // impedance, sensitivity or test conditions.
      const modelName = selections.get(kind).trim().slice(0, 120);
      const input = field(kind + 'Model');
      input.value = modelName;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      note.textContent = 'Model carried over: ' + modelName + '. No exact saved preset is available. Enter this model’s published figures before calculating.';
      const details = picker.closest('details');
      if (details) details.open = true;
    }
  }
}

// Distinguish a visitor-edited value from one copied out of a saved preset.
for (const kind of ['speaker', 'amp']) {
  for (const name of presetFields[kind]) {
    field(name).addEventListener('input', () => delete field(name).dataset.presetValue);
  }
}

for (const name of speakerPowerFields) {
  field(name).addEventListener('input', () => {
    delete field(name).dataset.powerSourceUrl;
    const provenance = document.querySelector('#speaker-power-provenance');
    if (provenance && !speakerPowerFields.some(item => field(item).dataset.powerSourceUrl)) {
      provenance.textContent = 'Power-handling values edited manually. Verify them against the exact model’s manufacturer documentation.';
    }
  });
}
// Listening Builder can embed the existing calculator with exact model identities,
// seat distance and clearly illustrative listening targets. Never invent gear specs.
const builderParams=new URLSearchParams(location.search);
if(builderParams.get('embedded')==='1')document.body.classList.add('sc-embedded');
const builderDistance=Number(builderParams.get('distanceFt'));
if(builderParams.has('distanceFt')&&Number.isFinite(builderDistance)&&builderDistance>=0.5&&builderDistance<=300)
  field('distance').value=String(builderDistance);
if (typeof systemCheckGear !== 'undefined') mountGearPresets(systemCheckGear);

// Accept model-aware Builder links without overriding a matching factory preset.
// URL parameters are editable/unverified transfer values, not independent
// certification of manufacturer performance.
function applySourceAwareBuilderTransfer() {
  const q=builderParams;
  if(!['distance','distanceFt','speaker','amp','average','gap','peak','builderSensitivity','builderAmpWatts'].some(key=>q.has(key)))return;
  const bounded=(key,low,high)=>{
    const raw=q.get(key);
    if(raw===null||!raw.trim())return null;
    const n=Number(raw);
    return Number.isFinite(n)&&n>=low&&n<=high?n:null;
  };
  const distance=bounded('distance',0.5,300)??bounded('distanceFt',0.5,300);
  if(distance!==null)field('distance').value=String(distance);
  const peak=bounded('peak',20,135),average=bounded('average',20,135);
  if(peak!==null)field('peak').value=String(peak);
  if(average!==null)field('average').value=String(average);
  if(peak!==null&&average!==null&&peak>=average&&peak-average<=50)
    field('gap').value=String(peak-average);
  else {
    const gap=bounded('gap',0,50);
    if(gap!==null)field('gap').value=String(gap);
  }
  const speakerChoice=document.querySelector('[data-gear="speaker"] select');
  const speakerModel=String(q.get('speaker')||'').slice(0,120);
  if(speakerModel&&speakerChoice?.value==='')field('speakerModel').value=speakerModel;
  const sensitivity=bounded('builderSensitivity',40,130);
  const load=bounded('builderLoad',0.5,32);
  if(speakerChoice?.value===''&&speakerModel&&sensitivity!==null&&load!==null&&q.get('builderBasis')==='power'){
    field('speakerModel').value=speakerModel;
    field('sensitivity').value=String(sensitivity);
    field('basis').value='power';
    field('load').value=String(load);
    const note=document.getElementById('gear-speaker-note');
    if(note)note.textContent='Values transferred from the Builder, not independently re-certified here. Confirm the exact speaker revision and manufacturer specification.';
  }
  const ampChoice=document.querySelector('[data-gear="amp"] select');
  const ampModel=String(q.get('amp')||'').slice(0,120);
  if(ampModel&&ampChoice?.value==='')field('ampModel').value=ampModel;
  const watts=bounded('builderAmpWatts',0.001,100000),ohms=bounded('builderAmpOhms',0.5,32);
  if(ampChoice?.value===''&&ampModel&&watts!==null&&ohms!==null){
    field('ampModel').value=ampModel;
    ratings.replaceChildren();
    addRating(watts,ohms,'continuous','Builder-transferred rating; verify source and test conditions');
  }
  if(average!==null){
    field('targetMode').value='both';levelAnchor='average';sync();
  }
  const note=document.getElementById('builder-handoff-note');
  if(note){
    note.hidden=false;
    note.textContent='Loaded the available equipment and listening values from the Builder. Check each specification and adjust your exact listening targets before relying on a result.';
  }
}
applySourceAwareBuilderTransfer();

if (!ratings.children.length) addRating();
sync();
field('targetMode').addEventListener('change', () => {
  if (field('targetMode').value === 'peak') levelAnchor = 'peak';
  sync();
});
for (const name of ['peak', 'average']) {
  field(name).addEventListener('input', () => {
    levelAnchor = name;
    syncLevels();
  });
}
field('gap').addEventListener('input', syncLevels);
for (const option of field('mode')) option.addEventListener('change', sync);
document.querySelector('#add-rating').addEventListener('click', () => addRating().querySelector('input').focus());
document.querySelector('#example').addEventListener('click', () => {
  // When the visitor already chose models, the lesson example changes ONLY
  // listening targets. It must not replace actual model specs with fictional
  // speaker sensitivity or fictional amplifier power figures.
  const modelSelected=['speaker','amp'].some(kind=>field(kind+'Model').value.trim());
  if(modelSelected){
    levelAnchor='average';
    field('targetMode').value='both';
    field('average').value=87;
    field('gap').value=15;
    sync();
    form.requestSubmit();
    return;
  }
  form.reset();
  for (const note of document.querySelectorAll('[data-gear] p')) note.replaceChildren();
  levelAnchor = 'average';
  field('sensitivity').value = 89;
  field('basis').value = 'voltage';
  field('average').value = 87;
  field('gap').value = 15;
  field('load').value = 8;
  for (const name of speakerPowerFields) {
    field(name).value = '';
    delete field(name).dataset.powerSourceUrl;
  }
  document.querySelector('#speaker-power-provenance').textContent = 'Fictional lesson example: no speaker power-handling specification has been assumed.';
  field('distance').value = 8;
  field('speakers').value = '3';
  ratings.replaceChildren();
  for (const [watts, load] of [[80, 8], [100, 4]]) {
    addRating(watts, load, 'continuous', 'Fictional lesson rating');
    addRating(watts, load, 'burst', 'Fictional lesson peak limit');
  }
  for (const links of form.querySelectorAll('.sc-searches')) links.replaceChildren();
  sync();
  form.requestSubmit();
});
let checkedOnce=false;
function refreshCheck(manual){
  checkedOnce=true;
  body.replaceChildren();
  if(!form.checkValidity()){status.textContent='Complete the required values to update this estimate. Do not rely on the previous result.';return;}
  try {
    calculate();
  } catch (error) {
    status.textContent = error.message;
    body.replaceChildren();
  }
  // Auto-calculated results in the Listening Builder must never move focus
  // from the selected build card to the embedded headroom iframe. The iframe
  // may finish loading well after the parent has scrolled to its first card.
  // Standalone System Check still focuses the result for keyboard users.
  if (manual&&builderParams.get('embedded') !== '1') output.focus();
}
form.addEventListener('submit',event=>{event.preventDefault();refreshCheck(true);});
form.addEventListener('change',()=>{if(checkedOnce)refreshCheck(false);});
form.addEventListener('input',()=>{if(checkedOnce){body.replaceChildren();status.textContent='Values changed. Finish editing or select Calculate to update this estimate.';}});

function runModelHandoff(){
  if(builderParams.get('autocheck')!=='1')return;
  // The Builder's consumer workflow prefers a published *single-speaker*
  // in-room sensitivity over anechoic reference when the SAME exact preset
  // supplies both. Never apply a second generic room gain on top of that.
  if(builderParams.get('preferRoom')==='1'){
    const selectedModel=builderParams.get('speaker');
    const speaker=(typeof systemCheckGear!=='undefined'?
      systemCheckGear?.speaker:[])?.find(x=>x.model===selectedModel);
    // The saved Titan v3 specification note contains BOTH published figures:
    // "86 dB anechoic (89 dB in room)". Parse only that explicit pairing.
    // Do not infer room gain from a lone anechoic figure or a speaker brand.
    const levels=String(speaker?.note||'').match(/(\d{2,3}(?:[.,]\d+)?)\s*dB\s*anechoic\s*\(\s*(\d{2,3}(?:[.,]\d+)?)\s*dB\s*in[\s-]?room\s*\)/i);
    const roomDb=levels?Number(levels[2].replace(',','.')):null;
    if(Number.isFinite(roomDb)&&roomDb>=40&&roomDb<=130){
      field('sensitivity').value=String(roomDb);
      field('room').value='0';
      const note=document.getElementById('gear-speaker-note');
      if(note){
        const anechoic=levels?Number(levels[1].replace(',','.')):null;
        note.append(document.createTextNode(' Builder listening estimate uses the published '+
          roomDb+' dB in-room sensitivity'+
          (Number.isFinite(anechoic)?' ('+anechoic+' dB anechoic reference)':'')+
          '; room adjustment remains 0 dB to prevent double counting. This is not a measurement of your actual room.'));
      }
    }
  }
  const avg=Number(builderParams.get('average')),gap=Number(builderParams.get('gap'));
  if(builderParams.has('average')&&Number.isFinite(avg)&&avg>=20&&avg<=110&&
     builderParams.has('gap')&&Number.isFinite(gap)&&gap>=0&&gap<=30&&avg+gap<=135){
    field('targetMode').value='both';
    field('average').value=String(avg);
    field('gap').value=String(gap);
    levelAnchor='average';
    sync();
  }
  const selected=kind=>{
    const picker=document.querySelector('[data-gear="'+kind+'"]');
    const choice=picker?.querySelector('select');
    return Boolean(choice&&choice.value!=='');
  };
  // The Builder has a broader approved equipment catalogue than the original
  // calculator presets. Verified-by-Builder fields transferred in the URL
  // remain visibly editable and must be usable for an actual calculation,
  // not just fill boxes without generating a result.
  const transferredSpeaker=builderParams.has('builderSensitivity')&&
    builderParams.get('builderBasis')==='power'&&
    field('speakerModel').value===builderParams.get('speaker')&&
    Number.isFinite(num('sensitivity'))&&Number.isFinite(num('load'));
  const transferredAmp=builderParams.has('builderAmpWatts')&&
    field('ampModel').value===builderParams.get('amp')&&
    readRatings().some(r=>r.type==='continuous'&&Number.isFinite(r.watts)&&r.watts>0);
  const complete=(selected('speaker')||transferredSpeaker)&&
    (selected('amp')||transferredAmp)&&
    Number.isFinite(num('sensitivity'))&&Number.isFinite(num('load'))&&
    Number.isFinite(num('distance'))&&readRatings().some(r=>r.type!=='unknown')&&
    form.checkValidity();
  if(complete){
    form.requestSubmit();
    if(body.children.length){
      if(builderParams.get('embedded')==='1')document.body.classList.add('sc-auto-result');
      return;
    }
  }
  // In the Builder, never show a made-up headroom result or an empty
  // preset picker. The full System Check remains available for manual specs.
  if(builderParams.get('embedded')==='1'){
    document.body.classList.add('sc-auto-result');
    status.textContent='Model-specific headroom has not been calculated.';
    body.replaceChildren();
    addText('p','The saved specifications do not establish the inputs required for this exact amplifier/speaker pairing. No example rating has been substituted.');
    const full=new URLSearchParams(builderParams);
    full.delete('embedded');
    full.delete('autocheck');
    const a=document.createElement('a');
    a.href='/system-check/?'+full.toString();
    a.textContent='Open System Check to inspect the models and enter published figures';
    body.append(a);
  }
}
runModelHandoff();
