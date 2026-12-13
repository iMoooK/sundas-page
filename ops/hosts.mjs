import {readFileSync} from 'node:fs';

const file = new URL('./hosts.local', import.meta.url);
const hosts = readFileSync(file, 'utf8').trim().split(/\r?\n/);
if (hosts.length !== 2 || hosts.some(host => !/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(host))) {
  throw new Error('Expected two SSH hostnames in ops/hosts.local');
}
export default hosts;
