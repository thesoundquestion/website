import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const lessons=[
 ['bass-extension','Bass extension describes how far down','low number on the box'],
 ['speaker-sensitivity','sensitivity helps us understand: how much sound','test conditions'],
 ['speaker-impedance','lower impedance draws more current','at the same voltage'],
 ['speaker-drivers','The crossover splits the music between them','whole speaker'],
 ['amplifier-power',"aren't necessarily going to sound different",'what load the amp was driving'],
 ['amplifier-distortion',"that's distortion",'test frequency']
];

for(const [slug,explanation,context] of lessons){
 test(slug+' begins with a direct, listening-focused explanation before the illustrative spec',()=>{
   const page=readFileSync(new URL('../decoder/'+slug+'/index.html',import.meta.url),'utf8');
   const lead=page.match(/<h1>[\s\S]*?<\/h1><p class="lead">([\s\S]*?)<\/p>/)?.[1];
   assert.ok(lead,slug+' lead paragraph is missing');
   assert.ok(lead.length>=180&&lead.length<=430,slug+' lead is either missing or too long');
   assert.ok(lead.includes(explanation),slug+' missing immediate plain-English explanation');
   assert.ok(lead.includes(context),slug+' does not connect the explanation to useful evidence');
   assert.ok(page.indexOf('<p class="lead">')<page.indexOf('dl-example-spec'),slug+' must explain before introducing specifications');
 });
}
