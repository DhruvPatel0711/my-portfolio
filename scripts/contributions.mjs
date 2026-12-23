// Refreshes src/data/contributions.json from your GitHub profile (needs the gh CLI signed in).
// Run: npm run contributions. The site shows this snapshot, so rerun it before a deploy to update the chart.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const LOGIN = 'DhruvPatel0711';
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const out = execFileSync('gh', ['api', 'graphql', '-f', `query=${query}`, '-F', `login=${LOGIN}`], { encoding: 'utf8' });
const cal = JSON.parse(out).data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
const end = days.at(-1).date;
writeFileSync(new URL('../src/data/contributions.json', import.meta.url), JSON.stringify({ end, total: cal.totalContributions, days: days.filter((d) => d.count > 0) }));
console.log(`${cal.totalContributions} contributions up to ${end}`);
