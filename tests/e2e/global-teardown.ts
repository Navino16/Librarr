import fs from 'node:fs';
import path from 'node:path';

const TEST_CONFIG_DIR = path.join(import.meta.dirname, '.test-config');
const SETUP_CONFIG_DIR = path.join(import.meta.dirname, '.test-config-setup');

export default function globalTeardown() {
  for (const dir of [TEST_CONFIG_DIR, SETUP_CONFIG_DIR]) {
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true });
    }
  }
}
