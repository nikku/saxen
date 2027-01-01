import { Parser, decode } from 'saxen';

import type { ElementView, ParseContext, ParserOptions } from 'saxen';


// raw mode

const parser = new Parser();

parser.on('openTag', (elementName, getAttrs, decodeEntities, selfClosing, getContext) => {
  const name: string = elementName;
  const value: string = decodeEntities(getAttrs().id);
  const closing: boolean = selfClosing;
  const context: ParseContext = getContext();
});

parser.on('closeTag', (elementName, decodeEntities, selfClosing, getContext) => {
  const name: string = elementName;
  const closing: boolean = selfClosing;
  const line: number = getContext().line;
});

parser.on('text', (value, decodeEntities, getContext) => {
  const text: string = decodeEntities(value);
  const data: string = getContext().data;
});

parser.on('error', (err, getContext) => {
  const message: string = err.message;
  const column: number = getContext().column;
});

// @ts-expect-error unknown hook
parser.on('foo', () => {});

// @ts-expect-error element view is available in proxy mode only
parser.on('openTag', (element: ElementView) => {});

new Parser({ proxy: false }).on('closeTag', (elementName) => {
  const name: string = elementName;
});


// proxy mode

const proxyParser = new Parser({ proxy: true });

proxyParser.on('openTag', (element, decodeEntities, selfClosing, getContext) => {
  const view: ElementView = element;
  const value: string = decodeEntities(element.attrs.id);
  const uri: string | undefined = element.ns['xmlns$uri'];
  const closing: boolean = selfClosing;
  const context: ParseContext = getContext();

  // @ts-expect-error read-only
  element.name = 'foo';
});

proxyParser.on('closeTag', (element) => {
  const name: string = element.originalName;
});

// @ts-expect-error raw element name is not available in proxy mode
proxyParser.on('openTag', (elementName: string) => {});

// @ts-expect-error proxy mode must be enabled explicitly
const proxyOptions: ParserOptions<true> = {};

// @ts-expect-error unknown option
new Parser({ foo: true });


// usage

parser.ns().ns({ 'http://foo': 'foo' }).on('comment', () => {});

proxyParser.write('<foo>').on('cdata', () => {}).write('</foo>').end();

const result: void = parser.parse('<foo />');

parser.stop();

// @ts-expect-error xml is required
parser.parse();

const decoded: string = decode('&amp;');
