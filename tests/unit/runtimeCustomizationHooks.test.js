import { describe, test, expect } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.join(__dirname, '../../server.js');
const pluginsPath = path.join(__dirname, '../../lib/plugins.js');

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

describe('runtime customization hook architecture', () => {
  test('server exposes a central existing-session helper', () => {
    const serverSource = read(serverPath);
    expect(serverSource).toContain('function getExistingSession(');
  });

  test('server emits a pre-click interception hook', () => {
    const serverSource = read(serverPath);
    expect(serverSource).toContain("tab:beforeClick");
  });

  test('server emits a pre-type interception hook', () => {
    const serverSource = read(serverPath);
    expect(serverSource).toContain("tab:beforeType");
  });

  test('server emits a pre-launch policy hook', () => {
    const serverSource = read(serverPath);
    expect(serverSource).toContain("browser:prepareLaunch");
  });

  test('plugin event documentation lists the new extension hooks', () => {
    const pluginsSource = read(pluginsPath);
    expect(pluginsSource).toContain('browser:prepareLaunch');
    expect(pluginsSource).toContain('session:accessed');
    expect(pluginsSource).toContain('tab:beforeClick');
    expect(pluginsSource).toContain('tab:beforeType');
  });
});
