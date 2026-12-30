import assert from 'node:assert';

import {
  Parser
} from 'saxen';


describe('modes', function() {

  describe('should parse in proxy mode', function() {

    it('exposing additional details', function() {

      var parser = new Parser({ proxy: true });

      parser.ns({
        'http://ns': 'ns'
      });

      var counter = 0;

      parser.on('openTag', function(el, decodeEntities) {
        counter++;

        assert.equal(el.name, 'ns:root');
        assert.equal(el.originalName, 'root');

        assert.deepEqual(el.attrs, {
          xmlns: 'http://ns',
          foo: '&quot;'
        });

        assert.deepEqual(el.ns, {
          'ns': 'ns',
          'ns$uri': 'http://ns',
          'xmlns': 'ns',
          'xmlns$uri': 'http://ns',
          'xml': 'xml',
          'xml$uri': 'http://www.w3.org/XML/1998/namespace'
        });

        assert.equal(decodeEntities(el.attrs.foo), '"');
      });

      // when
      parser.parse('<root xmlns="http://ns" foo="&quot;" />');

      // then
      assert.ok(counter === 1, 'parsed one node');
    });


    it('providing clonable properties', function() {

      var parser = new Parser({ proxy: true });

      parser.ns({
        'http://ns': 'ns'
      });

      var counter = 0;

      parser.on('openTag', function(el, decodeEntities) {
        counter++;

        // clone
        var clone = Object.assign({}, el);

        assert.equal(clone.name, 'ns:root');
        assert.equal(clone.originalName, 'root');

        assert.deepEqual(clone.attrs, {
          xmlns: 'http://ns',
          foo: '&quot;'
        });

        assert.deepEqual(clone.ns, {
          'ns': 'ns',
          'ns$uri': 'http://ns',
          'xmlns': 'ns',
          'xmlns$uri': 'http://ns',
          'xml': 'xml',
          'xml$uri': 'http://www.w3.org/XML/1998/namespace'
        });
      });

      // when
      parser.parse('<root xmlns="http://ns" foo="&quot;" />');

      // then
      assert.ok(counter === 1, 'parsed one node');
    });


    it('exposing stable ns snapshots', function() {

      // given
      var parser = new Parser({ proxy: true });

      parser.ns({
        'urn:1': 'one',
        'urn:2': 'two'
      });

      var captured, capturedAgain;

      parser.on('openTag', function(el) {
        if (el.originalName === 'a:x') {
          captured = el.ns;
          capturedAgain = el.ns;
        }
      });

      // when
      parser.parse(
        '<root xmlns:a="urn:1">' +
          '<a:x xmlns:b="urn:2">' +
            '<b:y />' +
          '</a:x>' +
        '</root>'
      );

      // then
      // snapshot is cached while matrix is unchanged
      assert.strictEqual(captured, capturedAgain);

      // captured snapshot remains valid after parse moved on
      assert.deepEqual(captured, {
        'one': 'one',
        'one$uri': 'urn:1',
        'two': 'two',
        'two$uri': 'urn:2',
        'a': 'one',
        'a$uri': 'urn:1',
        'b': 'two',
        'b$uri': 'urn:2',
        'xml': 'xml',
        'xml$uri': 'http://www.w3.org/XML/1998/namespace'
      });
    });


    it('exposing implicitly declared <xml> namespace', function() {

      // given
      var parser = new Parser({ proxy: true }).ns();

      var ns;

      parser.on('openTag', function(el) {
        ns = el.ns;
      });

      // when
      parser.parse('<root xml:lang="en" />');

      // then
      assert.deepEqual(ns, {
        'xml': 'xml',
        'xml$uri': 'http://www.w3.org/XML/1998/namespace'
      });
    });


    it('exposing remapped <xml> namespace', function() {

      // given
      var parser = new Parser({ proxy: true }).ns({
        'http://www.w3.org/XML/1998/namespace': 'x'
      });

      var ns;

      parser.on('openTag', function(el) {
        ns = el.ns;
      });

      // when
      parser.parse('<root xml:lang="en" />');

      // then
      assert.deepEqual(ns, {
        'x': 'x',
        'x$uri': 'http://www.w3.org/XML/1998/namespace',
        'xml': 'x',
        'xml$uri': 'http://www.w3.org/XML/1998/namespace'
      });
    });


    it('exposing removed default namespace', function() {

      // given
      var parser = new Parser({ proxy: true }).ns();

      var ns;

      parser.on('openTag', function(el) {
        if (el.originalName === 'a') {
          ns = el.ns;
        }
      });

      // when
      parser.parse('<root xmlns="http://foo"><a xmlns="" /></root>');

      // then
      assert.equal(ns['xmlns'], '');
      assert.equal(ns['xmlns$uri'], '');
      assert.ok(!('$uri' in ns));
    });


    describe('exposing namespace of re-used prefix', function() {

      it('if declared before', function() {

        // when
        var ns = collectNs(
          '<root>' +
            '<p:a xmlns:p="urn:1" />' +
            '<p:b xmlns:p="urn:2">' +
              '<q:c xmlns:q="urn:1" />' +
            '</p:b>' +
          '</root>'
        );

        // then
        assert.equal(ns['p:a']['p$uri'], 'urn:1');
        assert.equal(ns['ns0:b']['ns0$uri'], 'urn:2');
        assert.equal(ns['p:c']['p$uri'], 'urn:1');
      });


      it('if declared by parent', function() {

        // when
        var ns = collectNs('<p:a xmlns:p="urn:1"><p:b xmlns:p="urn:2" /></p:a>');

        // then
        assert.equal(ns['ns0:b']['ns0$uri'], 'urn:2');
        assert.equal(ns['ns0:b']['p$uri'], 'urn:1');
      });


      it('if registered via #ns', function() {

        // when
        var ns = collectNs('<foo:a xmlns:foo="urn:1" />', { 'urn:foo': 'foo' });

        // then
        assert.equal(ns['ns0:a']['ns0$uri'], 'urn:1');
        assert.equal(ns['ns0:a']['foo$uri'], 'urn:foo');
      });


      function collectNs(xml, nsMap) {
        var parser = new Parser({ proxy: true }).ns(nsMap);
        var ns = {};

        parser.on('openTag', function(el) {
          ns[el.name] = el.ns;
        });

        parser.parse(xml);

        return ns;
      }

    });

  });


  it('should instantiate functional', function() {

    var parser = Parser();

    assert.ok(parser instanceof Parser, 'Parser() instanceof Parser');
  });

});