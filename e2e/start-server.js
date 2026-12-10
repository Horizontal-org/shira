const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const e2eEnv = require('./environment.js');
const packageJson = require('../package.json');

const serviceName = process.argv[2];

// Both Spaces and Public apps use the same test API.
const commonFrontendEnv = {
  NODE_ENV: 'development',
  BROWSER: 'none',
  HOST: 'localhost',
  PUBLIC_URL: '',
  REACT_APP_API_URL: 'http://localhost:13000',
  // Point copied quiz links at the isolated Public app so E2E tests can navigate them.
  REACT_APP_PUBLIC_URL: 'http://localhost:13001',
  REACT_APP_LIBRARY_API_URL: 'http://localhost:13999',
  REACT_APP_ENABLE_ANALYTICS: 'no',
  REACT_APP_VERSION: packageJson.version,
};

const services = {
  api: {
    cwd: 'apps/api',
    args: [
      '-r',
      'ts-node/register',
      '-r',
      'tsconfig-paths/register',
      '../../e2e/start-api.ts',
    ],
  },

  public: {
    cwd: 'apps/public',
    args: ['scripts/start.js'],
    env: {
      ...commonFrontendEnv,
      PORT: '13001',
    },
  },

  spaces: {
    cwd: 'apps/spaces',
    args: ['../../node_modules/react-scripts/scripts/start.js'],
    env: {
      ...commonFrontendEnv,
      PORT: '13002',
    },
  },
};

function startServer(name) {
  const service = services[name];

  const env = {
    ...process.env,
    ...e2eEnv,
    ...service.env,
  };

  if (name === 'spaces') {
    const runtimeConfigPath = path.join(rootDir, 'apps/spaces/public/runtime-config.js');
    const publicUrl = env.REACT_APP_PUBLIC_URL || 'http://localhost:3001';
    fs.writeFileSync(
      runtimeConfigPath,
      `window.RUNTIME_CONFIG = { PUBLIC_QUIZ_URL: ${JSON.stringify(publicUrl)} };\n`,
    );
  }

  const child = spawn(process.execPath, service.args, {
    cwd: path.join(rootDir, service.cwd),
    env,
    stdio: 'inherit',
  });

  const forwardSignal = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };

  process.once('SIGINT', () => forwardSignal('SIGINT'));
  process.once('SIGTERM', () => forwardSignal('SIGTERM'));

  child.on('error', (error) => {
    console.error(`Failed to start ${name}:`, error);
    process.exitCode = 1;
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.exitCode = 1;
      return;
    }

    process.exitCode = code ?? 1;
  });
}

startServer(serviceName);
