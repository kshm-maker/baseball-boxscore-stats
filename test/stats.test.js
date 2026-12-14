import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {aggregateBatting} from '../src/index.js';
const fixture = new URL('../examples/boxscores.json',import.meta.url);
const examples=JSON.parse(readFileSync(fixture,'utf8'));
const row=(gameId,playerId,ab,h)=>({gameId,playerId,ab,h});

test('aggregates hits and at bats, not the mean of game averages',()=>{
  const r=aggregateBatting(examples,{minAtBats:4});
  assert.equal(r.team.games,2);
  assert.equal(r.team.avg,.5);
  assert.equal(r.team.obp,8/16);
  assert.equal(r.team.slg,14/14);
  assert.equal(r.team.ops,1.5);
  assert.equal(r.players[0].avg,4/7);
  assert.equal(r.leaders[0].playerId,'batter-a');
});
test('eligibility and ties',()=>{
  const r=aggregateBatting([row('one','b',2,1),row('one','a',4,2),row('one','c',3,1)],{minAtBats:2});
  assert.deepEqual(r.leaders.map(x=>x.playerId),['a','b']);
  assert.equal(aggregateBatting(examples,{minAtBats:8}).leaders.length,0);
});
test('missing counts are unknown, while explicit zero is real',()=>{
  const r=aggregateBatting([row('a','p',4,0),row('b','p',2,null)]);
  assert.equal(r.team.h,null);
  assert.equal(r.team.avg,null);
  assert.equal(aggregateBatting([row('a','p',4,0)]).team.avg,0);
  assert.equal(aggregateBatting([row('a','p',0,0)]).team.avg,null);
  assert.equal(aggregateBatting([]).team.avg,null);
});
test('sacrifice flies affect OBP but do not enter batting average',()=>{
  assert.equal(aggregateBatting([{...row('a','p',3,1),bb:1,hbp:0,sf:1}]).team.obp,.4);
});
test('rejects invalid hits, duplicate rows, and invalid thresholds',()=>{
  assert.throws(()=>aggregateBatting([row('g','a',1,2)]),/inconsistent/);
  assert.throws(()=>aggregateBatting([{...row('g','a',3,1),hr:2}]),/inconsistent/);
  assert.throws(()=>aggregateBatting([row('g','a',3,-1)]),/nonnegative/);
  assert.throws(()=>aggregateBatting([examples[0],examples[0]]),/duplicate/);
  assert.throws(()=>aggregateBatting(examples,{minAtBats:-1}),/minAtBats/);
});
test('works via CLI and fails cleanly for malformed input',()=>{
  const cli=new URL('../bin/boxscore.js',import.meta.url);
  const good=spawnSync(process.execPath,[cli.pathname,fixture.pathname,'4'],{encoding:'utf8'});
  assert.equal(good.status,0);
  assert.equal(JSON.parse(good.stdout).team.avg,.5);
  const dir=mkdtempSync(join(tmpdir(),'boxscore-'));
  try {
    const broken=join(dir,'broken.json');
    writeFileSync(broken,'not json');
    const fail=spawnSync(process.execPath,[cli.pathname,broken],{encoding:'utf8'});
    assert.equal(fail.status,1);
    assert.notEqual(fail.stderr,'');
  } finally {rmSync(dir,{recursive:true,force:true});}
});
