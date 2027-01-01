import assert from 'node:assert';

import {
  decode,
  Parser
} from 'saxen';


describe('decode', function() {

  describe('should decode predefined entity', function() {

    [
      [ '&amp;', '&' ],
      [ '&apos;', '\'' ],
      [ '&gt;', '>' ],
      [ '&lt;', '<' ],
      [ '&quot;', '"' ],
      [ '&QUOT;', '"' ]
    ].forEach(function([ encoded, expected ]) {

      it(encoded, function() {
        assert.equal(decode(encoded), expected);
      });

    });

  });


  describe('should keep unknown entity', function() {

    [
      '&Quot;',
      '&raquo;',
      '&constructor;'
    ].forEach(function(encoded) {

      it(encoded, function() {
        assert.equal(decode(encoded), encoded);
      });

    });

  });


  it('should decode decimal character references', function() {
    assert.equal(decode('&#9;&#10;&#13;&#38;&#0123;'), '\t\n\r&{');
  });


  it('should decode hex character references', function() {
    assert.equal(decode('&#x0130;&#xD7FF;&#xd7ff;&#xE000;&#xFFFD;'), '\u0130\uD7FF\uD7FF\uE000\uFFFD');
  });


  it('should decode astral character references', function() {
    assert.equal(decode('&#x10000;&#x10FFFF;&#1114111;'), '\u{10000}\u{10FFFF}\u{10FFFF}');
  });


  it('should keep out of range character references', function() {

    // given
    var outOfRange = '&#x110000;&#1114112;&#' + '9'.repeat(400) + ';';

    // then
    assert.equal(decode(outOfRange), outOfRange);
  });


  describe('should keep malformed reference', function() {

    [
      '&',
      '&lt',
      '&#;',
      '&#38',
      '&#x;',
      '&#X41;'
    ].forEach(function(malformed) {

      it(malformed, function() {
        var text = 'a ' + malformed + ' b';

        assert.equal(decode(text), text);
      });

    });

  });


  it('should decode once', function() {
    assert.equal(decode('&amp;lt;&amp;#38;'), '&lt;&#38;');
  });


  it('should decode within text', function() {
    assert.equal(decode('a &lt; b &amp;&amp; c &#62; d'), 'a < b && c > d');
  });


  it('should decode next to kept references', function() {
    assert.equal(decode('&#x110000;&lt;&raquo;&gt;&#;&amp;'), '&#x110000;<&raquo;>&#;&');
  });


  describe('should be passed to hook', function() {

    it('openTag', function() {

      // given
      var parser = new Parser();
      var decoder;

      parser.on('openTag', function(name, getAttrs, decodeEntities) {
        decoder = decodeEntities;
      });

      // when
      parser.parse('<root />');

      // then
      assert.strictEqual(decoder, decode);
    });


    [ 'closeTag', 'text', 'comment', 'attention' ].forEach(function(hook) {

      it(hook, function() {

        // given
        var parser = new Parser();
        var decoder;

        parser.on(hook, function(value, decodeEntities) {
          decoder = decodeEntities;
        });

        // when
        parser.parse('<!DOCTYPE root><root>text<!--comment--></root>');

        // then
        assert.strictEqual(decoder, decode);
      });

    });

  });

});
