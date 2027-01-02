import {
  Parser
} from 'saxen';

import assert from 'node:assert';


describe('errors', function() {

  describe('character references', function() {

    it('should report an invalid reference in text without a text listener', function() {
      expectInvalidReference('<root>before &#0;</root>');
    });


    it('should report an invalid reference in an attribute without an openTag listener', function() {
      expectInvalidReference('<root a="before &#0;"/>');
    });


    it('should report an invalid reference in a namespace declaration without an openTag listener', function() {
      expectInvalidReference('<root xmlns="before &#0;"/>');
    });


    it('should throw an invalid reference error without an error listener', function() {
      assert.throws(function() {
        new Parser().parse('<root>&#0;</root>');
      }, /illegal character reference/);
    });


    function expectInvalidReference(xml) {
      var parser = new Parser();
      var errors = [];

      parser.on('error', function(err, getContext) {
        errors.push([ err, getContext() ]);
      });

      parser.parse(xml);

      assert.equal(errors.length, 1);
      assert.equal(errors[0][0].message, 'illegal character reference');
      assert.equal(errors[0][1].column, xml.indexOf('&#0;'));
    }

  });


  describe('illegal xmlns:xml', function() {

    const xml = '<root xmlns:xml="http://foo" />';


    it('should report with namespace handling, without reading attributes', function() {

      // given
      const errors = [];

      const parser = new Parser()
        .ns()
        .on('openTag', function() { })
        .on('error', function(err) {
          errors.push(err.message);
        });

      // when
      parser.parse(xml);

      // then
      assert.deepEqual(errors, [ 'illegal declaration of <xmlns:xml>' ]);
    });


    it('should throw without an error listener', function() {

      // given
      const parser = new Parser().ns();

      // then
      assert.throws(function() {
        parser.parse(xml);
      }, /illegal declaration of <xmlns:xml>/);
    });

  });


  describe('error handler', function() {

    it('should NOT pass to #onError', function() {

      // given
      const parser = new Parser();

      parser.on('error', function(err, getContext) {
        assert.ok(false, 'error called');
      });

      parser.on('openTag', function() {
        throw new Error('foo');
      });

      // when
      function parse() {
        parser.parse('<xml />');
      }

      // then
      assert.throws(parse, /foo/);
    });

  });


  describe('#parse', function() {

    it('should throw on invalid arg', function() {

      // given
      var parser = new Parser();

      // when
      function parse() {
        parser.parse({});
      }

      // then
      assert.throws(parse, /required args <xml=string>/);
    });


    it('should throw on XML parse error', function() {

      // given
      var parser = new Parser();

      // when
      function parse() {
        parser.parse('<not<quite<xml');
      }

      // then
      assert.throws(parse, /unclosed tag/);
    });


    it('should not return handled error from #parse', function() {

      // given
      var parser = new Parser().on('error', function() {});

      // when
      var result = parser.parse('<root');

      // then
      assert.strictEqual(result, undefined);
    });


    it('should not return handled error from #end', function() {

      // given
      var parser = new Parser().on('error', function() {});

      // when
      var result = parser.write('<root').end();

      // then
      assert.strictEqual(result, undefined);
    });


    it('should not throw without hooks', function() {

      // given
      var parser = new Parser();

      // when
      function parse() {
        parser.parse([
          '<? question ?>',
          '<!ATTENTION>',
          '<!-- COMMENT -->',
          '<tag a="1\'>',
          'hi',
          '<![CDATA[cdata]]>',
          '</tag>'
        ].join('\n'));
      }

      // then
      assert.doesNotThrow(parse);
    });

  });


  describe('#on', function() {

    it('should throw on invalid args', function() {

      // given
      var parser = new Parser();

      // when
      function configure() {
        parser.on('openTag');
      }

      // then
      assert.throws(configure, /required args <name, cb>/);
    });


    it('should throw on invalid event', function() {

      // given
      var parser = new Parser();

      // when
      function configure() {
        parser.on('foo', function() { });
      }

      // then
      assert.throws(configure, /unsupported event: foo/);
    });

  });


  describe('#ns', function() {

    it('should throw on invalid args', function() {

      // given
      var parser = new Parser();

      // when
      function configure() {
        parser.ns('bar');
      }

      // then
      assert.throws(configure, /required args <nsMap={}>/);
    });


    it('should NOT throw on no args', function() {

      // given
      var parser = new Parser();

      // when
      function configure() {
        parser.ns();
      }

      // then
      assert.doesNotThrow(configure);
    });

  });

});