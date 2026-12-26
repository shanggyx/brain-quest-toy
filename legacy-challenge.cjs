// The original reports for 151 and 188 used the retired, two-part problems.
// Reopen a pre-migration save. Fresh runs now use different problems at those IDs.
const assert=require('node:assert/strict');
module.exports=async function openLegacyChallenge(page,id,name){
 await page.evaluate(()=>Saves.ready);
 await page.evaluate(id=>{
  level=Practice.legacy(id-Challenges.firstNew).level;
  route=[3];refreshPlan();CodeStage.choose=()=>id
 },id);
 await page.click('[data-act=start]');
 await page.evaluate(()=>{
  if(!Checkpoint.park())throw Error('Failed to create the checkpoint fixture');
  const state=read('run-v1',null);
  delete state.code.source;
  delete state.code.stdin;
  state.code.drafts={};
  state.code.caret=[0,0,'none'];
  save('run-v1',state)
 });
 await page.reload();
 await page.click('[data-act=resume]');
 assert.equal(await page.innerText('.oj-top strong'),(id+1)+'. '+name);
};
