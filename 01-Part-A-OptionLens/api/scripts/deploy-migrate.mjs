import {spawnSync} from 'node:child_process';

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error('No database URL is configured.');
  process.exit(1);
}

const result = spawnSync('npx', ['prisma', 'migrate', 'deploy'], {
  stdio: 'inherit',
  env: {...process.env, DATABASE_URL: url},
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 1);
