"""Read the Microsoft Word PDF layout used by the supplied ThiB source."""

from collections import defaultdict
from dataclasses import dataclass
from functools import cached_property
import re
import struct
import zlib


NUMBER = rb'[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][-+]?\d+)?'
STRING = rb'<[0-9A-Fa-f\s]*>|\((?:\\[\s\S]|[^\\()])*\)'
TEXT_TOKEN = re.compile(STRING + rb'|' + NUMBER)
TEXT_SHOW = re.compile(rb'\[((?:' + STRING + rb'|' + NUMBER + rb'|\s)*)\]\s*TJ|(' + STRING + rb')\s*Tj')
COLUMN_BREAK = re.compile(r' {4,}(?=\d+[.)]\s)')


def pdf_string(token):
    if token.startswith(b'<'):
        return bytes.fromhex(token[1:-1].decode('ascii'))

    def substitute(match):
        value = match[1]
        escapes = {b'n': b'\n', b'r': b'\r', b't': b'\t', b'b': b'\b', b'f': b'\f'}
        if value[:1] in b'01234567':
            return bytes([int(value, 8) % 256])
        if value in (b'\r', b'\n', b'\r\n'):
            return b''
        return escapes.get(value, value)

    return re.sub(rb'\\([0-7]{1,3}|\r\n|[\s\S])', substitute, token[1:-1])


def unicode_map(cmap):
    result = {}
    for mode, block in re.findall(rb'begin(bfchar|bfrange)\s*(.*?)end\1', cmap, re.S):
        for row in block.strip().splitlines():
            codes = re.findall(rb'<([0-9a-fA-F]+)>', row)
            if mode == b'bfchar':
                result[int(codes[0], 16)] = bytes.fromhex(codes[1].decode()).decode('utf-16-be')
                continue
            start, end = (int(code, 16) for code in codes[:2])
            targets = codes[2:]
            if b'[' not in row:
                raw = targets[0]
                low = int(raw, 16)
                targets = [f'{low + i:0{len(raw)}x}'.encode() for i in range(end - start + 1)]
            for cid, code in zip(range(start, end + 1), targets, strict=True):
                result[cid] = bytes.fromhex(code.decode()).decode('utf-16-be')
    return result


def field(data, key):
    return int(re.search(rb'/' + key + rb'\s+(\d+)', data)[1])


@dataclass
class Font:
    name: str
    mapping: dict | None
    widths: dict
    default_width: int

    def read(self, tokens, size, spacing):
        glyphs = []
        offset = 0
        for token in tokens:
            if not token.startswith((b'(', b'<')):
                offset -= float(token) * size / 1000
                continue
            raw = pdf_string(token)
            if self.mapping is None:
                codes = raw
                characters = raw.decode('cp1252')
            else:
                codes = [code for code, in struct.iter_unpack('>H', raw)]
                characters = [self.mapping[code] for code in codes]
            for code, character in zip(codes, characters, strict=True):
                advance = self.widths.get(code, self.default_width) * size / 1000
                glyphs.extend((char, offset, offset + advance) for char in character)
                offset += advance + spacing
        return glyphs


@dataclass
class Line:
    x: float
    y: float
    right: float
    text: str
    fonts: tuple
    size: float
    column: int


@dataclass
class Image:
    object_id: int
    bbox: tuple
    matrix: tuple


@dataclass
class Page:
    number: int
    lines: list
    rectangles: list
    strokes: list
    images: list


