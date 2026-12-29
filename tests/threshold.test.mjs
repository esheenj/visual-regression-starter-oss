import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {assessPixels} from '../src/p3-diff.mjs';
import {renderPixelReport} from '../src/report.mjs';
function fixtures(size){
 const channels=Array(size*size*3).fill(0), base='P3\n'+size+' '+size+'\n255\n';
 const before=base+channels.join(' ');channels[0]=1;
 return [before,base+channels.join(' ')];
}
test('unrounded ratio decides boundaries while display stays rounded',()=>{
 for(const size of [32,128]){
  const [a,b]=fixtures(size),exact=100/(size*size);
  for(const [limit,verdict] of [[exact-0.00001,'REVIEW'],[exact,'PASS'],[exact+0.00001,'PASS']]){
   const result=assessPixels(a,b,{allowedPercentage:limit});
   assert.equal(result.verdict,verdict);
   assert.equal(result.percentage,Number(exact.toFixed(3)));
  }
 }
});
test('CLI rejects false pass and HTML report avoids false review from display rounding',()=>{
 const dir=mkdtempSync(join(tmpdir(),'p3-threshold-'));
 try{
  const [a,b]=fixtures(128),x=join(dir,'a.ppm'),y=join(dir,'b.ppm');
  writeFileSync(x,a);writeFileSync(y,b);
  for(const [limit,status] of [['0.006',1],['0.007',0]]){
   const run=spawnSync(process.execPath,['bin/check.mjs',x,y,'0',limit],{encoding:'utf8'});
   assert.equal(run.status,status,run.stderr);
   assert.equal(JSON.parse(run.stdout).percentage,0.006);
  }
  const [c,d]=fixtures(32);
  assert.equal(renderPixelReport(c,d,{allowedPercentage:0.0977}).result.verdict,'PASS');
  assert.equal(renderPixelReport(c,d,{allowedPercentage:0.0976}).result.verdict,'REVIEW');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
