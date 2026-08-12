import fs from 'fs';
import path from 'path';
import { openApiDocument } from '../src/infrastructure/openapi';

const outDir = path.resolve(__dirname, '../static');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'openapi.json'), JSON.stringify(openApiDocument, null, 2));
console.log('wrote static/openapi.json');