class Source:
    def __init__(self, raw):
        self.objects = {
            int(match[1]): match[2]
            for match in re.finditer(rb'(?ms)^(\d+) 0 obj\r?\n(.*?)\r?\nendobj', raw)
        }
        for object_id, data in list(self.objects.items()):
            if not re.match(rb'<<\s*/Type\s*/ObjStm\b', data):
                continue
            first = field(data, b'First')
            _, decoded = self.stream(object_id)
            index = list(map(int, decoded[:first].split()))
            for key, start, end in zip(index[::2], index[1::2], index[3::2] + [len(decoded) - first]):
                self.objects[key] = decoded[first + start:first + end].strip()

    def stream(self, object_id):
        header, payload = re.split(rb'\bstream\r?\n', self.objects[object_id], maxsplit=1)
        payload = payload[:field(header, b'Length')]
        if b'/FlateDecode' in header:
            payload = zlib.decompress(payload)
        return header, payload

    @cached_property
    def fonts(self):
        fonts = {}
        for object_id, data in self.objects.items():
            if not re.search(rb'/Type\s*/Font\b', data):
                continue
            name = re.search(rb'/BaseFont\s*/([^/\s>]+)', data)
            if not name:
                continue
            mapping = None
            widths = {}
            default = 1000
            if b'/ToUnicode' in data:
                _, cmap = self.stream(field(data, b'ToUnicode'))
                mapping = unicode_map(cmap)
                references = self.objects[field(data, b'DescendantFonts')]
                descendant = self.objects[int(re.search(rb'\d+', references)[0])]
                default_value = re.search(rb'/DW\s+(\d+)', descendant)
                if default_value:
                    default = int(default_value[1])
                values = self.objects[field(descendant, b'W')]
                tokens = iter(re.findall(rb'\d+|\[|\]', values)[1:-1])
                for start in tokens:
                    next_token = next(tokens)
                    if next_token == b'[':
                        cid = int(start)
                        for width in tokens:
                            if width == b']':
                                break
                            widths[cid] = int(width)
                            cid += 1
                    else:
                        width = int(next(tokens))
                        widths.update(dict.fromkeys(range(int(start), int(next_token) + 1), width))
            elif b'/WinAnsiEncoding' in data:
                values = re.findall(rb'\d+', self.objects[field(data, b'Widths')])
                widths = dict(enumerate(map(int, values), field(data, b'FirstChar')))
            else:
                continue
            fonts[object_id] = Font(name[1].decode(), mapping, widths, default)
        return fonts

    def pages(self, selected=None):
        catalog = next(data for data in self.objects.values() if re.search(rb'/Type\s*/Catalog\b', data))
        tree = self.objects[field(catalog, b'Pages')]
        kids = re.search(rb'/Kids\s*\[(.*?)\]', tree, re.S)[1]
        page_ids = [int(value) for value in re.findall(rb'(\d+)\s+0\s+R', kids)]
        if len(page_ids) != field(tree, b'Count'):
            raise ValueError('Unsupported nested PDF page tree')
        for number, object_id in enumerate(page_ids, 1):
            if selected is None or number in selected:
                yield self.page(number, self.objects[object_id])

    def page(self, number, data):
        _, content = self.stream(field(data, b'Contents'))
        font_ids = dict(re.findall(rb'/(F\d+)\s+(\d+)\s+0\s+R', data))
        rows = defaultdict(list)
        for block in re.findall(rb'\bBT\s+(.*?)\s+ET\b', content, re.S):
            font_label, size = re.search(rb'/(F\d+)\s+(' + NUMBER + rb')\s+Tf', block).groups()
            matrix = re.search(rb'(' + rb'\s+'.join([NUMBER] * 6) + rb')\s+Tm', block)
            if not matrix:
                raise ValueError(f'Unsupported text position on page {number}: {block!r}')
            a, _, _, _, x, y = map(float, matrix[1].split())
            size = float(size)
            font = self.fonts[int(font_ids[font_label])]
            shows = list(TEXT_SHOW.finditer(block))
            if len(shows) != 1:
                raise ValueError(f'Unsupported text operators on page {number}: {block!r}')
            spacing = re.search(rb'(' + NUMBER + rb')\s+Tc\b', block)
            glyphs = font.read(TEXT_TOKEN.findall(shows[0][1] or shows[0][2]), size,
                               float(spacing[1]) if spacing else 0)
            rows[y].append((x, [(char, x + a * left, x + a * right, font.name, size)
                                for char, left, right in glyphs]))

        lines = []
        for y, spans in sorted(rows.items(), reverse=True):
            glyphs = [glyph for _, span in sorted(spans, key=lambda span: span[0]) for glyph in span]
            text = ''.join(glyph[0] for glyph in glyphs)
            breaks = [m.end() for m in COLUMN_BREAK.finditer(text)] if re.match(r'^\d+[.)]\s', text) else []
            for column, (start, end) in enumerate(zip([0, *breaks], [*breaks, len(text)])):
                visible = [glyph for glyph in glyphs[start:end] if glyph[0].strip()]
                if visible:
                    lines.append(Line(visible[0][1], y, max(glyph[2] for glyph in visible),
                                      text[start:end].strip(), tuple(dict.fromkeys(glyph[3] for glyph in visible)),
                                      max(glyph[4] for glyph in visible), column))

        rectangles = [tuple(map(float, match.split())) for match in re.findall(
            rb'(' + rb'\s+'.join([NUMBER] * 4) + rb')\s+re\s+f\*?(?=\s|$)', content)]
        strokes = [tuple(map(float, match)) for match in re.findall(
            rb'(' + NUMBER + rb') (' + NUMBER + rb') m\s+(' + NUMBER + rb') (' + NUMBER + rb') l\s+S\b',
            content)]
        images = []
        xobjects = dict(re.findall(rb'/(Image\d+)\s+(\d+)\s+0\s+R', data))
        for match in re.findall(rb'(' + rb'\s+'.join([NUMBER] * 6) + rb')\s+cm\s+/(Image\d+)\s+Do\b', content):
            matrix, label = match
            a, b, c, d, x, y = transform = tuple(map(float, matrix.split()))
            xs, ys = zip(*((x, y), (x + a, y + b), (x + c, y + d), (x + a + c, y + b + d)))
            images.append(Image(int(xobjects[label]), (min(xs), min(ys), max(xs), max(ys)), transform))
        if len(images) != len(re.findall(rb'\bDo\b', re.sub(TEXT_SHOW, b'', content))):
            raise ValueError(f'Unaccounted XObject draw on page {number}')
        return Page(number, lines, rectangles, strokes, images)
