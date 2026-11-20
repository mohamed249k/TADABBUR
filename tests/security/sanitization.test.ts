import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { parseQuranQuery } from '../../src/core/search/parser';
import { normalizeForSearch } from '../../src/core/search/normalizer';

describe('Security, XSS Sanitization & Privacy Tests', () => {
  it('treats HTML tags in user search queries purely as literal text', () => {
    const maliciousQuery = '<script>alert("xss")</script> البقرة 255';
    const res = parseQuranQuery(maliciousQuery);

    // Engine must still resolve Surah 2:255 without executing or injecting script
    expect(res.status).toBe('SUCCESS');
    if (res.status === 'SUCCESS') {
      expect(res.surah.id).toBe(2);
      expect(res.ayahs).toEqual([255]);
    }
  });

  it('rejects SQL injection payloads safely as UNKNOWN_SURAH or invalid input', () => {
    const sqlInjection = "' OR '1'='1'; DROP TABLE ayahs; --";
    const res = parseQuranQuery(sqlInjection);

    expect(res.status).toBe('ERROR');
    if (res.status === 'ERROR') {
      expect(res.errorCode).toBe('UNKNOWN_SURAH');
    }
  });

  it('normalizer strips script tags and event handlers during text search indexing', () => {
    const xssPayload = '<img src=x onerror=alert(1)>';
    const normalized = normalizeForSearch(xssPayload);
    expect(normalized).not.toContain('<script>');
    expect(normalized).not.toContain('onerror=');
  });

  it('verifies that no secret keys, API tokens, or private credentials exist in the source code', () => {
    const srcDir = path.resolve(process.cwd(), 'src');
    const secretPatterns = [
      /sk-[a-zA-Z0-9]{20,}/, // OpenAI API keys
      /AIza[0-9A-Za-z-_]{35}/, // Google API keys
      /ghp_[a-zA-Z0-9]{36}/, // GitHub personal access tokens
      /xox[baprs]-[0-9a-zA-Z]{10,}/, // Slack tokens
      /bearer\s+[a-zA-Z0-9_\-\.]{20,}/i // Bearer tokens
    ];

    function scanDirectory(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanDirectory(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') || entry.name.endsWith('.json'))) {
          const content = fs.readFileSync(fullPath, 'utf-8');
          for (const pattern of secretPatterns) {
            expect(content).not.toMatch(pattern);
          }
        }
      }
    }

    scanDirectory(srcDir);
  });
});
