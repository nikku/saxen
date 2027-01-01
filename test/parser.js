import {
  Parser
} from 'saxen';

import assert from 'node:assert';


describe('parser', function() {

  describe('reuse', function() {

    it('should reset state between parses', function() {

      // given
      var parser = new Parser();

      var openTags = [];
      parser.on('openTag', function(name) {
        openTags.push(name);
      });

      // when
      parser.parse('<a/>');
      parser.parse('<b/>');

      // then
      assert.deepEqual(openTags, [ 'a', 'b' ]);
    });


    it('should reset namespaces between parses', function() {

      // given
      var parser = new Parser();

      parser.ns({ 'urn:foo': 'foo' });

      var openTags = [];
      parser.on('openTag', function(name) {
        openTags.push(name);
      });

      parser.parse('<a:root xmlns:a="urn:1" />');

      // when
      parser.parse('<b:root xmlns:b="urn:1"><c:child xmlns:c="urn:foo" /></b:root>');

      // then
      assert.deepEqual(openTags, [ 'a:root', 'b:root', 'foo:child' ]);
    });


    it('should reset generated prefixes between parses', function() {

      // given
      var parser = new Parser();

      parser.ns({});

      var openTags = [];
      parser.on('openTag', function(name) {
        openTags.push(name);
      });

      parser.parse('<a xmlns="urn:1" />');

      // when
      parser.parse('<b xmlns="urn:2" />');

      // then
      assert.deepEqual(openTags, [ 'ns0:a', 'ns0:b' ]);
    });


    it('should reset parse context after stream', function() {

      // given
      var parser = new Parser();
      var context;

      parser.on('error', function() { });

      parser.on('openTag', function(name, getAttrs, decodeEntities, selfClosing, getContext) {
        context = getContext();
      });

      parser.write('<a>\n\n  <b').end();

      // when
      parser.parse('<c />');

      // then
      assert.deepEqual(context, {
        line: 0,
        column: 0,
        data: '<c />'
      });
    });

  });


  describe('context', function() {

    it('should locate many lines in linear time', function() {

      // given
      var count = 20000;
      var tag = '<root ' + 'a '.repeat(count) + '/>';

      // when
      var contexts = collectWarningContexts('\n'.repeat(count * 2) + tag);

      // then
      assert.equal(contexts.length, count);
      assert.deepEqual(contexts[count - 1], {
        line: count * 2,
        column: 0,
        data: tag
      });
    });


    it('should locate long line in linear time', function() {

      // given
      var count = 20000;
      var tag = '<root ' + 'a '.repeat(count) + '/>';

      // when
      var contexts = collectWarningContexts(tag + ' '.repeat(count * 500));

      // then
      assert.equal(contexts.length, count);
      assert.deepEqual(contexts[count - 1], {
        line: 0,
        column: 0,
        data: tag
      });
    });


    it('should provide <data> when reading attributes after parsing', function() {

      // given
      var parser = new Parser();
      var readAttrs;
      var context;

      parser.on('openTag', function(name, getAttrs) {
        readAttrs = getAttrs;
      });

      parser.on('warn', function(warning, getContext) {
        context = getContext();
      });

      parser.parse('<root a />');

      // when
      readAttrs();

      // then
      assert.deepEqual(context, { data: '', line: 0, column: 0 });
    });


    function collectWarningContexts(xml) {
      var parser = new Parser();
      var contexts = [];

      parser.on('openTag', function(name, getAttrs) {
        getAttrs();
      });

      parser.on('warn', function(warning, getContext) {
        contexts.push(getContext());
      });

      parser.parse(xml);

      return contexts;
    }

  });


  describe('namespaces', function() {

    it('should normalize names with long prefix in linear time', function() {

      // given
      var count = 4000;
      var attrs = '';

      for (var i = 0; i < count; i++) {
        attrs += ' a:b' + i + '=""';
      }

      var parser = new Parser().ns();
      var names;

      parser.on('openTag', function(name, getAttrs) {
        names = Object.keys(getAttrs());
      });

      // when
      parser.parse('<root xmlns:' + 'p'.repeat(32000) + '="urn:a" xmlns:a="urn:a"' + attrs + ' />');

      // then
      assert.equal(names.length, count + 2);
      assert.equal(names[count + 1], 'ns0:b' + (count - 1));
    });

  });


  describe('#stop', function() {

    it('should ignore remaining input', function() {

      // given
      var parser = new Parser();
      var events = [];

      parser.on('openTag', function(name) {
        events.push(name);

        if (name === 'stop') {
          parser.stop();
        }
      });

      // when
      parser.parse('<root><stop /><a /></root>');

      // then
      assert.deepEqual(events, [ 'root', 'stop' ]);
    });

  });

});
