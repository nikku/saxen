import {
  Parser
} from 'saxen';

import assert from 'node:assert';


/**
 * Collect all parse events emitted while writing the given
 * chunks to a streaming parser.
 *
 * @param {string[]} chunks
 * @param {Object} [options]
 *
 * @return {{ events: Array, contexts: Array, error: Error }}
 */
function collect(chunks, options) {
  var parser = new Parser(options);

  if (options && options.ns) {
    parser.ns(options.ns);
  }

  var events = [];
  var contexts = [];
  var error;

  parser.on('openTag', function(name, attrGetter, decodeEntities, selfClosing, getContext) {
    events.push([ 'openTag', name, attrGetter() ]);
    contexts.push(getContext());
  });
  parser.on('closeTag', function(name, decodeEntities, selfClosing, getContext) {
    events.push([ 'closeTag', name ]);
    contexts.push(getContext());
  });
  parser.on('text', function(value, decodeEntities, getContext) {
    events.push([ 'text', decodeEntities(value) ]);
    contexts.push(getContext());
  });
  parser.on('cdata', function(value, getContext) {
    events.push([ 'cdata', value ]);
    contexts.push(getContext());
  });
  parser.on('comment', function(value, decodeEntities, getContext) {
    events.push([ 'comment', value ]);
    contexts.push(getContext());
  });
  parser.on('question', function(value, getContext) {
    events.push([ 'question', value ]);
    contexts.push(getContext());
  });
  parser.on('attention', function(value, decodeEntities, getContext) {
    events.push([ 'attention', value ]);
    contexts.push(getContext());
  });
  parser.on('warn', function(warning, getContext) {
    events.push([ 'warn', warning.message ]);
    contexts.push(getContext());
  });
  parser.on('error', function(err, getContext) {
    error = err;
    contexts.push(getContext());
  });

  chunks.forEach(function(chunk) {
    parser.write(chunk);
  });

  parser.end();

  return { events: events, contexts: contexts, error: error };
}


/**
 * Collect parse events for the given document fed as a whole,
 * at every two-way split and character by character.
 *
 * @param {string} xml
 *
 * @return {Array<{ chunks: string[], result: Object }>}
 */
function collectChunked(xml) {
  var chunkings = [ [ xml ], xml.split('') ];

  for (var i = 1; i < xml.length; i++) {
    chunkings.push([ xml.substring(0, i), xml.substring(i) ]);
  }

  return chunkings.map(function(chunks) {
    var result = collect(chunks);

    return {
      chunks: chunks,
      result: {
        events: result.events,
        contexts: result.contexts,
        error: result.error && result.error.message
      }
    };
  });
}


/**
 * Collect all parse events emitted while writing the given chunks
 * to a streaming parser running in proxy mode.
 *
 * The element view is cloned per event, as it is only a live view
 * into the current parser state.
 *
 * @param {string[]} chunks
 * @param {Object} [options]
 *
 * @return {{ events: Array, error: Error }}
 */
function collectProxy(chunks, options) {
  var parser = new Parser({ proxy: true });

  if (options && options.ns) {
    parser.ns(options.ns);
  }

  var events = [];
  var error;

  parser.on('openTag', function(el, decodeEntities, selfClosing) {
    events.push([
      'openTag',
      el.name,
      el.originalName,
      Object.assign({}, el.attrs),
      Object.assign({}, el.ns),
      selfClosing
    ]);
  });
  parser.on('closeTag', function(el) {
    events.push([ 'closeTag', el.name ]);
  });
  parser.on('text', function(value, decodeEntities) {
    events.push([ 'text', decodeEntities(value) ]);
  });
  parser.on('error', function(err) {
    error = err;
  });

  chunks.forEach(function(chunk) {
    parser.write(chunk);
  });

  parser.end();

  return { events: events, error: error };
}


