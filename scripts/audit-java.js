// Looks for known vulnerabilities in the backend libraries, with the public OSV database (osv.dev).
// mvnw dependency:list -DoutputFile=target/dependencies.txt && node scripts/audit-java.js target/dependencies.txt
import { readFileSync } from 'node:fs';

const LINE = /^\s*([\w.-]+):([\w.-]+):jar:(?:[\w.-]+:)?([\w.-]+):(compile|runtime|test|provided)/;
const text = readFileSync(process.argv[2], 'utf8').replace(/\u001b\[[\d;]*m/g, '');
const libraries = text.split('\n').map((line) => line.match(LINE)).filter(Boolean)
  .map(([, group, name, version, scope]) => ({ name: `${group}:${name}`, version, scope }));
if (!libraries.length) throw new Error('No libraries found in the file');

const ask = async (path, body) => {
  const response = await fetch(`https://api.osv.dev/v1/${path}`, body && { method: 'POST', body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`osv.dev answered ${response.status}`);
  return response.json();
};
const { results } = await ask('querybatch', {
  queries: libraries.map(({ name, version }) => ({ version, package: { ecosystem: 'Maven', name } })),
});

let serious = 0;
for (const [i, { vulns = [] }] of results.entries()) {
  for (const { id } of vulns) {
    const { summary, database_specific: extra } = await ask(`vulns/${id}`);
    const severity = extra?.severity ?? 'UNKNOWN';
    // Test libraries are never part of the application.
    if (['HIGH', 'CRITICAL'].includes(severity) && libraries[i].scope !== 'test') serious++;
    console.log(`${severity}  ${libraries[i].name} ${libraries[i].version} (${libraries[i].scope})  ${id}  ${summary ?? ''}`);
  }
}
console.log(`${libraries.length} libraries checked, ${serious} serious problem(s)`);
process.exitCode = serious ? 1 : 0;
