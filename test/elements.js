import assert from 'node:assert';

import { Parser } from 'saxen';

import { test } from './helper.js';

// // default ns:
// // {
// //     'http://search.yahoo.com/mrss/': 'media',
// //     'http://www.w3.org/1999/xhtml': 'xhtml',
// //     'http://www.w3.org/2005/Atom': 'atom',
// //     'http://purl.org/rss/1.0/': 'rss',
// // }

describe('elements', function() {

  test({
    xml: '<div/>',
    expect: [
      [ 'openTag', 'div', {}, true ],
      [ 'closeTag', 'div', true ],
    ],
  });


  test({
    xml: '<div />',
    expect: [
      [ 'openTag', 'div', {}, true ],
      [ 'closeTag', 'div', true ],
    ],
  });


  test({
    xml: '<div></div>',
    expect: [
      [ 'openTag', 'div', {}, false ],
      [ 'closeTag', 'div', false ],
    ]
  });


  test({
    xml: '<DIV/>',
    expect: [
      [ 'openTag', 'DIV', {}, true ],
      [ 'closeTag', 'DIV', true ],
    ],
  });


  test({
    xml: '<dateTime.iso8601 />',
    expect: [
      [ 'openTag', 'dateTime.iso8601', {}, true ],
      [ 'closeTag', 'dateTime.iso8601', true ],
    ],
  });


  test({
    xml: '<DIV />',
    expect: [
      [ 'openTag', 'DIV', {}, true ],
      [ 'closeTag', 'DIV', true ],
    ],
  });


  test({
    xml: '<DIV></DIV>',
    expect: [
      [ 'openTag', 'DIV', {}, false ],
      [ 'closeTag', 'DIV', false ],
    ]
  });


  test({
    xml: '<DIVa="B"></DIV>',
    expect: [
      [ 'openTag', 'DIV' ],
      [ 'closeTag', 'DIV' ],
    ],
  });


  test({
    xml: '<div></div >',
    expect: [
      [ 'openTag', 'div' ],
      [ 'error', 'mismatched closing tag' ],
    ]
  });


  test({
    xml: '\n\x01asdasd',
    expect: [
      [ 'error', 'missing start tag' ]
    ]
  });


  test({
    xml: '<!XXXXX zzzz="eeee">',
    expect: [
      [ 'attention', '<!XXXXX zzzz="eeee">', {
        data: '<!XXXXX zzzz="eeee">',
        line: 0,
        column: 0
      } ],
    ],
  });


  test({
    xml: '<!-- HELLO -->',
    expect: [
      [ 'comment', ' HELLO ', {
        data: '<!-- HELLO -',
        line: 0,
        column: 0
      } ],
    ],
  });


  test({
    xml: '<!-- HELLO',
    expect: [
      [ 'error', 'unclosed comment', {
        data: '<!-- HELLO',
        line: 0,
        column: 0
      } ],
    ],
  });


  // closing delimiter overlapping the opening one
  test({
    xml: '<a><!--><b/>--><!---><b/>--></a>',
    expect: [
      [ 'openTag', 'a' ],
      [ 'comment', '><b/>' ],
      [ 'comment', '-><b/>' ],
      [ 'closeTag', 'a' ],
    ],
  });


  test({
    xml: '<a><!----><b/></a>',
    expect: [
      [ 'openTag', 'a' ],
      [ 'comment', '' ],
      [ 'openTag', 'b' ],
      [ 'closeTag', 'b' ],
      [ 'closeTag', 'a' ],
    ],
  });


  test({
    xml: '<!-->',
    expect: [
      [ 'error', 'unclosed comment' ],
    ],
  });


  test({
    xml: '<!--->',
    expect: [
      [ 'error', 'unclosed comment' ],
    ],
  });


  test({
    xml: '<a><?><b/>?></a>',
    expect: [
      [ 'openTag', 'a' ],
      [ 'question', '<?><b/>?>' ],
      [ 'closeTag', 'a' ],
    ],
  });


  test({
    xml: '<?>',
    expect: [
      [ 'error', 'unclosed tag' ],
    ],
  });


  test({
    xml: '</a>',
    expect: [
      [ 'error', 'unexpected closing tag' ],
    ],
  });


  test({
    xml: '<!- HELLO',
    expect: [
      [ 'error', 'unclosed tag', {
        line: 0,
        column: 0,
        data: '<!- HELLO'
      } ]
    ],
  });


  test({
    xml: '<? QUESTION ?>',
    expect: [
      [ 'question', '<? QUESTION ?>', {
        data: '<? QUESTION ?',
        line: 0,
        column: 0
      } ],
    ],
  });


  test({
    xml: '<? QUESTION',
    expect: [
      [ 'error', 'unclosed tag', {
        data: '<? QUESTION',
        line: 0,
        column: 0
      } ],
    ],
  });


  test({
    xml: '<a><b/></a>',
    expect: [
      [ 'openTag', 'a', {}, false ],
      [ 'openTag', 'b', {}, true ],
      [ 'closeTag', 'b', true ],
      [ 'closeTag', 'a', false ],
    ],
  });


  test({
    xml: '<open',
    expect: [
      [ 'error', 'unclosed tag' ],
    ],
  });


  test({
    xml: '<open /',
    expect: [
      [ 'error', 'unclosed tag' ],
    ],
  });


  test({
    xml: '<=div></=div>',
    expect: [
      [ 'error', 'illegal element name <=div>', {
        data: '<=div>',
        line: 0,
        column: 0
      } ],
    ],
  });


  test({
    xml: '<div=></div=>',
    expect: [
      [ 'error', 'illegal element name <div=>' ],
    ],
  });


  // non-ASCII nodeName / first char
  test({
    xml: '<été/>',
    expect: [
      [ 'openTag', 'été', {}, true ],
      [ 'closeTag', 'été', true ],
    ],
  });


  // non-ASCII nodeName / attributes
  test({
    xml: '<名前 属性="値"></名前>',
    expect: [
      [ 'openTag', '名前', { '属性': '値' }, false ],
      [ 'closeTag', '名前', false ],
    ],
  });


  // non-ASCII nodeName / combining char and middle dot
  test({
    xml: '<e\u0301l·a/>',
    expect: [
      [ 'openTag', 'e\u0301l·a', {}, true ],
      [ 'closeTag', 'e\u0301l·a', true ],
    ],
  });


  // non-ASCII nodeName / outside the BMP
  test({
    xml: '<𐌰𐌱/>',
    expect: [
      [ 'openTag', '𐌰𐌱', {}, true ],
      [ 'closeTag', '𐌰𐌱', true ],
    ],
  });


  // non-ASCII nodeName / illegal first char
  test({
    xml: '<☂/>',
    expect: [
      [ 'error', 'illegal element name <☂>' ],
    ],
  });


  test({
    xml: '<·a/>',
    expect: [
      [ 'error', 'illegal element name <·a>' ],
    ],
  });


  test({
    xml: '<\u0301a/>',
    expect: [
      [ 'error', 'illegal element name <\u0301a>' ],
    ],
  });


  // non-ASCII nodeName / illegal char
  test({
    xml: '<a☂/>',
    expect: [
      [ 'error', 'illegal element name <a☂>' ],
    ],
  });


  test({
    xml: '<a×b/>',
    expect: [
      [ 'error', 'illegal element name <a×b>' ],
    ],
  });


  // non-ASCII nodeName / namespace prefix and local name
  test({
    xml: '<é:nœud xmlns:é="http://e"><é:enfant/></é:nœud>',
    ns: true,
    expect: [
      [ 'openTag', 'é:nœud', { 'xmlns:é': 'http://e' }, false ],
      [ 'openTag', 'é:enfant', {}, true ],
      [ 'closeTag', 'é:enfant', true ],
      [ 'closeTag', 'é:nœud', false ],
    ],
  });


  test({
    xml: '<a><b></c></b></a>',
    expect: [
      [ 'openTag', 'a', {}, false ],
      [ 'openTag', 'b', {}, false ],
      [ 'error', 'mismatched closing tag', { data: '</c>', line: 0, column: 6 } ],
    ],
  });


  test({
    xml: '<_a><:b></:b></_a>',
    expect: [
      [ 'openTag', '_a', {}, false ],
      [ 'openTag', ':b', {}, false ],
      [ 'closeTag', ':b', false ],
      [ 'closeTag', '_a', false ],
    ],
  });


  test({
    xml: '<root a:::="A" :b="B" ::c="C"/>',
    expect: [
      [ 'openTag', 'root', {
        'a:::': 'A',
        ':b': 'B',
        '::c': 'C'
      }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<a><!--comment text--></a>',
    expect: [
      [ 'openTag', 'a', {}, false ],
      [ 'comment', 'comment text' ],
      [ 'closeTag', 'a', false ],
    ],
  });


  test({
    xml: '<root><foo>',
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'foo' ],
      [ 'error', 'unexpected end of file', { data: '', line: 0, column: 11 } ],
    ],
  });


  test({
    xml: '<root/><f',
    expect: [
      [ 'openTag', 'root', {}, true ],
      [ 'closeTag', 'root', true ],
      [ 'error', 'unclosed tag', { data: '<f', line: 0, column: 7 } ],
    ],
  });


  test({
    xml: '<root></rof',
    expect: [
      [ 'openTag', 'root', {}, false ],
      [ 'error', 'unclosed tag', { data: '</rof', line: 0, column: 6 } ]
    ],
  });


  test({
    xml: '<root></rof</root>',
    expect: [
      [ 'openTag', 'root', {}, false ],
      [ 'error', 'mismatched closing tag', { data: '</rof</root>', line: 0, column: 6 } ]
    ],
  });


  test({
    xml: '<root>text</root>',
    expect: [
      [ 'openTag', 'root' ],
      [ 'text', 'text', {
        data: 'ext',
        line: 0,
        column: 10
      } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // text / before first tag
  test({
    xml: 'a<root />',
    expect: [
      [ 'warn', 'illegal text outside of root node', { data: 'a', line: 0, column: 0 } ],
      [ 'openTag', 'root' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // text / after last tag
  test({
    xml: '<root />a',
    expect: [
      [ 'openTag', 'root' ],
      [ 'closeTag', 'root' ],
      [ 'warn', 'illegal text outside of root node', { data: 'a', line: 0, column: 8 } ],
    ],
  });


  // text / around child element
  test({
    xml: '<root>a<child />b</root>',
    expect: [
      [ 'openTag', 'root' ],
      [ 'text', 'a' ],
      [ 'openTag', 'child' ],
      [ 'closeTag', 'child' ],
      [ 'text', 'b' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // processing instruction + whitespace outside of root node
  test({
    xml: '<?xml version="1.0" encoding="UTF-8"?>\n\t <root/>',
    expect: [
      [ 'question', '<?xml version="1.0" encoding="UTF-8"?>' ],
      [ 'openTag', 'root' ],
      [ 'closeTag', 'root' ]
    ],
  });


  // processing instruction + illegal text outside of root node
  test({
    xml: '<?xml version="1.0" encoding="UTF-8"?>\na\n<root/>\n',
    expect: [
      [ 'question', '<?xml version="1.0" encoding="UTF-8"?>' ],
      [ 'warn', 'illegal text outside of root node' ],
      [ 'openTag', 'root' ],
      [ 'closeTag', 'root' ]
    ],
  });


  // multiple-root elements
  test({
    xml: '<root /><otherRoot />\n',
    expect: [
      [ 'openTag', 'root' ],
      [ 'closeTag', 'root' ],
      [ 'openTag', 'otherRoot' ],
      [ 'closeTag', 'otherRoot' ]
    ],
  });


  // multiple-root elements / xmlns
  test({
    xml:
      '<root xmlns="http://www.w3.org/2005/Atom" />' +
      '<atom:otherRoot xmlns:atom="http://not-atom" />',
    ns: true,
    expect: [
      [ 'openTag', 'atom:root' ],
      [ 'closeTag', 'atom:root' ],
      [ 'openTag', 'ns0:otherRoot' ],
      [ 'closeTag', 'ns0:otherRoot' ]
    ],
  });


  // attributes / ""
  test({
    xml: '<root LENGTH="abc=ABC"></root>',
    expect: [
      [ 'openTag', 'root', { LENGTH: 'abc=ABC' }, false ],
      [ 'closeTag', 'root', false ],
    ],
  });


  // attributes / no xmlns assignment
  test({
    xml: '<root xmlns:xmlns="http://foo" a="B"></root>',
    expect: [
      [ 'warn', 'illegal declaration of <xmlns:xmlns>' ],
      [ 'openTag', 'root', { a: 'B' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // attributes / xmlns:xml value
  test({
    xml: '<root xmlns:xml="http://foo" a="B"></root>',
    expect: [
      [ 'openTag', 'root', { 'xmlns:xml': 'http://foo', a: 'B' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // attributes / ''
  test({
    xml: '<root length=\'abc=abc\'></root>',
    expect: [
      [ 'openTag', 'root', { length: 'abc=abc' }, false ],
      [ 'closeTag', 'root', false ],
    ],
  });


  // attributes / = inside attribute
  test({
    xml: '<root _abc="abc=abc" :abc="abc"></root>',
    expect: [
      [ 'openTag', 'root', { _abc: 'abc=abc', ':abc': 'abc' }, false ],
      [ 'closeTag', 'root', false ],
    ],
  });


  // attributes / space between attributes
  test({
    xml: '<root attr1="first"\t attr2="second"/>',
    expect: [
      [ 'openTag', 'root', { attr1: 'first', attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / no space between attributes
  test({
    xml: '<root attr1="first"attr2="second" attr1="a"b a="B" />',
    expect: [
      [ 'warn', 'illegal character after attribute <attr1>' ],
      [ 'warn', 'illegal character after attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / illegal first char
  test({
    xml: '<root =attr1="first" a="B" />',
    expect: [
      [ 'warn', 'illegal attribute name <=attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root .attr1="first" a="B" />',
    expect: [
      [ 'warn', 'illegal attribute name <.attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / open - close mismatch
  test({
    xml: '<root a="B" attr1="first\' />',
    expect: [
      [ 'warn', 'mismatched quotes for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / missing closing quotes
  test({
    xml: '<root a="B" attr1="first />',
    expect: [
      [ 'warn', 'missing closing quote for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / open - close mismatch
  test({
    xml: '<root attr1=\'first" a="B" />',
    expect: [
      [ 'warn', 'mismatched quotes for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / illegal first char attribute name
  test({
    xml: '<root $attr1="first" ☂attr1="first" attr2="second"/>',
    expect: [
      [ 'warn', 'illegal attribute name <$attr1>' ],
      [ 'warn', 'illegal attribute name <☂attr1>' ],
      [ 'openTag', 'root', { attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / unicode attr value
  test({
    xml: '<root rain="☂"/>',
    expect: [
      [ 'openTag', 'root', { rain: '☂' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / illegal first char attribute name
  test({
    xml: '<root <attr1="first" attr2="second"/>',
    expect: [
      [ 'warn', 'illegal attribute name <<attr1>' ],
      [ 'openTag', 'root', { attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / illegal attribute name char
  test({
    xml: '<root attr1☂="first" attr2="second"/>',
    expect: [
      [ 'warn', 'illegal attribute name <attr1☂>' ],
      [ 'openTag', 'root', { attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / multiple illegal attribute name chars
  test({
    xml: '<root $attr$$="first" attr2="second"/>',
    expect: [
      [ 'warn', 'illegal attribute name <$attr$$>' ],
      [ 'openTag', 'root', { attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // non-ASCII names (https://www.w3.org/TR/xml/#NT-NameStartChar)

  // non-ASCII names / element name / first char
  test({
    xml: '<über/>',
    expect: [
      [ 'openTag', 'über', {}, true ],
      [ 'closeTag', 'über', true ],
    ],
  });


  // non-ASCII names / element name / later char
  test({
    xml: '<prénom>Anne</prénom>',
    expect: [
      [ 'openTag', 'prénom', {}, false ],
      [ 'text', 'Anne' ],
      [ 'closeTag', 'prénom', false ],
    ],
  });


  // non-ASCII names / attribute name
  test({
    xml: '<person prénom="Anne" id="1"/>',
    expect: [
      [ 'openTag', 'person', { 'prénom': 'Anne', id: '1' }, true ],
      [ 'closeTag', 'person', true ],
    ],
  });


  // attributes / non-ASCII attribute name
  test({
    xml: '<root été="1" façade="2" 𐌰="3" b="4"/>',
    expect: [
      [ 'openTag', 'root', { 'été': '1', 'façade': '2', '𐌰': '3', b: '4' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / non-ASCII illegal first char attribute name
  test({
    xml: '<root ·attr1="first" attr2="second"/>',
    expect: [
      [ 'warn', 'illegal attribute name <·attr1>' ],
      [ 'openTag', 'root', { attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / non-ASCII illegal attribute name char
  test({
    xml: '<root a×b="first" attr2="second"/>',
    expect: [
      [ 'warn', 'illegal attribute name <a×b>' ],
      [ 'openTag', 'root', { attr2: 'second' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root xmlns:color_1-.0="http://color" />',
    expect: [
      [ 'openTag', 'root', { 'xmlns:color_1-.0': 'http://color' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root a:b:c="B" xmlns:b:c="http://color" />',
    expect: [
      [ 'openTag', 'root', { 'xmlns:b:c': 'http://color' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root color_1-.0="green" />',
    expect: [
      [ 'openTag', 'root', { 'color_1-.0': 'green' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / whitespace around "="
  test({
    xml: '<root a = "A" b= \'B\' c\n=\t"C" d="D"/>',
    expect: [
      [ 'openTag', 'root', { a: 'A', b: 'B', c: 'C', d: 'D' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root xmlns = "http://www.w3.org/2005/Atom" xmlns:m\n= "http://search.yahoo.com/mrss/" m:a ="A"/>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:root', {
        xmlns: 'http://www.w3.org/2005/Atom',
        'xmlns:m': 'http://search.yahoo.com/mrss/',
        'media:a': 'A'
      }, true ],
      [ 'closeTag', 'atom:root', true ],
    ],
  });


  // attributes / warnings / whitespace around "=", missing quoting
  test({
    xml: '<root a = value b = "B"/>',
    expect: [
      [ 'warn', 'missing quotes for attribute <a>' ],
      [ 'openTag', 'root', { b: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root a = b="B" c="C"/>',
    expect: [
      [ 'warn', 'missing quotes for attribute <a>' ],
      [ 'openTag', 'root', { c: 'C' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / whitespace around "=", missing value
  test({
    xml: '<root a = />',
    expect: [
      [ 'warn', 'missing quotes for attribute <a>' ],
      [ 'openTag', 'root', {}, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / attribute without value
  test({
    xml: '<root attr1 a="B"/>',
    expect: [
      [ 'warn', 'missing value for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root attr1\na="B"/>',
    expect: [
      [ 'warn', 'missing value for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / missing quoting
  test({
    xml: '<root attr1=value a="B" />',
    expect: [
      [ 'warn', 'missing quotes for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  // attributes / warnings / missing quoting
  test({
    xml: '<root attr1=value\na="B" />',
    expect: [
      [ 'warn', 'missing quotes for attribute <attr1>' ],
      [ 'openTag', 'root', { a: 'B' }, true ],
      [ 'closeTag', 'root', true ],
    ],
  });


  test({
    xml: '<root length=\'12345\'><item/></root>',
    expect: [
      [ 'openTag', 'root', { length: '12345' }, false ],
      [ 'openTag', 'item', {}, true ],
      [ 'closeTag', 'item', true ],
      [ 'closeTag', 'root', false ]
    ],
  });


  test({
    xml: '<r><![CDATA[ this is ]]><![CDATA[ this is [] ]]></r>',
    expect: [
      [ 'openTag', 'r' ],
      [ 'cdata', ' this is ' ],
      [ 'cdata', ' this is [] ' ],
      [ 'closeTag', 'r' ],
    ],
  });


  test({
    xml: '<r><![CDATA[[[[[[[[[]]]]]]]]]]></r>',
    expect: [
      [ 'openTag', 'r' ],
      [ 'cdata', '[[[[[[[[]]]]]]]]' ],
      [ 'closeTag', 'r' ],
    ],
  });


  test({
    xml: '<r><![CDATA[</r>',
    expect: [
      [ 'openTag', 'r' ],
      [ 'error', 'unclosed cdata' ],
    ],
  });


  test({
    xml: '<r>&lt;![CDATA[ this is ]]&gt;</r>',
    expect: [
      [ 'openTag', 'r' ],
      [ 'text', '&lt;![CDATA[ this is ]]&gt;' ],
      [ 'closeTag', 'r' ],
    ],
  });


  test({
    xml: '<r a="&#x1F600;">&#128512;&amp;#0;</r>',
    expect: [
      [ 'openTag', 'r', { a: '&#x1F600;' } ],
      [ 'text', '&#128512;&amp;#0;' ],
      [ 'closeTag', 'r' ],
    ],
  });


  test({
    xml: '<r xmlns="http://www.w3.org/2005/&#65;tom"/>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:r', { xmlns: 'http://www.w3.org/2005/&#65;tom' } ],
      [ 'closeTag', 'atom:r' ],
    ],
  });


  test({
    xml: '<r><![CDATA[&#0;]]><!-- &#0; --></r>',
    expect: [
      [ 'openTag', 'r' ],
      [ 'cdata', '&#0;' ],
      [ 'comment', ' &#0; ' ],
      [ 'closeTag', 'r' ],
    ],
  });

  [
    '&#0;', '&#8;', '&#11;', '&#31;', '&#xD800;', '&#xDFFF;',
    '&#xFFFE;', '&#xFFFF;', '&#1114112;', '&#x110000;',
    '&#X1f600;', '&#NaN;', '&#;', '&#x;', '&#65', '&#'
  ].forEach(function(ref) {
    [ false, true ].forEach(function(ns) {
      test({
        xml: '<r>' + ref + '</r>',
        ns: ns,
        expect: [
          [ 'openTag', 'r' ],
          [ 'error', 'illegal character reference' ],
        ],
      });


      test({
        xml: '<r a="' + ref + '"/>',
        ns: ns,
        expect: [
          [ 'error', 'illegal character reference' ],
        ],
      });


      test({
        xml: '<r xmlns="' + ref + '"/>',
        ns: ns,
        expect: [
          [ 'error', 'illegal character reference' ],
        ],
      });
    });
  });

  test({
    xml: '<html><head><script>\'<div>foo</div></\'</script></head></html>',
    expect: [
      [ 'openTag', 'html' ],
      [ 'openTag', 'head' ],
      [ 'openTag', 'script' ],
      [ 'text', '\'' ],
      [ 'openTag', 'div' ],
      [ 'text', 'foo' ],
      [ 'closeTag', 'div' ],
      [ 'error', 'mismatched closing tag' ],
    ]
  });


  // namespaces
  test({
    xml: '<xmlns/>',
    ns: true,
    expect: [
      [ 'openTag', 'xmlns' ],
      [ 'closeTag', 'xmlns' ],
    ]
  });


  // no root namespace (broken rss?)
  test({
    xml: '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">' +
           '<channel></channel>' +
         '</rss>',
    ns: true,
    expect: [
      [ 'openTag', 'rss', { 'xmlns:atom': 'http://www.w3.org/2005/Atom', version: '2.0' } ],
      [ 'openTag', 'channel' ],
      [ 'closeTag', 'channel' ],
      [ 'closeTag', 'rss' ]
    ]
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" id="aa" media:title="bb"/>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'media:title': 'bb' } ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" id="aa" media:title="bb"></feed>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'media:title': 'bb' } ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://search.yahoo.com/mrss/" id="aa" m:title="bb"/>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'media:title': 'bb' } ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:a="http://www.w3.org/2005/Atom" id="aa" a:title="bb"/>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'atom:title': 'bb' } ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><media:title>text</media:title></feed>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed' ],
      [ 'openTag', 'media:title' ],
      [ 'text', 'text' ],
      [ 'closeTag', 'media:title' ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://search.yahoo.com/mrss/"><m:title>text</m:title></feed>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed' ],
      [ 'openTag', 'media:title' ],
      [ 'text', 'text' ],
      [ 'closeTag', 'media:title' ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:a="http://www.w3.org/2005/Atom"><a:title>text</a:title></feed>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed' ],
      [ 'openTag', 'atom:title' ],
      [ 'text', 'text' ],
      [ 'closeTag', 'atom:title' ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  test({
    xml: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://search.yahoo.com/mrss/" id="aa" m:title="bb"><m:text/></feed>',
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'media:title': 'bb' } ],
      [ 'openTag', 'media:text' ],
      [ 'closeTag', 'media:text' ],
      [ 'closeTag', 'atom:feed' ],
    ],
  });


  // un-registered namespace handling
  test({
    xml: '<root xmlns="http://foo" xmlns:bar="http://bar" id="aa" bar:title="bb"><bar:child /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:root', { id: 'aa', 'bar:title': 'bb' } ],
      [ 'openTag', 'bar:child' ],
      [ 'closeTag', 'bar:child' ],
      [ 'closeTag', 'ns0:root' ],
    ],
  });


  // context with whitespace
  test({
    xml: (
      '<feed xmlns="http://www.w3.org/2005/Atom" \r\n' +
      '      xmlns:m="http://search.yahoo.com/mrss/" id="aa" m:title="bb">\r' +
      '  <m:text/>\n' +
      '</feed>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'media:title': 'bb' }, false, {
        line: 0,
        column: 0,
        data: '<feed xmlns="http://www.w3.org/2005/Atom" \r\n      xmlns:m="http://search.yahoo.com/mrss/" id="aa" m:title="bb">'
      } ],
      [ 'text', '\r  ' ],
      [ 'openTag', 'media:text', {}, true, { line: 2, column: 2, data: '<m:text/>' } ],
      [ 'closeTag', 'media:text', true, { line: 2, column: 2, data: '<m:text/>' } ],
      [ 'text', '\n' ],
      [ 'closeTag', 'atom:feed', false, {
        line: 3,
        column: 0,
        data: '</feed>'
      } ],
    ],
  });


  // context at end of file
  test({
    xml: '<root>\n  <a />\n  b',
    expect: [
      [ 'openTag', 'root' ],
      [ 'text', '\n  ' ],
      [ 'openTag', 'a' ],
      [ 'closeTag', 'a' ],
      [ 'error', 'unexpected end of file', { line: 1, column: 7, data: '\n  b' } ],
    ],
  });


  // context after last tag
  test({
    xml: '<root>\n</root>a',
    expect: [
      [ 'openTag', 'root' ],
      [ 'text', '\n' ],
      [ 'closeTag', 'root' ],
      [ 'warn', 'illegal text outside of root node', { line: 1, column: 7, data: 'a' } ],
    ],
  });


  // context without whitespace
  test({
    xml: (
      '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://search.yahoo.com/mrss/" id="aa" m:title="bb">' +
        '<m:text/>' +
      '</feed>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'atom:feed', { id: 'aa', 'media:title': 'bb' }, false, {
        line: 0,
        column: 0,
        data: '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:m="http://search.yahoo.com/mrss/" id="aa" m:title="bb">'
      } ],
      [ 'openTag', 'media:text', {}, true, { line: 0, column: 103, data: '<m:text/>' } ],
      [ 'closeTag', 'media:text', true, { line: 0, column: 103, data: '<m:text/>' } ],
      [ 'closeTag', 'atom:feed', false, {
        line: 0,
        column: 112,
        data: '</feed>'
      } ],
    ],
  });


  // context with anonymous namespace
  test({
    xml: (
      '<foo xmlns="http://this" xmlns:that="http://that" id="aa" that:title="bb" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { id: 'aa', 'that:title': 'bb' }, true, {
        line: 0,
        column: 0,
        data: '<foo xmlns="http://this" xmlns:that="http://that" id="aa" that:title="bb" />'
      } ],
      [ 'closeTag', 'ns0:foo', true, {
        line: 0,
        column: 0,
        data: '<foo xmlns="http://this" xmlns:that="http://that" id="aa" that:title="bb" />'
      } ],
    ],
  });


  // nested namespace handling
  test({
    xml: (
      '<foo xmlns="http://this" xmlns:bar="http://bar">' +
        '<t xmlns="http://that" id="aa" bar:title="bb" />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', {}, false ],
      [ 'openTag', 'ns1:t', { id: 'aa', 'bar:title': 'bb' }, true ],
      [ 'closeTag', 'ns1:t', true ],
      [ 'closeTag', 'ns0:foo', false ],
    ],
  });


  // nested <unprefixed /> namespace handling
  test({
    xml: (
      '<foo xmlns="http://this" xmlns:bar="http://bar">' +
        '<t xmlns="http://that">' +
          '<n/>' +
          '<n/>' +
        '</t>' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'openTag', 'ns1:t' ],
      [ 'openTag', 'ns1:n' ],
      [ 'closeTag', 'ns1:n' ],
      [ 'openTag', 'ns1:n' ],
      [ 'closeTag', 'ns1:n' ],
      [ 'closeTag', 'ns1:t' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // nested <unprefixed></unprefixed> with default namespace
  test({
    xml: (
      '<foo xmlns="http://this" xmlns:bar="http://bar">' +
        '<t xmlns="http://that">' +
          '<n id="b" bar:title="BAR"></n>' +
        '</t>' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'openTag', 'ns1:t' ],
      [ 'openTag', 'ns1:n', { id: 'b', 'bar:title': 'BAR' } ],
      [ 'closeTag', 'ns1:n' ],
      [ 'closeTag', 'ns1:t' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // nested <unprefixed /> with non-default namespace handling
  test({
    xml: (
      '<foo:root xmlns:foo="http://foo" xmlns:bar="http://bar">' +
        '<bar:outer>' +
          '<nested/>' +
        '</bar:outer>' +
      '</foo:root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'foo:root' ],
      [ 'openTag', 'bar:outer' ],
      [ 'openTag', 'nested' ],
      [ 'closeTag', 'nested' ],
      [ 'closeTag', 'bar:outer' ],
      [ 'closeTag', 'foo:root' ],
    ],
  });


  // nested namespace re-declaration
  test({
    xml: (
      '<foo xmlns="http://this" xmlns:bar="http://bar">' +
        '<t xmlns="http://that" xmlns:b="http://bar">' +
          '<b:other bar:attr="BAR" />' +
        '</t>' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'openTag', 'ns1:t' ],
      [ 'openTag', 'bar:other', { 'bar:attr': 'BAR' } ],
      [ 'closeTag', 'bar:other' ],
      [ 'closeTag', 'ns1:t' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // default namespace removal
  test({
    parser: new Parser().ns({ 'http://foo': 'foo' }),
    xml: (
      '<root xmlns="http://foo">' +
        '<a xmlns="" id="A"><b/></a>' +
        '<c/>' +
      '</root>'
    ),
    expect: [
      [ 'openTag', 'foo:root', { xmlns: 'http://foo' }, false ],
      [ 'openTag', 'a', { xmlns: '', id: 'A' }, false ],
      [ 'openTag', 'b', {}, true ],
      [ 'closeTag', 'b', true ],
      [ 'closeTag', 'a', false ],
      [ 'openTag', 'foo:c', {}, true ],
      [ 'closeTag', 'foo:c', true ],
      [ 'closeTag', 'foo:root', false ],
    ],
  });


  // default namespace removal / self-closing element
  test({
    parser: new Parser().ns({ 'http://foo': 'foo' }),
    xml: '<root xmlns="http://foo"><a xmlns=""/><b/></root>',
    expect: [
      [ 'openTag', 'foo:root', { xmlns: 'http://foo' }, false ],
      [ 'openTag', 'a', { xmlns: '' }, true ],
      [ 'closeTag', 'a', true ],
      [ 'openTag', 'foo:b', {}, true ],
      [ 'closeTag', 'foo:b', true ],
      [ 'closeTag', 'foo:root', false ],
    ],
  });


  // default namespace removal / prefixed names
  test({
    parser: new Parser().ns({ 'http://foo': 'foo' }),
    xml: (
      '<root xmlns="http://foo" xmlns:f="http://foo">' +
        '<a xmlns="" f:id="A" id="B"><f:b/></a>' +
      '</root>'
    ),
    expect: [
      [ 'openTag', 'foo:root', { xmlns: 'http://foo', 'xmlns:f': 'http://foo' }, false ],
      [ 'openTag', 'a', { xmlns: '', 'foo:id': 'A', id: 'B' }, false ],
      [ 'openTag', 'foo:b', {}, true ],
      [ 'closeTag', 'foo:b', true ],
      [ 'closeTag', 'a', false ],
      [ 'closeTag', 'foo:root', false ],
    ],
  });


  // default namespace removal / nested re-declaration
  test({
    parser: new Parser().ns({ 'http://foo': 'foo' }),
    xml: (
      '<root xmlns="http://foo">' +
        '<a xmlns=""><b xmlns="http://foo"/><c/></a>' +
      '</root>'
    ),
    expect: [
      [ 'openTag', 'foo:root', { xmlns: 'http://foo' }, false ],
      [ 'openTag', 'a', { xmlns: '' }, false ],
      [ 'openTag', 'foo:b', { xmlns: 'http://foo' }, true ],
      [ 'closeTag', 'foo:b', true ],
      [ 'openTag', 'c', {}, true ],
      [ 'closeTag', 'c', true ],
      [ 'closeTag', 'a', false ],
      [ 'closeTag', 'foo:root', false ],
    ],
  });


  // default namespace removal / no default namespace
  test({
    xml: '<root xmlns=""><a xmlns="http://foo"/><b/></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root', { xmlns: '' }, false ],
      [ 'openTag', 'ns0:a', { xmlns: 'http://foo' }, true ],
      [ 'closeTag', 'ns0:a', true ],
      [ 'openTag', 'b', {}, true ],
      [ 'closeTag', 'b', true ],
      [ 'closeTag', 'root', false ],
    ],
  });


  // default namespace removal / prefix with empty namespace
  test({
    xml: '<root xmlns:p=""><a xmlns=""/></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root', { 'xmlns:p': '' }, false ],
      [ 'openTag', 'a', { xmlns: '' }, true ],
      [ 'closeTag', 'a', true ],
      [ 'closeTag', 'root', false ],
    ],
  });


  // test namespace attribute exposure
  test({
    xml: (
      '<foo xmlns="http://xxx"></foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { xmlns: 'http://xxx' } ],
      [ 'closeTag', 'ns0:foo', false ],
    ],
  });


  // test namespace attribute rewrite
  test({
    xml: (
      '<foo xmlns="http://xxx" xmlns:a="http://www.w3.org/2005/Atom" a:xx="foo"></foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', {
        'xmlns:a': 'http://www.w3.org/2005/Atom',
        'xmlns': 'http://xxx',
        'atom:xx': 'foo'
      } ],
      [ 'closeTag', 'ns0:foo', false ],
    ],
  });


  // test missing namespace / element
  test({
    xml: (
      '<foo xmlns="http://xxx">' +
        '<bar:unknown />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'error', 'missing namespace for prefix <bar>', {
        data: '<bar:unknown />',
        line: 0,
        column: 24
      } ]
    ],
  });


  // missing namespace / element with prototype-member prefix
  //
  // prefixes equal to Object.prototype member names must be treated
  // as missing namespaces, not silently accepted via prototype lookup
  test({
    xml: (
      '<foo xmlns="http://xxx">' +
        '<__proto__:unknown />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'error', 'missing namespace for prefix <__proto__>' ]
    ],
  });


  test({
    xml: (
      '<foo xmlns="http://xxx">' +
        '<constructor:unknown />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'error', 'missing namespace for prefix <constructor>' ]
    ],
  });


  // attributes / missing namespace for prototype-member prefix
  test({
    xml: (
      '<foo xmlns="http://xxx" __proto__:bar="BAR" />'
    ),
    ns: true,
    expect: [
      [ 'warn', 'missing namespace for prefix <__proto__>' ],
      [ 'openTag', 'ns0:foo' ],
      [ 'closeTag', 'ns0:foo' ]
    ],
  });


  test({
    xml: (
      '<foo xmlns="http://xxx" hasOwnProperty:bar="BAR" />'
    ),
    ns: true,
    expect: [
      [ 'warn', 'missing namespace for prefix <hasOwnProperty>' ],
      [ 'openTag', 'ns0:foo' ],
      [ 'closeTag', 'ns0:foo' ]
    ],
  });


  // implicitly declared <xml> prefix
  test({
    xml: '<foo xmlns="http://xxx" xml:lang="en"><bar xml:space="preserve"/></foo>',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { xmlns: 'http://xxx', 'xml:lang': 'en' }, false ],
      [ 'openTag', 'ns0:bar', { 'xml:space': 'preserve' }, true ],
      [ 'closeTag', 'ns0:bar', true ],
      [ 'closeTag', 'ns0:foo', false ],
    ],
  });


  test({
    xml: '<xml:foo/>',
    ns: true,
    expect: [
      [ 'openTag', 'xml:foo', {}, true ],
      [ 'closeTag', 'xml:foo', true ],
    ],
  });


  // implicitly declared <xml> prefix, mapped via #ns
  test({
    parser: new Parser().ns({ 'http://www.w3.org/XML/1998/namespace': 'x' }),
    xml: '<xml:foo xml:lang="en"/>',
    expect: [
      [ 'openTag', 'x:foo', { 'x:lang': 'en' }, true ],
      [ 'closeTag', 'x:foo', true ],
    ],
  });


  // implicitly declared <xml> prefix, <xml> mapped to other namespace via #ns
  test({
    parser: new Parser().ns({ 'http://www.w3.org/XML/1998/namespace': 'x', 'urn:other': 'xml' }),
    xml: '<xml:foo xml:lang="en"/>',
    expect: [
      [ 'openTag', 'x:foo', { 'x:lang': 'en' }, true ],
      [ 'closeTag', 'x:foo', true ],
    ],
  });


  // other prefix bound to <xml> namespace
  test({
    xml: '<foo xmlns:q="http://www.w3.org/XML/1998/namespace" q:lang="en"/>',
    ns: true,
    expect: [
      [ 'openTag', 'foo', { 'xmlns:q': 'http://www.w3.org/XML/1998/namespace', 'xml:lang': 'en' }, true ],
      [ 'closeTag', 'foo', true ],
    ],
  });


  // explicitly declared <xml> prefix
  test({
    xml: '<foo xmlns:xml="http://www.w3.org/XML/1998/namespace" xml:lang="en"/>',
    ns: true,
    expect: [
      [ 'openTag', 'foo', { 'xmlns:xml': 'http://www.w3.org/XML/1998/namespace', 'xml:lang': 'en' }, true ],
      [ 'closeTag', 'foo', true ],
    ],
  });


  // legally re-declared <xml> prefix, encoded
  test({
    xml: '<foo xmlns:xml="http://www.w3.org/XML/1998/nam&#101;space" xml:lang="en"/>',
    ns: true,
    expect: [
      [ 'openTag', 'foo', {
        'xmlns:xml': 'http://www.w3.org/XML/1998/nam&#101;space',
        'xml:lang': 'en'
      } ],
      [ 'closeTag', 'foo' ],
    ],
  });


  // illegally re-declared <xml> prefix
  test({
    xml: '<foo xmlns:xml="http://foo" b:a="1" xmlns:xml="http://bar"><bar /></foo>',
    ns: true,
    expect: [
      [ 'error', 'illegal declaration of <xmlns:xml>' ],
    ],
  });


  // reserved <xmlns> prefix used on element
  test({
    xml: '<root xmlns="http://foo"><xmlns:bar /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:root' ],
      [ 'error', 'missing namespace for prefix <xmlns>' ],
    ],
  });


  // illegally declared <xmlns> prefix used on element
  test({
    xml: '<root xmlns="http://foo" xmlns:xmlns="http://bar"><xmlns:bar /></root>',
    ns: true,
    expect: [
      [ 'warn', 'illegal declaration of <xmlns:xmlns>' ],
      [ 'openTag', 'ns0:root' ],
      [ 'error', 'missing namespace for prefix <xmlns>' ],
    ],
  });


  // prefix starting with <xmlns>
  test({
    xml: '<xmlnsfoo:bar xmlns:xmlnsfoo="http://foo" />',
    ns: true,
    expect: [
      [ 'openTag', 'xmlnsfoo:bar', { 'xmlns:xmlnsfoo': 'http://foo' } ],
      [ 'closeTag', 'xmlnsfoo:bar' ],
    ],
  });


  // illegal namespace prefix
  test({
    xml: (
      '<a$uri:foo xmlns:a$uri="http://not-atom" />'
    ),
    ns: true,
    expect: [
      [ 'error', 'illegal element name <a$uri:foo>' ],
    ],
  });


  // malformed prefixed element name / multiple colons
  test({
    xml: '<root xmlns:foo="http://foo"><foo:bar:baz /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'error', 'illegal element name <foo:bar:baz>' ],
    ],
  });


  // malformed prefixed attribute name / multiple colons
  test({
    xml: '<root xmlns:foo="http://foo" foo:bar:baz="A" foo:ok="B" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <foo:bar:baz>' ],
      [ 'openTag', 'root', { 'xmlns:foo': 'http://foo', 'foo:ok': 'B' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // malformed prefixed element name / empty prefix
  test({
    xml: '<root xmlns:foo="http://foo"><:bar /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'error', 'illegal element name <:bar>' ],
    ],
  });


  // malformed prefixed attribute name / empty prefix
  test({
    xml: '<root xmlns:foo="http://foo" :bar="A" foo:ok="B" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <:bar>' ],
      [ 'openTag', 'root', { 'xmlns:foo': 'http://foo', 'foo:ok': 'B' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // malformed prefixed element name / empty local part
  test({
    xml: '<root xmlns:foo="http://foo"><foo: /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'error', 'illegal element name <foo:>' ],
    ],
  });


  // malformed prefixed attribute name / empty local part
  test({
    xml: '<root xmlns:foo="http://foo" foo:="A" foo:ok="B" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <foo:>' ],
      [ 'openTag', 'root', { 'xmlns:foo': 'http://foo', 'foo:ok': 'B' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // malformed prefixed element name / illegal first char of local part
  test({
    xml: '<root xmlns:foo="http://foo"><foo:1 /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'error', 'illegal element name <foo:1>' ],
    ],
  });


  // malformed prefixed attribute name / illegal first char of local part
  test({
    xml: '<root xmlns:foo="http://foo" foo:1="A" foo:ok="B" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <foo:1>' ],
      [ 'openTag', 'root', { 'xmlns:foo': 'http://foo', 'foo:ok': 'B' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // malformed namespace declaration / multiple colons
  test({
    xml: '<root xmlns:foo:bar="http://foo" a="A" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <xmlns:foo:bar>' ],
      [ 'openTag', 'root', { a: 'A' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // malformed namespace declaration / empty prefix
  test({
    xml: '<root xmlns:="http://foo" a="A" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <xmlns:>' ],
      [ 'openTag', 'root', { a: 'A' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // malformed namespace declaration / illegal first char of prefix
  test({
    xml: '<root xmlns:1="http://foo" a="A" />',
    ns: true,
    expect: [
      [ 'warn', 'illegal attribute name <xmlns:1>' ],
      [ 'openTag', 'root', { a: 'A' } ],
      [ 'closeTag', 'root' ],
    ],
  });


  // non-ASCII first char of local part
  test({
    xml: '<root xmlns:foo="http://foo" foo:\u{10000}="A"><foo:\u00E9 /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root', { 'xmlns:foo': 'http://foo', 'foo:\u{10000}': 'A' } ],
      [ 'openTag', 'foo:\u00E9' ],
      [ 'closeTag', 'foo:\u00E9' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // namespace collision
  test({
    xml: (
      '<atom:foo xmlns:atom="http://not-atom" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // anonymous ns prefix collision
  test({
    xml: (
      '<foo xmlns="http://not-ns0" xmlns:ns0="http://ns0" ns0:bar="BAR" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { 'ns1:bar': 'BAR' } ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // anonymous ns prefix collision / prefix declared by parent
  test({
    xml: '<ns0:a xmlns:ns0="urn:1"><b xmlns="urn:2" /></ns0:a>',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:a' ],
      [ 'openTag', 'ns1:b' ],
      [ 'closeTag', 'ns1:b' ],
      [ 'closeTag', 'ns0:a' ],
    ],
  });


  // namespace collision / prefix re-used for other namespace
  test({
    xml: (
      '<root>' +
        '<p:a xmlns:p="urn:1" />' +
        '<p:b xmlns:p="urn:2" p:id="B">' +
          '<q:c xmlns:q="urn:1" />' +
        '</p:b>' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'p:a' ],
      [ 'closeTag', 'p:a' ],
      [ 'openTag', 'ns0:b', { 'xmlns:p': 'urn:2', 'ns0:id': 'B' } ],
      [ 'openTag', 'p:c' ],
      [ 'closeTag', 'p:c' ],
      [ 'closeTag', 'ns0:b' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // namespace collision / generated prefix declared by document
  test({
    xml: (
      '<root>' +
        '<a xmlns="urn:1" />' +
        '<b xmlns:ns0="urn:2">' +
          '<c xmlns:p="urn:1" p:id="C1" ns0:id="C2" />' +
        '</b>' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'ns0:a' ],
      [ 'closeTag', 'ns0:a' ],
      [ 'openTag', 'b' ],
      [ 'openTag', 'c', { 'xmlns:p': 'urn:1', 'ns0:id': 'C1', 'ns1:id': 'C2' } ],
      [ 'closeTag', 'c' ],
      [ 'closeTag', 'b' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // long ns prefix
  test({
    xml: `<${ 'p'.repeat(64) }:foo xmlns:${ 'p'.repeat(64) }="http://foo" />`,
    ns: true,
    expect: [
      [ 'openTag', 'p'.repeat(64) + ':foo' ],
      [ 'closeTag', 'p'.repeat(64) + ':foo' ],
    ],
  });


  // overly long ns prefix
  test({
    xml: (
      `<${ 'p'.repeat(65) }:foo xmlns:${ 'p'.repeat(65) }="http://foo" xmlns:a="http://foo" a:bar="BAR">` +
        '<a:child />' +
      `</${ 'p'.repeat(65) }:foo>`
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { ['xmlns:' + 'p'.repeat(65)]: 'http://foo', 'ns0:bar': 'BAR' } ],
      [ 'openTag', 'ns0:child' ],
      [ 'closeTag', 'ns0:child' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // overly long ns prefix, generated prefix declared by document
  test({
    xml: (
      `<root xmlns:${ 'p'.repeat(65) }="http://foo" xmlns:ns0="http://bar" ${ 'p'.repeat(65) }:id="FOO" ns0:id="BAR">` +
        '<ns0:child />' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root', {
        ['xmlns:' + 'p'.repeat(65)]: 'http://foo',
        'xmlns:ns0': 'http://bar',
        'ns0:id': 'FOO',
        'ns1:id': 'BAR'
      } ],
      [ 'openTag', 'ns1:child' ],
      [ 'closeTag', 'ns1:child' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // overly long ns prefix, re-declared by sibling
  test({
    xml: (
      '<root>' +
        `<a xmlns:${ 'p'.repeat(65) }="http://foo" />` +
        '<b xmlns:ns0="http://bar">' +
          `<c xmlns:${ 'p'.repeat(65) }="http://foo" ${ 'p'.repeat(65) }:id="FOO" ns0:id="BAR" />` +
        '</b>' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'a' ],
      [ 'closeTag', 'a' ],
      [ 'openTag', 'b' ],
      [ 'openTag', 'c', {
        ['xmlns:' + 'p'.repeat(65)]: 'http://foo',
        'ns0:id': 'FOO',
        'ns1:id': 'BAR'
      } ],
      [ 'closeTag', 'c' ],
      [ 'closeTag', 'b' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // overly long ns prefix, registered via #ns
  test({
    xml: '<a:foo xmlns:a="http://foo" />',
    parser: new Parser().ns({ 'http://foo': 'p'.repeat(65) }),
    expect: [
      [ 'openTag', 'p'.repeat(65) + ':foo' ],
      [ 'closeTag', 'p'.repeat(65) + ':foo' ],
    ],
  });


  // NOT normalize xsi:type
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="Foo" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { 'xsi:type': 'Foo' } ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // NOT remap xsi:type
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:o="http://www.w3.org/2001/XMLSchema-instance" o:type="Foo" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { 'o:type': 'Foo' } ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // NOT normalize xsi:type
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="Foo" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { 'xsi:type': 'Foo' } ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // NOT normalize prefixed xsi:type
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:bar="http://bar" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="bar:Bar" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { 'xsi:type': 'bar:Bar' } ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // NOT normalize xsi:type / preserve unknown prefix in value
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="xs:string" />'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo', { 'xsi:type': 'xs:string' } ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // NOT normalize nested xsi:type
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<bar xsi:type="Bar" />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'openTag', 'ns0:bar', { 'xsi:type': 'Bar' } ],
      [ 'closeTag', 'ns0:bar' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // normalize nested prefixed xsi:type
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:bar="http://bar" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<bar xsi:type="bar:Bar" />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'openTag', 'ns0:bar', { 'xsi:type': 'bar:Bar' } ],
      [ 'closeTag', 'ns0:bar' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // normalize nested xsi:type / preserve unknown prefix in value
  test({
    xml: (
      '<foo xmlns="http://foo" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<bar xsi:type="xs:string" />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'openTag', 'ns0:bar', { 'xsi:type': 'xs:string' } ],
      [ 'closeTag', 'ns0:bar' ],
      [ 'closeTag', 'ns0:foo' ],
    ],
  });


  // attributes / missing namespace for prefixed
  test({
    xml: (
      '<foo:foo xmlns:foo="http://foo" bar:no-ns="BAR" />'
    ),
    ns: true,
    expect: [
      [ 'warn', 'missing namespace for prefix <bar>', {
        column: 0,
        line: 0,
        data: '<foo:foo xmlns:foo="http://foo" bar:no-ns="BAR" />'
      } ],
      [ 'openTag', 'foo:foo' ],
      [ 'closeTag', 'foo:foo' ]
    ],
  });


  test({
    xml: (
      '<foo xmlns="http://foo">' +
        '<bar xx:bar="BAR" />' +
      '</foo>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'ns0:foo' ],
      [ 'warn', 'missing namespace for prefix <xx>' ],
      [ 'openTag', 'ns0:bar' ],
      [ 'closeTag', 'ns0:bar' ],
      [ 'closeTag', 'ns0:foo' ]
    ],
  });


  // attributes / missing namespace for prefixed / default ns
  test({
    xml: (
      '<foo xmlns="http://xxx" bar:no-ns="BAR" />'
    ),
    ns: true,
    expect: [
      [ 'warn', 'missing namespace for prefix <bar>' ],
      [ 'openTag', 'ns0:foo' ],
      [ 'closeTag', 'ns0:foo' ]
    ],
  });


  // whitespace / BOM at start
  test({
    xml: '\uFEFF<div>\uFEFF</div>',
    expect: [
      [ 'openTag', 'div' ],
      [ 'text', '\uFEFF' ],
      [ 'closeTag', 'div' ],
    ],
  });


  // whitespace / _ at start
  test({
    xml: ' \uFEFF<div />',
    expect: [
      [ 'openTag', 'div' ],
      [ 'closeTag', 'div' ],
    ],
  });


  // cyrillic in text
  test({
    xml: '<P>тест</P>',
    expect: [
      [ 'openTag', 'P' ],
      [ 'text', 'тест' ],
      [ 'closeTag', 'P' ],
    ],
  });


  // kanji in attribute value
  test({
    xml: '<P foo="误" />',
    expect: [
      [ 'openTag', 'P', { foo: '误' }, true ],
      [ 'closeTag', 'P' ],
    ],
  });


  // nested namespace re-declaration
  test({
    xml: '<e:root xmlns:e="http://extensions">' +
            '<bar:bar xmlns:bar="http://bar">' +
              '<other:child b="B" xmlns:other="http://other" />' +
            '</bar:bar>' +
            '<foo xmlns="http://foo">' +
              '<child a="A" />' +
            '</foo>' +
          '</e:root>',
    ns: true,
    expect: [
      [ 'openTag', 'e:root', { 'xmlns:e': 'http://extensions' } ],
      [ 'openTag', 'bar:bar', { 'xmlns:bar': 'http://bar' } ],
      [ 'openTag', 'other:child', { b: 'B', 'xmlns:other': 'http://other' } ],
      [ 'closeTag', 'other:child' ],
      [ 'closeTag', 'bar:bar' ],
      [ 'openTag', 'ns0:foo', { xmlns: 'http://foo' } ],
      [ 'openTag', 'ns0:child', { a: 'A' } ],
      [ 'closeTag', 'ns0:child' ],
      [ 'closeTag', 'ns0:foo' ],
      [ 'closeTag', 'e:root' ]
    ],
  });


  // prefixed attribute in element namespace / WordprocessingML
  test({
    xml: '<w:jc xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" w:val="center" />',
    ns: true,
    expect: [
      [ 'openTag', 'w:jc', {
        'xmlns:w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
        'w:val': 'center'
      } ],
      [ 'closeTag', 'w:jc' ]
    ],
  });


  // local attribute re-declaration / via other prefix
  test({
    xml: '<root xmlns:a="http://my" xmlns:b="http://my" a:id="A" b:id="B" />',
    ns: true,
    expect: [
      [ 'warn', 'duplicate attribute <b:id>' ],
      [ 'openTag', 'root', {
        'xmlns:a': 'http://my',
        'xmlns:b': 'http://my',
        'a:id': 'A'
      } ],
      [ 'closeTag', 'root' ]
    ],
  });


  // local attribute re-declaration / via other, inherited prefix
  test({
    xml: '<root xmlns:a="http://my" xmlns:b="http://my"><child a:id="A" b:id="B" /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'root', { 'xmlns:a': 'http://my', 'xmlns:b': 'http://my' } ],
      [ 'warn', 'duplicate attribute <b:id>' ],
      [ 'openTag', 'child', { 'a:id': 'A' } ],
      [ 'closeTag', 'child' ],
      [ 'closeTag', 'root' ]
    ],
  });


  // attribute named like Object.prototype member
  test({
    xml: '<root constructor="A" />',
    ns: true,
    expect: [
      [ 'openTag', 'root', { constructor: 'A' } ],
      [ 'closeTag', 'root' ]
    ],
  });


  // prefixed attribute in default namespace
  test({
    xml: '<root xmlns="http://my" xmlns:p="http://my" id="A" p:id="B" />',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:root', {
        xmlns: 'http://my',
        'xmlns:p': 'http://my',
        id: 'A',
        'ns0:id': 'B'
      } ],
      [ 'closeTag', 'ns0:root' ]
    ],
  });


  // prefixed attribute in default namespace / inherited
  test({
    xml: '<root xmlns="http://my" xmlns:p="http://my"><child id="A" p:id="B" /></root>',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:root', { xmlns: 'http://my', 'xmlns:p': 'http://my' } ],
      [ 'openTag', 'ns0:child', { id: 'A', 'ns0:id': 'B' } ],
      [ 'closeTag', 'ns0:child' ],
      [ 'closeTag', 'ns0:root' ]
    ],
  });


  // prefixed attribute in default namespace / named xmlns
  test({
    xml: '<root xmlns="http://my" xmlns:p="http://my" p:xmlns="C" />',
    ns: true,
    expect: [
      [ 'openTag', 'ns0:root', {
        xmlns: 'http://my',
        'xmlns:p': 'http://my',
        'ns0:xmlns': 'C'
      } ],
      [ 'closeTag', 'ns0:root' ]
    ],
  });


  // local namespace re-declaration
  test({
    xml: '<e:root xmlns:e="http://extensions" xmlns:e="http://other" />',
    ns: true,
    expect: [
      [ 'warn', 'duplicate attribute <xmlns:e>' ],
      [ 'openTag', 'e:root', { 'xmlns:e': 'http://extensions' } ],
      [ 'closeTag', 'e:root' ]
    ],
  });


  // local namespace re-declaration / default namespace
  test({
    xml: '<root xmlns="http://extensions" xmlns="http://other" />',
    ns: true,
    expect: [
      [ 'warn', 'duplicate attribute <xmlns>' ],
      [ 'openTag', 'ns0:root', { xmlns: 'http://extensions' } ],
      [ 'closeTag', 'ns0:root' ]
    ],
  });


  // local attribute re-declaration / no ns
  test({
    xml: '<root a="A" a="B" />',
    expect: [
      [ 'warn', 'duplicate attribute <a>' ],
      [ 'openTag', 'root', { a: 'A' } ],
      [ 'closeTag', 'root' ]
    ],
  });


  // local attribute re-declaration / with namespace
  test({
    xml: '<root xmlns="http://extensions" a="A" a="B" />',
    ns: true,
    expect: [
      [ 'warn', 'duplicate attribute <a>' ],
      [ 'openTag', 'ns0:root', { xmlns: 'http://extensions', a: 'A' } ],
      [ 'closeTag', 'ns0:root' ]
    ],
  });


  // local attribute re-declaration / with other namespace
  test({
    xml: '<root xmlns="http://extensions" xmlns:bar="http://bar" bar:a="A" bar:a="B" />',
    ns: true,
    expect: [
      [ 'warn', 'duplicate attribute <bar:a>' ],
      [ 'openTag', 'ns0:root', {
        xmlns: 'http://extensions',
        'xmlns:bar': 'http://bar',
        'bar:a': 'A'
      } ],
      [ 'closeTag', 'ns0:root' ]
    ],
  });


  // Should not throw with '>' in attribute value of regular  element (#17)
  test({
    xml: '<doc><element id="sample>error"></element></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { id: 'sample>error' }, false ],
      [ 'closeTag', 'element', false ],
      [ 'closeTag', 'doc', false ],
    ],
  });


  test({
    xml: '<doc> \n<element id="sample>error" > \n </element></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'text', ' \n' ],
      [ 'openTag', 'element', { id: 'sample>error' }, false ],
      [ 'text', ' \n ' ],
      [ 'closeTag', 'element', false ],
      [ 'closeTag', 'doc', false ],
    ],
  });


  // should handle > in attribute name
  test({
    xml: '<doc><element fo>o="FOO" bar="BAR" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'warn', 'missing quotes for attribute <fo>' ],
      [ 'openTag', 'element', {}, false ],
      [ 'text', 'o="FOO" bar="BAR" />' ],
      [ 'error', 'mismatched closing tag' ],
    ],
  });


  // should handle > between attributes
  test({
    xml: '<doc><element foo="FOO" >> bar="BAR" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: 'FOO' }, false ],
      [ 'text', '> bar="BAR" />' ],
      [ 'error', 'mismatched closing tag' ]
    ],
  });


  // should handle > after attribute
  test({
    xml: '<doc><element foo="FOO"> bar="BAR" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: 'FOO' }, false ],
      [ 'text', ' bar="BAR" />' ],
      [ 'error', 'mismatched closing tag' ]
    ],
  });


  // should handle > after tag name
  test({
    xml: '<doc><element />></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', {}, true ],
      [ 'closeTag', 'element', true ],
      [ 'text', '>' ],
      [ 'closeTag', 'doc', false ]
    ],
  });


  // should handle > in tag name
  test({
    xml: '<doc><element>/></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', {}, false ],
      [ 'text', '/>' ],
      [ 'error', 'mismatched closing tag' ]
    ],
  });


  // should not throw with '>' in attribute value of self-closing element (#17)
  test({
    xml: '<doc><element id="sample>error" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { id: 'sample>error' }, true ],
      [ 'closeTag', 'element', true ],
      [ 'closeTag', 'doc', false ],
    ],
  });


  test({
    xml: '<doc> \n<element id="sample>error"\n /> </doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'text', ' \n' ],
      [ 'openTag', 'element', { id: 'sample>error' }, true ],
      [ 'closeTag', 'element', true ],
      [ 'text', ' ' ],
      [ 'closeTag', 'doc', false ],
    ],
  });


  // should not throw with '>' in attribute value of self-closing element at the end of the document
  test({
    xml: '<doc></doc><element id="sample>error" />',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'closeTag', 'doc', false ],
      [ 'openTag', 'element', { id: 'sample>error' }, true ],
      [ 'closeTag', 'element', true ],
    ],
  });


  test({
    xml: '<doc></doc><element id="sample>error" />\n ',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'closeTag', 'doc', false ],
      [ 'openTag', 'element', { id: 'sample>error' }, true ],
      [ 'closeTag', 'element', true ],
    ],
  });


  // should not throw with '>' in attribute value of self-closing element at the end of the document
  test({
    xml: '<doc></doc><!-- !>>> --><element id="sample>error" />',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'closeTag', 'doc', false ],
      [ 'comment', ' !>>> ' ],
      [ 'openTag', 'element', { id: 'sample>error' }, true ],
      [ 'closeTag', 'element', true ],
    ]
  });


  test({
    xml: '<doc></doc><!-- !>>> --> <element id="sample>error" />',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'closeTag', 'doc', false ],
      [ 'comment', ' !>>> ' ],
      [ 'openTag', 'element', { id: 'sample>error' }, true ],
      [ 'closeTag', 'element', true ],
    ]
  });


  // should handle > in content
  test({
    xml: '<doc><element foo="FO\'O"> bar="BAR" /></element></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: 'FO\'O' }, false ],
      [ 'text', ' bar="BAR" />' ],
      [ 'closeTag', 'element', false ],
      [ 'closeTag', 'doc', false ]
    ],
  });


  test({
    xml: '<doc><element foo=\'FO"O\'> bar="BAR" /></element></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: 'FO"O' }, false ],
      [ 'text', ' bar="BAR" />' ],
      [ 'closeTag', 'element', false ],
      [ 'closeTag', 'doc', false ]
    ],
  });


  test({
    xml: '<doc><element foo="FO\'O"> bar="BAR" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: "FO'O" }, false ],
      [ 'text', ' bar="BAR" />' ],
      [ 'error', 'mismatched closing tag' ]
    ],
  });


  test({
    xml: '<doc><element foo=\'FO"O\'> bar="BAR" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: 'FO"O' }, false ],
      [ 'text', ' bar="BAR" />' ],
      [ 'error', 'mismatched closing tag' ]
    ],
  });


  test({
    xml: '<doc><element foo="FO\'O"> bar="BAR" /></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'openTag', 'element', { foo: "FO'O" }, false ],
      [ 'text', ' bar="BAR" />' ],
      [ 'error', 'mismatched closing tag' ]
    ],
  });


  test({
    xml: '<doc><!-- foo=\'FO"O\' --> bar="BAR" ></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'comment', ' foo=\'FO"O\' ' ],
      [ 'text', ' bar="BAR" >' ],
      [ 'closeTag', 'doc', false ]
    ],
  });


  test({
    xml: '<doc><! foo="FO\'O" > bar="BAR" ></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'attention', '<! foo="FO\'O" >' ],
      [ 'text', ' bar="BAR" >' ],
      [ 'closeTag', 'doc', false ]
    ],
  });


  test({
    xml: '<doc><! foo=\'FO"O\' > bar="BAR" ></doc>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'attention', '<! foo=\'FO"O\' >' ],
      [ 'text', ' bar="BAR" >' ],
      [ 'closeTag', 'doc', false ]
    ],
  });


  test({
    xml: '<doc><element foo="FOO>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'warn', 'missing closing quote for attribute <foo>' ],
      [ 'openTag', 'element', {}, false ],
      [ 'error', 'unexpected end of file' ]
    ],
  });


  test({
    xml: '<doc><element foo=\'FOO>',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'warn', 'missing closing quote for attribute <foo>' ],
      [ 'openTag', 'element', {}, false ],
      [ 'error', 'unexpected end of file' ]
    ],
  });


  test({
    xml: '<doc><! element foo="FOO >',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'attention', '<! element foo="FOO >' ],
      [ 'error', 'unexpected end of file' ]
    ],
  });


  test({
    xml: '<doc><! element foo=\'FOO >',
    ns: true,
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'attention', '<! element foo=\'FOO >' ],
      [ 'error', 'unexpected end of file' ]
    ],
  });


  test({
    xml: '<doc>&#0;',
    expect: [
      [ 'openTag', 'doc', {}, false ],
      [ 'error', 'unexpected end of file' ]
    ],
  });


  // nested prefix shadowing, restored after close
  test({
    xml: (
      '<root xmlns:a="http://www.w3.org/2005/Atom">' +
        '<a:x xmlns:a="http://purl.org/rss/1.0/">' +
          '<a:y />' +
        '</a:x>' +
        '<a:z />' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'rss:x' ],
      [ 'openTag', 'rss:y' ],
      [ 'closeTag', 'rss:y' ],
      [ 'closeTag', 'rss:x' ],
      [ 'openTag', 'atom:z' ],
      [ 'closeTag', 'atom:z' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // repeated tag name across shadowed scope boundary
  test({
    xml: (
      '<root xmlns:a="http://www.w3.org/2005/Atom">' +
        '<a:x xmlns:a="http://purl.org/rss/1.0/">' +
          '<a:y />' +
        '</a:x>' +
        '<a:y />' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'rss:x' ],
      [ 'openTag', 'rss:y' ],
      [ 'closeTag', 'rss:y' ],
      [ 'closeTag', 'rss:x' ],
      [ 'openTag', 'atom:y' ],
      [ 'closeTag', 'atom:y' ],
      [ 'closeTag', 'root' ],
    ],
  });


  // self-closed element declarations, restored after close
  test({
    xml: (
      '<root xmlns:a="http://www.w3.org/2005/Atom">' +
        '<a:x xmlns:b="urn:unknown" />' +
        '<b:y />' +
      '</root>'
    ),
    ns: true,
    expect: [
      [ 'openTag', 'root' ],
      [ 'openTag', 'atom:x' ],
      [ 'closeTag', 'atom:x' ],
      [ 'error', 'missing namespace for prefix <b>' ],
    ],
  });


  describe('should not resolve entities declared in the document', function() {

    function collectValues(xml) {
      var parser = new Parser();

      var values = [];

      parser.on('openTag', function(name, getAttrs, decodeEntities) {
        values.push(decodeEntities(getAttrs().a));
      });

      parser.on('text', function(value, decodeEntities) {
        values.push(decodeEntities(value));
      });

      parser.parse(xml);

      return values;
    }


    it('custom', function() {

      // given
      var xml = '<!DOCTYPE r [<!ENTITY e "custom">]><r a="&e;">&e;</r>';

      // when
      var values = collectValues(xml);

      // then
      assert.deepEqual(values, [ '&e;', '&e;' ]);
    });


    it('external', function() {

      // given
      var xml = '<!DOCTYPE r [<!ENTITY e SYSTEM "' + import.meta.url + '">]><r a="&e;">&e;</r>';

      // when
      var values = collectValues(xml);

      // then
      assert.deepEqual(values, [ '&e;', '&e;' ]);
    });

  });


  describe('namespace declaration scoping', function() {

    // cf. https://github.com/nikku/saxen/security/advisories/GHSA-6w8c-5m3c-g2m8
    it('should handle deeply nested namespace declarations in linear time', function() {

      // given
      var depth = 3000;

      var open = '', close = '';
      for (var i = 0; i < depth; i++) {
        open += '<p' + i + ':e xmlns:p' + i + '="urn:' + i + '">';
        close = '</p' + i + ':e>' + close;
      }

      var xml = '<root xmlns="urn:root">' + open + close + '</root>';

      var parser = new Parser({ proxy: true });

      parser.ns({});

      var count = 0;
      var lastName;

      parser.on('openTag', function(el) {
        count++;
        lastName = el.name;
      });

      // when
      parser.parse(xml);

      // then
      assert.equal(count, depth + 1);
      assert.equal(lastName, 'p' + (depth - 1) + ':e');
    });


    describe('should handle many sibling namespace declarations in linear time', function() {

      var declarations = '';
      for (var i = 0; i < 10000; i++) {
        declarations += ' xmlns:p' + i + '="urn:' + i + '"';
      }

      function createXml(children) {
        return (
          '<root' + declarations + '>' +
            '<c xmlns:x="urn:x" />'.repeat(children) +
          '</root>'
        );
      }


      it('in default mode', function() {

        // given
        var children = 200000;
        var xml = createXml(children);

        var parser = new Parser();

        parser.ns({});

        var count = 0;

        parser.on('openTag', function() {
          count++;
        });

        // when
        parser.parse(xml);

        // then
        assert.equal(count, children + 1);
      });


      it('in proxy mode, accessing ns', function() {

        // given
        var xml = createXml(1000);

        var parser = new Parser({ proxy: true });

        parser.ns({});

        var uris = new Set();

        parser.on('openTag', function(el) {
          uris.add(el.ns['x$uri']);
        });

        // when
        parser.parse(xml);

        // then
        assert.deepEqual([ ...uris ], [ undefined, 'urn:x' ]);
      });

    });

  });

});