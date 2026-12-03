// One repository, two Vercel projects: the website and the admin panel.
// The admin project sets STUDYPATH_APP=admin; on Vercel both write their
// files to dist/ (locally the admin panel goes to dist-admin/).
import { execSync } from 'node:child_process';

const app = process.env.STUDYPATH_APP === 'admin' ? 'admin' : 'site';
const command = app === 'admin' ? 'npm run build:admin' : 'npm run build';
console.log(`Building the ${app === 'admin' ? 'admin panel' : 'website'}: ${command}`);
execSync(command, { stdio: 'inherit', env: { ...process.env, ADMIN_OUT_DIR: 'dist' } });
