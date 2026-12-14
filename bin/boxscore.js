#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {aggregateBatting} from '../src/index.js';

try {
  const [file, threshold, ...rest] = process.argv.slice(2);
  if (!file || rest.length || (threshold !== undefined && !/^\d+$/.test(threshold))) {
    throw new Error('Usage: baseball-boxscore-stats <boxscores.json> [minAtBats]');
  }
  const input = JSON.parse(readFileSync(file, 'utf8'));
  console.log(JSON.stringify(aggregateBatting(input, {minAtBats:Number(threshold ?? 0)}), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
