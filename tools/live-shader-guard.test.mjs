// Guard test (Ruling 495a Item D): fails on any WebGL shader compile/link error in live mode.
// Live gameplay sets renderer.debug.checkShaderErrors = false to avoid synchronous GPU stalls;
// this test enables ?checkShaderErrors=1 on the real live page so any broken GLSL patch is caught.
import { describe, it, expect } from 'vitest';
import { serveDist } from './lib/serve.mjs';
import { launch } from './lib/browser.mjs';

const SHADER_ERROR_RE =
  /THREE\.WebGLProgram:\s*Shader Error|ERROR:\s*\d+:\d+|compileShader|linkProgram|INVALID_OPERATION.*program|GL_INVALID/i;

describe('live-mode shader error guard', () => {
  it('compiles live-mode shaders with zero WebGL shader errors under ?checkShaderErrors=1', async () => {
    const server = await serveDist({ ensureFresh: false });
    const session = await launch({ width: 320, height: 180 });
    const shaderErrors = [];
    const pageErrors = [];
    const consoleErrors = [];

    session.page.on('console', (msg) => {
      const text = msg.text();
      if (SHADER_ERROR_RE.test(text)) shaderErrors.push(text);
      if (msg.type() === 'error') consoleErrors.push(text);
    });
    session.page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    try {
      await session.page.goto(`${server.url}?mode=live&tier=rough&scene=blockout&seed=1&checkShaderErrors=1`, {
        waitUntil: 'domcontentloaded',
        timeout: 30_000,
      });
      await session.page.waitForFunction(() => Boolean(window.__DTE__ && window.__DTE__.ready), null, { timeout: 30_000 });
      await session.page.evaluate(() => window.__DTE__.ready);
      // Render several live animation frames so initial materials & post-first-frame warmups compile.
      await session.page.evaluate(async () => {
        for (let i = 0; i < 6; i++) {
          await new Promise((r) => requestAnimationFrame(r));
        }
      });

      // Verify WebGL shader error detection itself works (non-vacuous guard).
      const catchesBrokenShader = await session.page.evaluate(() => {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return false;
        const sh = gl.createShader(gl.FRAGMENT_SHADER);
        if (!sh) return false;
        gl.shaderSource(sh, 'void main() { THIS_IS_INVALID_GLSL; }');
        gl.compileShader(sh);
        const ok = gl.getShaderParameter(sh, gl.COMPILE_STATUS);
        gl.deleteShader(sh);
        return ok === false;
      });
      expect(catchesBrokenShader).toBe(true);
      expect(shaderErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    } finally {
      await session.browser.close();
      await server.close();
    }
  }, 60_000);

  it('compiles night-escape shaders (court, slot, tomb front) with zero WebGL shader errors under ?checkShaderErrors=1 (Ruling 538io Item 4)', async () => {
    const server = await serveDist({ ensureFresh: false });
    const session = await launch({ width: 320, height: 180 });
    const shaderErrors = [];
    const pageErrors = [];
    const consoleErrors = [];

    session.page.on('console', (msg) => {
      const text = msg.text();
      if (SHADER_ERROR_RE.test(text)) shaderErrors.push(text);
      if (msg.type() === 'error') consoleErrors.push(text);
    });
    session.page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    try {
      await session.page.goto(`${server.url}?mode=live&tier=rough&scene=blockout&seed=1&checkShaderErrors=1`, {
        waitUntil: 'domcontentloaded',
        timeout: 30_000,
      });
      await session.page.waitForFunction(() => Boolean(window.__DTE__ && window.__DTE__.ready), null, { timeout: 30_000 });
      await session.page.evaluate(() => window.__DTE__.ready);

      // Trigger escape night shaders and visit tomb-front / slot / court viewpoints so every night material compiles.
      await session.page.evaluate(async () => {
        window.__DTE__.ensureDeferredForZ(-105);
        await window.__DTE__.waitForDeferredLoads();
        window.__DTE__.sessionMechanisms({ escapeActive: true });
        for (const [x, z, yaw] of [
          [0, 14, 0],
          [0, 6, 0],
          [25, 55, 0.67],
        ]) {
          window.__DTE__.sessionPlace(x, z, yaw);
          for (let i = 0; i < 3; i++) {
            await new Promise((r) => requestAnimationFrame(r));
          }
        }
      });

      expect(shaderErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    } finally {
      await session.browser.close();
      await server.close();
    }
  }, 90_000);
});
