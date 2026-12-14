# Baseball Boxscore Stats

Compute team and player batting totals from box scores without sending records
to a server. A small JavaScript library and command-line tool for scorekeepers,
amateur teams, and baseball stat-tracking apps.

## Run the example

Requires Node.js 20 or newer. No dependencies to install.

```sh
node bin/boxscore.js examples/boxscores.json 4
node --test
```

The example reports team AVG .500 and batter-a as the leader (4 hits in 7
at-bats). The final CLI argument is an optional minimum number of at-bats
for the batting leader. Any tied eligible leaders are returned.

## Use from JavaScript

```js
import { aggregateBatting } from './src/index.js';

const report = aggregateBatting([
  { gameId: 'g1', playerId: 'p1', ab: 4, h: 2 },
  { gameId: 'g2', playerId: 'p1', ab: 3, h: 1 },
], { minAtBats: 4 });

console.log(report.team.avg); // 3 / 7
console.log(report.leaders.map(p => p.playerId)); // ['p1']
```

Input is a JSON array with one record per player per game for one team.
Required identifiers: `gameId` and `playerId` (nonempty strings).
Count fields: `ab` (at-bats), `h` (hits), `double`, `triple`, `hr`,
`bb` (walks), `hbp`, and `sf`. Extra-base hits must already be included in `h`.
Provide explicit zeroes if known. Missing counts remain unknown, and a rate
that needs unknown counts or has a zero denominator returns `null`.
Include all batters for true team totals; the program cannot infer omitted
players. Rates use summed counts. Intentional walks are included in `bb`
when applicable. The minimum at-bat threshold is configurable, not an
official league qualification rule. The tool does not infer missing details
from screenshots and does not connect to any game or database.

Example records are fictional. The package contains no player photos, game
assets, or real match records.


## License

[MIT](LICENSE)
