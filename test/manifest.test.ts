import { describe, it, expect } from 'vitest';
import * as core from '../src/core/index';
import { PLUGIN_MANIFEST, getManifest, CORE_VERSION } from '../src/core/index';
import { readFileSync } from 'node:fs';

describe('plugin manifest', () => {
  it('matches plugin.json', () => {
    const onDisk = JSON.parse(readFileSync('plugin.json', 'utf8'));
    expect(PLUGIN_MANIFEST.name).toBe(onDisk.name);
    expect(PLUGIN_MANIFEST.version).toBe(onDisk.version);
    expect(PLUGIN_MANIFEST.commands.map(c => c.name)).toEqual(onDisk.commands.map((c: any) => c.name));
    expect(PLUGIN_MANIFEST.hooks.map(h => h.name)).toEqual(onDisk.hooks.map((h: any) => h.name));
  });
  it('exposes core functions that exist', () => {
    for (const fn of PLUGIN_MANIFEST.core) expect(typeof (core as Record<string, unknown>)[fn]).toBe('function');
  });
  it('version matches CORE_VERSION', () => {
    expect(PLUGIN_MANIFEST.version).toBe(CORE_VERSION);
  });
  it('getManifest returns a copy', () => {
    const m = getManifest();
    m.commands.push({ name: 'x', description: 'x' });
    expect(PLUGIN_MANIFEST.commands.length).not.toBe(m.commands.length);
  });
});
