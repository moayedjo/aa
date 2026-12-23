import { cpSync, existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ملفات قص الخلفية تُنسخ من الحزمة بدل حفظها في git
const from = 'node_modules/@mediapipe/tasks-vision/wasm/', to = 'public/mediapipe/wasm/';
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) if (!existsSync(to + f)) cpSync(from + f, to + f);

// base نسبي: يعمل من أي مجلد على الاستضافة
export default defineConfig({ base: './', plugins: [react()] });
