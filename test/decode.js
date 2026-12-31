import assert from 'node:assert';

import {
  decode,
  Parser
} from 'saxen';


describe('decode', function() {

  it('should decode entities', function() {

    var parser = new Parser();

    parser.ns();

    var counter = 0;

    parser.on('openTag', function(el, getAttrs, decodeEntities) {
      counter++;

      var attrs = getAttrs();

      assert.strictEqual(decodeEntities, decode);

      assert.equal(decodeEntities(attrs.encoded), '&\'><"&Quot;"\'&{İ&raquo;&constructor;');
    });

    var specialChars = [
      '&amp;',
      '&apos;',
      '&gt;',
      '&lt;',
      '&quot;',
      '&Quot;',
      '&QUOT;',
      '&#39;',
      '&#38;',
      '&#0123;',
      '&#x0130;',
      '&raquo;',
      '&constructor;'
    ];

    // when
    parser.parse('<root xmlns="http://ns" encoded="' + specialChars.join('') + '" />');

    // then
    assert.ok(counter === 1, 'parsed one node');
  });


  it('should decode legal character references including astral characters', function() {
    assert.equal(decode('&#9;&#10;&#13;&#32;&#xD7FF;&#xE000;&#xFFFD;&#x10000;&#1114111;&amp;#0;'),
      '\t\n\r \uD7FF\uE000\uFFFD\u{10000}\u{10FFFF}&#0;');
  });


  it('should keep out of range character references', function() {

    // given
    var outOfRange = '&#x110000;&#1114112;&#' + '9'.repeat(400) + ';';

    // when
    var decoded = decode(outOfRange + '&lt;');

    // then
    assert.equal(decoded, outOfRange + '<');
  });


  it('should keep out of range character references in comments', function() {

    // given
    var parser = new Parser();
    var comments = [];

    parser.on('comment', function(value, decodeEntities) {
      comments.push(decodeEntities(value));
    });

    // when
    parser.parse('<root><!--&#x110000;--></root>');

    // then
    assert.deepEqual(comments, [ '&#x110000;' ]);
  });

});