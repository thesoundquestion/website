import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ownedHeadphoneReviews, headphoneReferences} from '../equipment/headphone-use-reviews.mjs';
import {ownedHeadphoneEvidence} from '../system-builder/owned-headphone-evidence.mjs';
import {sharedGearAsLegacyView} from '../system-builder/shared-gear-adapter.mjs';
const read = path => JSON.parse(readFileSync(new URL('../'+path, import.meta.url)));
const catalog = read('equipment/catalog.generated.json');
const reviews = read('equipment/entry-review-ledger.json').records;
const amp = catalog.records.find(r => r.model === 'JDS Labs Atom Amp 2');
for (const [id,review] of Object.entries(ownedHeadphoneReviews)) {
  test(id+' retains its reviewed reference in the owned headphone path', () => {
    const headphone = catalog.records.find(r => r.id === 'research/headphone/'+id);
    assert.equal(reviews[headphone.id].fingerprint,review.fingerprint);
    assert.ok(reviews[headphone.id].evidence.some(e => e.type === 'manufacturer'));
    const result = ownedHeadphoneEvidence(catalog,{headphone,source:amp});
    const specs = headphone.profiles.find(p => p.category === 'headphone').specifications;
    assert.equal(result.chain.reference.impedance,specs.nominalImpedanceOhms);
    assert.ok(result.chain.reference.impedance > 0);
    for (const row of result.chain.powerRatingsAtNominalLoad) assert.equal(row.loadOhms,specs.nominalImpedanceOhms);
    if (review.use === 'demand') {
      assert.equal(result.demand.status,'estimated_requirement');
      const expectedMw = specs.sensitivityBasis === 'dB_SPL_per_mW' ?
        10 ** ((95-specs.sensitivityDb)/10) : 1000 * 10 ** ((95-specs.sensitivityDb)/10) / specs.nominalImpedanceOhms;
      assert.ok(Math.abs(result.demand.milliwatts-expectedMw)<1e-9);
    } else {
      assert.equal(review.use,'load');
      assert.equal(result.demand,null);
    }
    assert.deepEqual(sharedGearAsLegacyView(headphone,'headphone').values,{});
    assert.equal(headphone.pricing.currentPrice,null);
    assert.equal(result.chain.checks.find(c => c.code === 'connector_evidence').status,'unverified');
    assert.equal(headphoneReferences({...headphone,id:'research/headphone/other'}).impedance,null);
  });
}
