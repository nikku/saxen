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
