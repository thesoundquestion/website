import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileIntake,identityKey} from '../scripts/reconcile-local-equipment-intake.mjs';
test('intake matches are non-admitting and preserve meaningful model suffixes',()=>{
 const c={records:[{id:'a',model:'WiiM Pro Plus (RCA)',aliases:[]},{id:'b',model:'PSB Image B5',aliases:[]}]};
 const out=reconcileIntake([{model:'WiiM Pro Plus',category:'streamer'},{model:'PSB Image B5',category:'passive_speaker'},{model:'Unknown',category:'speaker',disposition:'hold_incomplete_or_ambiguous'}],c);
 assert.deepEqual(out.map(r=>r.state),['variant_review','existing_identity_review','held']);
 assert.deepEqual(out[0].variantReview,['a']);
 assert.deepEqual(out[1].exactMatches,['b']);
 assert.notEqual(identityKey('SSL 2+'),identityKey('SSL 2'));
 assert.notEqual(identityKey('Wharfedale Diamond 121'),identityKey('Wharfedale Diamond 12.1'));
 assert.equal(reconcileIntake([{model:'PSB Image B5'},{model:'PSB Image-B5'}],c)[0].state,'variant_review');
});
