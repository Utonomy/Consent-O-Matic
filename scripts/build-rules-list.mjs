// Builds rules-list.json, the list Consent-O-Matic classic loads: one reference per rule file.
// Run with --check to fail instead of writing when the list is out of date.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const RAW_BASE_URL =
    'https://raw.githubusercontent.com/Utonomy/Consent-O-Matic/master/rules/';
const LIST_FILE = 'rules-list.json';

const ruleFiles = readdirSync('rules')
    .filter(file => file.endsWith('.json'))
    .sort();

const list = {
    references: ruleFiles.map(file => RAW_BASE_URL + file),
};
const content = JSON.stringify(list, null, 2) + '\n';

if (process.argv.includes('--check')) {
    const current = readFileSync(LIST_FILE, 'utf8');

    if (current !== content) {
        console.error(
            `${LIST_FILE} is out of date. Run: node scripts/build-rules-list.mjs`,
        );
        process.exit(1);
    }

    console.log(`${LIST_FILE} lists all ${ruleFiles.length} rule files.`);
} else {
    writeFileSync(LIST_FILE, content);
    console.log(`Wrote ${ruleFiles.length} rule files to ${LIST_FILE}.`);
}