describe('stream', function() {

  describe('#write / #end', function() {

    it('should return the parser from #write', function() {

      // given
      var parser = new Parser();

      // then
      assert.strictEqual(parser.write('<root'), parser);
      assert.strictEqual(parser.write('/>'), parser);
    });


    it('should throw on invalid arg', function() {

      // given
      var parser = new Parser();

      // then
      assert.throws(function() {
        parser.write({});
      }, /required args <xml=string>/);
    });


    it('should parse XML written as a single chunk', function() {

      // when
      var result = collect([ '<root>text</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'text', 'text' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should parse XML written character by character', function() {

      // given
      var xml = '<root a="1">hi <child/> there</root>';

      // when
      var result = collect(xml.split(''));

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', { a: '1' } ],
        [ 'text', 'hi ' ],
        [ 'openTag', 'child', {} ],
        [ 'closeTag', 'child' ],
        [ 'text', ' there' ],
        [ 'closeTag', 'root' ]
      ]);
    });

  });


  describe('chunk boundaries', function() {

    it('should split an open tag', function() {

      // when
      var result = collect([ '<ro', 'ot', ' a', '="1"', '>', '</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', { a: '1' } ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split an attribute value', function() {

      // when
      var result = collect([ '<root a="va', 'lue"/>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', { a: 'value' } ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a self-closing tag', function() {

      // when
      var result = collect([ '<root', '/', '>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a closing tag', function() {

      // when
      var result = collect([ '<root><', '/', 'root', '>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should buffer text until the next tag', function() {

      // when
      var result = collect([ '<root>hel', 'lo wor', 'ld</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'text', 'hello world' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should not emit text twice on a following incomplete tag', function() {

      // when
      var result = collect([ '<root>text<chi', 'ld/></root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'text', 'text' ],
        [ 'openTag', 'child', {} ],
        [ 'closeTag', 'child' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split an entity in text', function() {

      // when
      var result = collect([ '<root>a &am', 'p; b</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'text', 'a & b' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should validate split character references before emitting events', function() {
      var valid = collect([ '<root a="&#x1', 'F600;">&#12', '8512;</root>' ]);
      assert.equal(valid.error, undefined);
      assert.deepEqual(valid.events, [
        [ 'openTag', 'root', { a: '&#x1F600;' } ],
        [ 'text', '\u{1F600}' ],
        [ 'closeTag', 'root' ]
      ]);

      var invalidText = collect([ '<root>&#x', 'D800;</root><later/>' ]);
      assert.equal(invalidText.error.message, 'illegal character reference');
      assert.deepEqual(invalidText.events, [ [ 'openTag', 'root', {} ] ]);

      var invalidAttr = collect([ '<root a="&#', '0;"/><later/>' ]);
      assert.equal(invalidAttr.error.message, 'illegal character reference');
      assert.deepEqual(invalidAttr.events, []);
    });


    it('should stop after reporting an invalid reference across writes', function() {
      var parser = new Parser();
      var events = [];
      var errors = [];
      parser.on('openTag', function(name) { events.push(name); });
      parser.on('error', function(err) { errors.push(err); });

      parser.write('<root>&#0;</root>').write('<later/>');

      parser.end();

      assert.equal(errors.length, 1);
      assert.deepEqual(events, [ 'root' ]);
    });


    it('should split a CDATA section', function() {

      // when
      var result = collect([ '<root><![CD', 'ATA[a <b> c]', ']></root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'cdata', 'a <b> c' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a CDATA section right after "<"', function() {

      // when
      // split as <|!|[CDATA[...]]> — the marker is not yet known
      // when only "<" has been written; a ">" inside the section
      // must not close it prematurely
      var result = collect([ '<root>', '<', '!', '[CDATA[a > b]]>', '</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'cdata', 'a > b' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a comment', function() {

      // when
      var result = collect([ '<root><!-- a ', '-- b -->x</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'comment', ' a -- b ' ],
        [ 'text', 'x' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a comment right after "<"', function() {

      // when
      // split as <|!|-- ... -->
      var result = collect([ '<root>', '<', '!', '-- some comment -->', '</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'comment', ' some comment ' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a comment containing ">" right after "<"', function() {

      // when
      var result = collect([ '<root>', '<', '!-- a > b -->', '</root>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'comment', ' a > b ' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a processing instruction', function() {

      // when
      var result = collect([ '<?xml vers', 'ion="1.0"?><root/>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'question', '<?xml version="1.0"?>' ],
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split a processing instruction right after "<"', function() {

      // when
      // split as <|?|xml ...?>
      var result = collect([ '<', '?', 'xml version="1.0"?>', '<root/>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'question', '<?xml version="1.0"?>' ],
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split an attention tag', function() {

      // when
      var result = collect([ '<!DOCT', 'YPE root><root/>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'attention', '<!DOCTYPE root>' ],
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split an attention tag right after "<"', function() {

      // when
      // split as <|!|DOCTYPE ...>
      var result = collect([ '<', '!', 'DOCTYPE root>', '<root/>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'attention', '<!DOCTYPE root>' ],
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split leading whitespace before the root', function() {

      // when
      var result = collect([ '  ', '\n  ', '<root/>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should split namespace declarations', function() {

      // when
      var result = collect([
        '<foo:root xmlns:foo="http://', 'foo" foo:a="A"/>'
      ], {
        ns: { 'http://foo': 'foo' }
      });

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'foo:root', { 'xmlns:foo': 'http://foo', 'foo:a': 'A' } ],
        [ 'closeTag', 'foo:root' ]
      ]);
    });


    it('should produce the same result regardless of chunking', function() {

      // given
      var xml =
        '<root xmlns:x="urn:x">' +
          '<x:child a="1">hi &amp; bye</x:child>' +
          '<![CDATA[ raw <data> ]]>' +
          '<!-- comment -->' +
        '</root>';

      var options = { ns: { 'urn:x': 'x' } };

      // when
      var whole = collect([ xml ], options);
      var perChar = collect(xml.split(''), options);

      // then
      assert.equal(whole.error, undefined);
      assert.equal(perChar.error, undefined);
      assert.deepEqual(perChar.events, whole.events);
    });


    it('should split an attribute value containing ">"', function() {

      // when
      var result = collect([ '<r><a v="x>', 'y"></a></r>' ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'r', {} ],
        [ 'openTag', 'a', { v: 'x>y' } ],
        [ 'closeTag', 'a' ],
        [ 'closeTag', 'r' ]
      ]);
    });


    it('should not create elements from markup in a split attribute value', function() {

      // when
      var result = collect([ "<r><a v='x>", "<b/>y'/></r>" ]);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'r', {} ],
        [ 'openTag', 'a', { v: 'x><b/>y' } ],
        [ 'closeTag', 'a' ],
        [ 'closeTag', 'r' ]
      ]);
    });


    describe('should produce the same result for every chunking', function() {

      var documents = [
        '<r><a v="x>y"></a></r>',
        "<r><a v='x>y'></a></r>",
        '<r><a v="x>" w=\'>y\'/>t</r>',
        '<r><a v="x><b/>y"/></r>',
        '<r><a v = "x>y" w\n=\t\'>\'/></r>',
        "<r><a v='x>\"<b/>y'/></r>",
        '<r><!-- a > b --><![CDATA[ c > d ]]><?pi e > f?><a v="g>h"/></r>',
        '<r><!--><a/>--><!---><a/>--><!----><?><a/>?></r>',
        '<!DOCTYPE r><r a="1>2">x</r>',
        '<r><a v="unclosed></a></r>',
        '\n<r>\n  <a v="1"\r\n w="2"/>x\r\ny\r<!--\n-->\n  <b/><c></r>',
        '\nstray<r/>'
      ];

      documents.forEach(function(xml) {

        it(xml, function() {

          // when
          var results = collectChunked(xml);

          // then
          var expected = results[0].result;

          results.slice(1).forEach(function(entry) {
            assert.deepEqual(
              entry.result,
              expected,
              'chunks ' + JSON.stringify(entry.chunks)
            );
          });
        });

      });

    });


    it('should split non-ASCII names, including surrogate pairs', function() {

      // given
      var xml = '<prénom façade="1"><𐌰𐌱 𐌲="2"/></prénom>';

      // when
      var whole = collect([ xml ]);
      var perCodeUnit = collect(xml.split(''));

      // then
      assert.equal(whole.error, undefined);
      assert.equal(perCodeUnit.error, undefined);
      assert.deepEqual(whole.events, [
        [ 'openTag', 'prénom', { 'façade': '1' } ],
        [ 'openTag', '𐌰𐌱', { '𐌲': '2' } ],
        [ 'closeTag', '𐌰𐌱' ],
        [ 'closeTag', 'prénom' ]
      ]);
      assert.deepEqual(perCodeUnit.events, whole.events);
    });


    describe('should emit events before end', function() {

      function collectOpenTags(chunks) {
        var parser = new Parser();
        var openTags = [];

        parser.on('openTag', function(name) {
          openTags.push(name);
        });

        chunks.forEach(function(chunk) {
          parser.write(chunk);
        });

        return openTags;
      }


      it('for complete tokens', function() {

        // when
        var openTags = collectOpenTags([ '<root>', '<a />' ]);

        // then
        assert.deepEqual(openTags, [ 'root', 'a' ]);
      });


      it('for previously incomplete tokens', function() {

        // when
        var openTags = collectOpenTags([ '<root', '>', '<a /><b />' ]);

        // then
        assert.deepEqual(openTags, [ 'root', 'a', 'b' ]);
      });

    });


    describe('should buffer long tokens in linear time', function() {

      var size = 500000;

      var documents = {
        'tag': '<r ' + 'a="b" '.repeat(size / 30) + '/>',
        'attribute value containing ">"': '<r a="' + '>'.repeat(size) + '"/>',
        'comment containing ">"': '<r><!--' + '>'.repeat(size) + '--></r>',
        'text': '<r>' + 'a'.repeat(size) + '</r>'
      };

      Object.keys(documents).forEach(function(name) {

        it(name, function() {

          // given
          var xml = documents[name];

          // when
          var whole = collect([ xml ]);
          var perCodeUnit = collect(xml.split(''));

          // then
          assert.equal(perCodeUnit.error, undefined);
          assert.deepEqual(perCodeUnit.events, whole.events);
          assert.deepEqual(perCodeUnit.contexts, whole.contexts);
        });

      });

    });

  });


  describe('errors', function() {

    it('should report unclosed tag on #end', function() {

      // given
      var parser = new Parser();

      var error;
      parser.on('error', function(err) {
        error = err;
      });

      // when
      parser.write('<root');

      // then
      assert.equal(error, undefined, 'no error while streaming');

      // when
      parser.end();

      // then
      assert.ok(error, 'error reported');
      assert.equal(error.message, 'unclosed tag');
    });


    it('should report unexpected end of file for an open root', function() {

      // when
      var result = collect([ '<root>', '<child/>' ]);

      // then
      assert.ok(result.error);
      assert.equal(result.error.message, 'unexpected end of file');
    });


    it('should report missing start tag for empty input', function() {

      // when
      var result = collect([ '   ' ]);

      // then
      assert.ok(result.error);
      assert.equal(result.error.message, 'missing start tag');
    });


    it('should stop on illegal xmlns:xml', function() {

      // given
      var chunks = [
        '<root><a xmlns:xml="http://foo" /><b />',
        '<c /></root>'
      ];

      // when
      var result = collect(chunks, { ns: {} });

      // then
      assert.equal(result.error.message, 'illegal declaration of <xmlns:xml>');
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ]
      ]);
    });

  });


  describe('reuse', function() {

    it('should reset state between streams', function() {

      // given
      var parser = new Parser();

      var openTags = [];
      parser.on('openTag', function(name) {
        openTags.push(name);
      });

      // when
      parser.write('<a/>').end();
      parser.write('<b/>').end();

      // then
      assert.deepEqual(openTags, [ 'a', 'b' ]);
    });


    it('should emit events before end after an incomplete stream', function() {

      // given
      var parser = new Parser();
      var openTags = [];

      parser.on('error', function() { });
      parser.on('openTag', function(name) {
        openTags.push(name);
      });

      parser.write('<incomplete').end();

      // when
      parser.write('<root>');

      // then
      assert.deepEqual(openTags, [ 'root' ]);
    });


    it('should throw on #parse while streaming', function() {

      // given
      var parser = new Parser();

      parser.write('<root>');

      // then
      assert.throws(function() {
        parser.parse('<other/>');
      }, /parse during stream/);
    });

  });


  describe('#stop', function() {

    function createParser() {
      var parser = new Parser();
      var events = [];

      parser.on('openTag', function(name) {
        events.push(name);

        if (name === 'stop') {
          parser.stop();
        }
      });
      parser.on('error', function(err) {
        events.push(err.message);
      });

      return { parser, events };
    }


    it('should ignore remaining input', function() {

      // given
      var { parser, events } = createParser();

      // when
      parser.write('<root><stop /><a />').write('<b />').write('</root>');

      // then
      assert.deepEqual(events, [ 'root', 'stop' ]);
    });


    it('should ignore input when stopped between writes', function() {

      // given
      var { parser, events } = createParser();

      parser.write('<root>');

      // when
      parser.stop();
      parser.write('<a /></root>');

      // then
      assert.deepEqual(events, [ 'root' ]);
    });


    it('should not report an error on #end', function() {

      // given
      var { parser, events } = createParser();

      parser.write('<root><stop>');

      // when
      parser.end();

      // then
      assert.deepEqual(events, [ 'root', 'stop' ]);
    });


    it('should parse next stream after #end', function() {

      // given
      var { parser, events } = createParser();

      parser.write('<root><stop>').end();

      // when
      parser.write('<other />').end();

      // then
      assert.deepEqual(events, [ 'root', 'stop', 'other' ]);
    });

  });


  describe('namespaces + attributes', function() {

    var ns = {
      ns: {
        'http://foo': 'foo',
        'http://bar': 'bar'
      }
    };

    it('should parse namespaced attributes split across chunks', function() {

      // given
      var chunks = [
        '<root xmlns="http://foo" xmlns:b',
        'ar="http://bar" bar:aa="A"',
        ' id="1">hi</root>'
      ];

      // when
      var result = collect(chunks, ns);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'foo:root', {
          'xmlns': 'http://foo',
          'xmlns:bar': 'http://bar',
          'bar:aa': 'A',
          'id': '1'
        } ],
        [ 'text', 'hi' ],
        [ 'closeTag', 'foo:root' ]
      ]);
    });


    it('should be independent of chunk boundaries', function() {

      // given
      var xml =
        '<root xmlns="http://foo" xmlns:bar="http://bar" bar:aa="A" id="1">' +
          'hi' +
        '</root>';

      // when
      var whole = collect([ xml ], ns);
      var perChar = collect(xml.split(''), ns);

      // then
      assert.equal(whole.error, undefined);
      assert.equal(perChar.error, undefined);
      assert.deepEqual(perChar.events, whole.events);
    });


    it('should generate unique prefixes across chunks', function() {

      // given
      var chunks = [ '<root><a xmlns="urn:1" />', '<a xmlns="urn:2" /></root>' ];

      // when
      var result = collect(chunks, { ns: {} });

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', {} ],
        [ 'openTag', 'ns0:a', { 'xmlns': 'urn:1' } ],
        [ 'closeTag', 'ns0:a' ],
        [ 'openTag', 'ns1:a', { 'xmlns': 'urn:2' } ],
        [ 'closeTag', 'ns1:a' ],
        [ 'closeTag', 'root' ]
      ]);
    });


    it('should keep attributes with overly long prefixes across chunks', function() {

      // given
      var p = 'p'.repeat(65),
          q = 'q'.repeat(65);

      var chunks = [
        `<root xmlns:${ p }="urn:a">`,
        `<child xmlns:${ q }="urn:b" ${ p }:id="A" ${ q }:id="B" /></root>`
      ];

      // when
      var result = collect(chunks, { ns: {} });

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [ 'openTag', 'root', { [`xmlns:${ p }`]: 'urn:a' } ],
        [ 'openTag', 'child', { [`xmlns:${ q }`]: 'urn:b', 'ns0:id': 'A', 'ns1:id': 'B' } ],
        [ 'closeTag', 'child' ],
        [ 'closeTag', 'root' ]
      ]);
    });

  });


  describe('proxy mode', function() {

    var ns = { ns: { 'http://foo': 'foo' } };

    it('should expose element view for streamed chunks', function() {

      // given
      var chunks = [
        '<root xmlns="http://foo" fo',
        'o="&quot;" id="1" ',
        '/>'
      ];

      // when
      var result = collectProxy(chunks, ns);

      // then
      assert.equal(result.error, undefined);
      assert.deepEqual(result.events, [
        [
          'openTag',
          'foo:root',
          'root',
          { 'xmlns': 'http://foo', 'foo': '&quot;', 'id': '1' },
          {
            'foo': 'foo',
            'foo$uri': 'http://foo',
            'xmlns': 'foo',
            'xmlns$uri': 'http://foo',
            'xml': 'xml',
            'xml$uri': 'http://www.w3.org/XML/1998/namespace'
          },
          true
        ],
        [ 'closeTag', 'foo:root' ]
      ]);
    });


    it('should be independent of chunk boundaries', function() {

      // given
      var xml = '<root xmlns="http://foo" foo="&quot;" id="1">hi</root>';

      // when
      var whole = collectProxy([ xml ], ns);
      var perChar = collectProxy(xml.split(''), ns);

      // then
      assert.equal(whole.error, undefined);
      assert.equal(perChar.error, undefined);
      assert.deepEqual(perChar.events, whole.events);
    });

  });

});
