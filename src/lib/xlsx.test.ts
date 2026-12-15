import { describe, expect, it } from 'vitest';
import {
  buildXlsx,
  columnName,
  crc32,
  sheetNames,
  stripControlChars,
  vnDateTime,
  xmlEscape,
  zipStore,
} from './xlsx';

const encode = (text: string) => new TextEncoder().encode(text);
const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

interface Entry {
  name: string;
  crc: number;
  method: number;
  data: Uint8Array;
}

/** Minimal reader for "store" ZIP archives: walks the central directory like a real unzipper. */
function unzip(bytes: Uint8Array): Entry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let p = view.getUint32(end + 16, true);
  const entries: Entry[] = [];
  for (let i = 0; i < count; i += 1) {
    expect(view.getUint32(p, true)).toBe(0x02014b50);
    const method = view.getUint16(p + 10, true);
    const crc = view.getUint32(p + 16, true);
    const size = view.getUint32(p + 20, true);
    expect(view.getUint32(p + 24, true)).toBe(size); // stored: compressed == uncompressed
    const nameLength = view.getUint16(p + 28, true);
    const local = view.getUint32(p + 42, true);
    const name = decode(bytes.subarray(p + 46, p + 46 + nameLength));
    expect(view.getUint32(local, true)).toBe(0x04034b50);
    expect(view.getUint32(local + 14, true)).toBe(crc);
    const localName = view.getUint16(local + 26, true);
    const start = local + 30 + localName + view.getUint16(local + 28, true);
    entries.push({ name, crc, method, data: bytes.subarray(start, start + size) });
    p += 46 + nameLength;
  }
  return entries;
}

describe('crc32', () => {
  it('matches the standard check values', () => {
    expect(crc32(encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(encode('The quick brown fox jumps over the lazy dog'))).toBe(0x414fa339);
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

describe('zipStore', () => {
  it('writes local headers, a central directory and the end record for a known input', () => {
    const zip = zipStore(
      [{ name: 'hello.txt', data: encode('Hello, World!') }],
      new Date(2026, 11, 15, 10, 30, 0),
    );
    // local header (30) + name (9) + data (13) + central entry (46) + name (9) + end record (22)
    expect(zip.length).toBe(129);
    expect([...zip.subarray(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const view = new DataView(zip.buffer);
    expect(view.getUint16(8, true)).toBe(0); // method: store
    expect(view.getUint32(14, true)).toBe(0xec4ac3d0); // CRC-32 of "Hello, World!"
    expect(view.getUint16(10, true)).toBe((10 << 11) | (30 << 5)); // DOS time 10:30:00
    expect(view.getUint16(12, true)).toBe(((2026 - 1980) << 9) | (12 << 5) | 15); // DOS date

    const [entry] = unzip(zip);
    expect(entry.name).toBe('hello.txt');
    expect(entry.method).toBe(0);
    expect(decode(entry.data)).toBe('Hello, World!');
  });
});

describe('xml helpers', () => {
  it('escapes markup and removes characters XML cannot hold', () => {
    expect(xmlEscape(`<b>"Tom" & 'Jerry'</b>`)).toBe(
      '&lt;b&gt;&quot;Tom&quot; &amp; &apos;Jerry&apos;&lt;/b&gt;',
    );
    expect(stripControlChars('a\u0000b\u0007c\td\ne\u001Ff￾')).toBe('abc\td\nef');
    expect(stripControlChars('lone \uD800 surrogate, pair 😀')).toBe('lone  surrogate, pair 😀');
  });

  it('names columns like Excel', () => {
    expect([0, 25, 26, 51, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'AZ', 'ZZ', 'AAA']);
  });

  it('sanitises sheet names (forbidden characters, length, duplicates)', () => {
    expect(sheetNames(['a/b:c?', 'x'.repeat(40), 'Data', 'data', ''])).toEqual([
      'a b c',
      'x'.repeat(31),
      'Data',
      'data (2)',
      'Sheet5',
    ]);
  });

  it('formats dates as text in Vietnam time', () => {
    expect(vnDateTime('2026-12-14T17:30:00Z')).toBe('2026-12-15 00:30:00');
    expect(vnDateTime(null)).toBe('');
    expect(vnDateTime('not a date')).toBe('');
  });
});

describe('buildXlsx', () => {
  const workbook = () =>
    unzip(
      buildXlsx([
        {
          name: 'Summary',
          rows: [
            ['Name', 'Value'],
            ['<script>&"\'', 42],
            ['=HYPERLINK("http://evil")', -12.5],
            ['bell\u0007', null],
          ],
        },
        { name: 'Logs', rows: [['A'], ['b']], freezeHeader: true },
        { name: 'Logs', rows: [] },
      ]),
    );

  it('contains every Office Open XML part with a valid CRC', () => {
    const entries = workbook();
    expect(entries.map((e) => e.name)).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/worksheets/sheet1.xml',
      'xl/worksheets/sheet2.xml',
      'xl/worksheets/sheet3.xml',
      'xl/styles.xml',
    ]);
    for (const entry of entries) expect(crc32(entry.data)).toBe(entry.crc);
  });

  it('declares one sheet per input sheet', () => {
    const entries = workbook();
    const text = (name: string) => decode(entries.find((e) => e.name === name)!.data);
    const book = text('xl/workbook.xml');
    expect(book.match(/<sheet /g)).toHaveLength(3);
    expect(book).toContain('name="Logs (2)"');
    expect(text('[Content_Types].xml').match(/worksheet\+xml/g)).toHaveLength(3);
    expect(text('xl/_rels/workbook.xml.rels').match(/relationships\/worksheet"/g)).toHaveLength(3);
    expect(text('xl/styles.xml')).toContain('<b/>');
  });

  it('writes escaped inline strings, numbers as numbers and a bold header', () => {
    const sheet = decode(workbook().find((e) => e.name === 'xl/worksheets/sheet1.xml')!.data);
    expect(sheet).toContain('<c r="A1" s="1" t="inlineStr"><is><t xml:space="preserve">Name</t>');
    expect(sheet).toContain('&lt;script&gt;&amp;&quot;&apos;');
    expect(sheet).not.toContain('<script>');
    expect(sheet).toContain('<c r="B2"><v>42</v></c>');
    expect(sheet).toContain('<c r="B3"><v>-12.5</v></c>');
    // Text that looks like a formula stays text: no <f> element is ever written.
    expect(sheet).toContain('=HYPERLINK(&quot;http://evil&quot;)');
    expect(sheet).not.toContain('<f>');
    expect(sheet).not.toContain('\u0007');
    expect(sheet).toContain('<t xml:space="preserve">bell</t>');
  });
});
