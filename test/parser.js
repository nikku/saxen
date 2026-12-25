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


    function collectWarningContexts(xml) {
      var parser = new Parser();
      var contexts = [];

      parser.on('openTag', function(name, getAttrs) {
        getAttrs();
      });

      parser.on('warn', function(warning, getContext) {
        contexts.push(getContext());
      });

      assert.ifError(parser.parse(xml));

      return contexts;
    }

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
      var error = parser.parse('<root><stop /><a /></root>');

      // then
      assert.equal(error, null);
      assert.deepEqual(events, [ 'root', 'stop' ]);
    });

  });

});
