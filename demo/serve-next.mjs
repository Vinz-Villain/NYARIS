import { spawn } from 'node:child_process';
const port = process.argv[2] || '5499';
const child = spawn('npm.cmd', ['run', 'start', '--', '--hostname', '127.0.0.1', '--port', port], { cwd: process.env.DEMO_APP_ROOT || process.cwd(), stdio: 'inherit', env: process.env });
process.on('SIGINT', () => child.kill());
process.on('SIGTERM', () => child.kill());
