// Enzonic startup launcher for the Concord backend.
// Installs the backend dependencies, compiles TypeScript, then starts the server.

const { spawnSync, spawn } = require('node:child_process');
const path = require('node:path');

const root = __dirname;
const serverDir = path.join(root, 'server');
const compiledEntry = path.join(serverDir, 'dist', 'index.js');

function run(command, args) {
  console.log(`\\n> ${command} ${args.join(' ')}\\n`);
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    console.error('Could not start command:', result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`Command failed with exit code ${result.status}`);
    process.exit(result.status || 1);
  }
}

run('npm', [
  'install',
  '--prefix',
  serverDir,
  '--include=dev',
  '--no-audit',
  '--no-fund',
]);

run('npm', ['run', 'build', '--prefix', serverDir]);

console.log('Starting Concord backend...');
const child = spawn(process.execPath, [compiledEntry], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on('error', (error) => {
  console.error('Failed to start backend:', error.message);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) {
    console.log(`Backend stopped after ${signal}`);
    process.exit(0);
  }
  process.exit(code ?? 1);
});
