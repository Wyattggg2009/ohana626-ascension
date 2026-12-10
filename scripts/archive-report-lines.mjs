import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expandEquipment } from '../everlasting/room/equipment.js';
import { buildRegistry, OPTIONAL_ENDINGS, validateRegistry } from '../everlasting/room/engine.js';
import { endingReport } from '../everlasting/room/ending-report.js';

const config = expandEquipment(JSON.parse(readFileSync(0, 'utf8')));
if (validateRegistry(config).length) throw Error('Private ending registry failed validation.');
const profile = config.decoration?.relationshipStories;
const clips = buildRegistry(config).map(ending => {
  const report = endingReport(ending, profile);
  if (profile && !report.relationship) throw Error('Private relationship scene missing for record ' + ending.number + '.');
  const line = report.narration;
  return { file: 'ending/' + createHash('sha256').update(line).digest('hex') + '.mp3', line };
});
if (clips.length !== OPTIONAL_ENDINGS || new Set(clips.map(clip => clip.file)).size !== OPTIONAL_ENDINGS) {
  throw Error('Expected one distinct report for each optional ending.');
}
process.stdout.write(JSON.stringify(clips));
