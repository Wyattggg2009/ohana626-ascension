import { execFileSync } from 'node:child_process';
import { readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const siteLimit = 1_000_000_000;
const gitFileLimit = 100 * 1024 * 1024;
const maxNewAssets = 985_000_000;
const megabytes = bytes => `${(bytes / 1_000_000).toFixed(2)} MB`;

async function publishedFiles(directory, relative = '') {
  const entries = await readdir(join(directory, relative), { withFileTypes:true });
  const result = [];
  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const name = join(relative, entry.name);
    if (entry.isDirectory()) result.push(...await publishedFiles(directory,name));
    else if (entry.isFile()) result.push(name);
  }
  return result;
}

try {
  const publishFolder=process.argv[2];
  const root=publishFolder
    ? resolve(publishFolder)
    : execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
  const files=publishFolder
    ? await publishedFiles(root)
    : execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  let total=0;
  let worldAssets=0;
  const overFileLimit=[];
  for (const name of files) {
    const file=await stat(join(root,name));
    if (!file.isFile()) continue;
    total+=file.size;
    if (name.startsWith('everlasting/world-assets/')) worldAssets+=file.size;
    if (!publishFolder && file.size>gitFileLimit) overFileLimit.push(name);
  }
  console.log((publishFolder?'The publish directory uses ':'Tracked source files use ') + megabytes(total) + ' of the 1 GB Pages limit.');
  console.log('Chapter assets use ' + megabytes(worldAssets) + ' of their ' + megabytes(maxNewAssets) + ' budget.');
  if (total>siteLimit || worldAssets>maxNewAssets || overFileLimit.length) {
    if (total>siteLimit) console.error('The full site exceeds 1 GB.');
    if (worldAssets>maxNewAssets) console.error('The chapter asset folders exceed their budget.');
    if (overFileLimit.length) console.error('Files over the regular Git limit: ' + overFileLimit.join(', '));
    process.exitCode=1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
