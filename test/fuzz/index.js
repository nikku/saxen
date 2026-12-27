import assert from 'node:assert';
import { runInNewContext } from 'node:vm';

import { Parser } from 'saxen';

// stack traces dominate the time spent on documents with many warnings
Error.stackTraceLimit = 0;

const DOCUMENTS = Number(process.env.FUZZ_DOCUMENTS) || 1000;

// ${i} is the repeat index
const TOKENS = [
  '<', '>', '/>', '<a>', '</a>', '<a', '<b:a', '<p${i}:a',
  ' ', '\\n', ' a', ' a="1"', ' a${i}="1"',
  ' xmlns="u"', ' xmlns:p${i}="u${i}"', ' xmlns:b="v${i}"',
  '<e xmlns:b="v${i}"/>', '<p${i}:e xmlns:p${i}="u${i}">',
  'x', '&', '&#', '&amp;', ';', '"', '\'', '=',
  '<!--', '-->', '<![CDATA[', ']]>', '<?', '?>', '<!', '[', ']'
];

const EVENTS = [
  'openTag', 'closeTag', 'text', 'cdata', 'comment',
  'question', 'attention', 'warn', 'error'
];


describe('fuzz', function() {

  this.timeout(0);


  it('should parse in linear time', function() {

    fuzz(60000, [ 0, 1, 100 ], parse);
  });


  it('should report the same, parsing whole and in chunks', function() {

    fuzz(300, [ 1, 7 ], function(xml, options, chunkSize) {
      assert.deepEqual(parse(xml, options, chunkSize), parse(xml, options, 0));
    });
  });

});


// helpers /////////////////////

function fuzz(size, chunkSizes, check) {

  for (let i = 0; i < DOCUMENTS; i++) {

    const code = createDocument(size);
    const options = { ns: pick([ true, false ]), proxy: pick([ true, false ]) };
    const chunkSize = pick(chunkSizes);

    try {
      check(runInNewContext(code), options, chunkSize);
    } catch (cause) {
      throw new Error(
        `failed with ${ JSON.stringify(options) }, chunk size ${ chunkSize }:\n\n${ code }\n`,
        { cause }
      );
    }
  }
}

function pick(values) {
  return values[Math.floor(Math.random() * values.length)];
}

/**
 * Create a random document, as JavaScript to be copied into a test.
 */
function createDocument(size) {
  const count = pick([ 1, 2, 3 ]);

  const parts = Array.from({ length: count }, () => {
    const fragment = pick(TOKENS) + pick([ '', pick(TOKENS) ]);
    const length = Math.ceil(size / count / fragment.length);

    return `Array.from({ length: ${ length } }, (_, i) => \`${ fragment }\`).join('')`;
  });

  return [
    `'${ pick([ '', '<r>', '<r', '<r xmlns="u">' ]) }'`,
    ...parts,
    `'${ pick([ '', '/>', '</r>' ]) }'`
  ].join(' +\n');
}

/**
 * Parse and return all events, interrupting the parser if it takes too long.
 */
function parse(xml, { ns, proxy }, chunkSize) {
  const parser = new Parser({ proxy });
  const events = [];

  if (ns) {
    parser.ns({});
  }

  for (const name of EVENTS) {
    parser.on(name, (...args) => events.push([ name, ...args.map(arg => read(arg, args[0])) ]));
  }

  function run() {
    if (!chunkSize) {
      return parser.parse(xml);
    }

    for (let i = 0; i < xml.length; i += chunkSize) {
      parser.write(xml.slice(i, i + chunkSize));
    }

    parser.end();
  }

  runInNewContext('run()', { run }, { timeout: 1000 });

  return events;
}

/**
 * Read lazily computed arguments: attributes, decoded text, context.
 */
function read(arg, value) {
  if (typeof arg === 'function') {
    return read(arg(String(value)));
  }

  if (arg instanceof Error) {
    return arg.message;
  }

  if (arg && arg.ns) {
    return { ...arg, b: arg.ns.b };
  }

  return arg;
}
