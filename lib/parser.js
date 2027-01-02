import decodeEntities from './decode.js';

var XML_NS_URI = 'http://www.w3.org/XML/1998/namespace';

// longest declared prefix used in normalized names
var MAX_ALIAS_LENGTH = 64;

var TEXT_OUTSIDE_ROOT_NODE = 'illegal text outside of root node';

function error(msg) {
  return new Error(msg);
}

function missingNamespaceForPrefix(prefix) {
  return 'missing namespace for prefix <' + prefix + '>';
}

function illegalAttributeName(name) {
  return 'illegal attribute name <' + name + '>';
}

function illegalElementName(name) {
  return 'illegal element name <' + name + '>';
}

function getter(getFn) {
  return {
    'get': getFn,
    'enumerable': true
  };
}

/**
 * Set a namespace matrix entry, recording the previous
 * value on the given change log for later restoration.
 *
 * @param {Object} nsMatrix
 * @param {Object<string, string|undefined>} changes
 * @param {string} key
 * @param {string} value
 */
function setNsEntry(nsMatrix, changes, key, value) {
  if (!(key in changes)) {
    changes[key] = nsMatrix[key];
  }

  nsMatrix[key] = value;
}

/**
 * Restore a namespace matrix, applying the given change log.
 *
 * @param {Object} nsMatrix
 * @param {Object<string, string|undefined>} changes
 */
function restoreNsMatrix(nsMatrix, changes) {
  for (var key in changes) {
    nsMatrix[key] = changes[key];
  }
}

function uriPrefix(prefix) {
  return prefix + '$uri';
}

function buildNsMatrix(nsUriToPrefix) {
  var nsMatrix = Object.create(null),
      uri,
      prefix;

  for (uri in nsUriToPrefix) {
    prefix = nsUriToPrefix[uri];
    nsMatrix[prefix] = prefix;
    nsMatrix[uriPrefix(prefix)] = uri;
  }

  // bound by definition - https://www.w3.org/TR/xml-names/#ns-decl
  nsMatrix['xml'] = nsUriToPrefix[XML_NS_URI];
  nsMatrix[uriPrefix('xml')] = XML_NS_URI;

  return nsMatrix;
}

/**
 * Check whether the character reference at `start` is
 * well-formed and refers to a legal XML char.
 *
 * @see https://www.w3.org/TR/xml/#NT-CharRef
 * @see https://www.w3.org/TR/xml/#NT-Char
 *
 * @param {string} s
 * @param {number} start index of `&#`
 *
 * @return {boolean}
 */
function isValidCharRef(s, start) {
  var hex = s.charCodeAt(start + 2) === 120, // "x"
      i = start + (hex ? 3 : 2),
      first = i,
      code = 0,
      digit;

  for (; i < s.length; i++) {
    digit = s.charCodeAt(i);

    if (digit === 59) { // ";"
      return i !== first && (
        code === 9 || code === 10 || code === 13 ||
        code >= 32 && code <= 0xD7FF ||
        code >= 0xE000 && code <= 0xFFFD ||
        code >= 0x10000 && code <= 0x10FFFF
      );
    }

    if (digit >= 48 && digit <= 57) {
      digit -= 48;
    } else if (hex && digit >= 65 && digit <= 70) {
      digit -= 55;
    } else if (hex && digit >= 97 && digit <= 102) {
      digit -= 87;
    } else {
      return false;
    }

    code = code * (hex ? 16 : 10) + digit;
  }

  return false;
}

/**
 * Find the first invalid character reference in `s` starting at `start`.
 *
 * @param {string} s
 * @param {number} start
 *
 * @return {number} index of the invalid reference or -1
 */
function indexOfInvalidCharRef(s, start) {
  var index = s.indexOf('&#', start);

  while (index !== -1) {
    if (!isValidCharRef(s, index)) {
      return index;
    }

    index = s.indexOf('&#', index + 2);
  }

  return -1;
}

/**
 * Check whether a non-ASCII UTF-16 code unit is a valid first
 * character of an XML name, cf. https://www.w3.org/TR/xml/#NT-NameStartChar.
 *
 * Code points beyond the BMP are accepted by their high surrogate;
 * the low surrogate is accepted by `isNonAsciiNameChar`.
 *
 * @param {number} w
 *
 * @return {boolean}
 */
function isNonAsciiNameStartChar(w) {
  return (
    w > 0xBF && w < 0xD7 ||
    w > 0xD7 && w < 0xF7 ||
    w > 0xF7 && w < 0x300 ||
    w > 0x36F && w < 0x37E ||
    w > 0x37E && w < 0x2000 ||
    w > 0x200B && w < 0x200E ||
    w > 0x206F && w < 0x2190 ||
    w > 0x2BFF && w < 0x2FF0 ||
    w > 0x3000 && w < 0xDB80 || // including high surrogates of [#x10000-#xEFFFF]
    w > 0xF8FF && w < 0xFDD0 ||
    w > 0xFDEF && w < 0xFFFE
  );
}

/**
 * Check whether a non-ASCII UTF-16 code unit is a valid
 * character of an XML name, cf. https://www.w3.org/TR/xml/#NT-NameChar.
 *
 * @param {number} w
 *
 * @return {boolean}
 */
function isNonAsciiNameChar(w) {
  return (
    isNonAsciiNameStartChar(w) ||
    w === 0xB7 ||
    w > 0x2FF && w < 0x370 ||
    w > 0x203E && w < 0x2041 ||
    w > 0xDBFF && w < 0xE000 // low surrogate
  );
}

/**
 * Check whether a prefixed name is a `<prefix>:<localPart>` pair,
 * cf. https://www.w3.org/TR/xml-names/#NT-PrefixedName.
 *
 * Expects a valid XML name.
 *
 * @param {string} name
 * @param {number} colon index of the first `:`
 *
 * @return {boolean}
 */
function isPrefixedName(name, colon) {
  var w = name.charCodeAt(colon + 1);

  return (
    colon !== 0 &&
    (w > 64 && w < 128 || isNonAsciiNameStartChar(w)) &&
    name.indexOf(':', colon + 1) === -1
  );
}

/**
 * Skip whitespace, returning the index of
 * the first other character.
 *
 * @param {string} s
 * @param {number} i
 *
 * @return {number}
 */
function skipWhitespace(s, i) {
  var w = s.charCodeAt(i);

  while (w === 32 || (w < 14 && w > 8)) { // WHITESPACE
    w = s.charCodeAt(++i);
  }

  return i;
}

function noopGetContext() {
  return { data: '', line: 0, column: 0 };
}

function throwFunc(err) {
  throw err;
}

/**
 * Where in the document we are (zero-based), and what we are looking at.
 *
 * @typedef { { data: string, line: number, column: number } } ParseContext
 */

/**
 * @typedef { () => ParseContext } GetContext
 */

/**
 * @typedef { (str: string) => string } DecodeEntities
 */

/**
 * @typedef { Record<string, string> } Attributes
 */

/**
 * A live view of the current element, passed in proxy mode.
 *
 * Changes as the parser advances; copy what you want to keep.
 * Copies do not include `ns`.
 *
 * @typedef { {
 *   readonly name: string,
 *   readonly originalName: string,
 *   readonly attrs: Attributes,
 *   readonly ns: Readonly<Record<string, string | undefined>>
 * } } ElementView
 */

/**
 * @typedef { {
 *   openTag: (elementName: string, getAttrs: () => Attributes, decodeEntities: DecodeEntities, selfClosing: boolean, getContext: GetContext) => void,
 *   closeTag: (elementName: string, decodeEntities: DecodeEntities, selfClosing: boolean, getContext: GetContext) => void
 * } } ElementEvents
 */

/**
 * @typedef { {
 *   openTag: (element: ElementView, decodeEntities: DecodeEntities, selfClosing: boolean, getContext: GetContext) => void,
 *   closeTag: (element: ElementView, decodeEntities: DecodeEntities, selfClosing: boolean, getContext: GetContext) => void
 * } } ElementViewEvents
 */

/**
 * Parse hooks by name.
 *
 * @template { boolean } [Proxy=false]
 *
 * @typedef { {
 *   error: (err: Error, getContext: GetContext) => void,
 *   warn: (warning: Error, getContext: GetContext) => void,
 *   text: (value: string, decodeEntities: DecodeEntities, getContext: GetContext) => void,
 *   cdata: (value: string, getContext: GetContext) => void,
 *   comment: (value: string, decodeEntities: DecodeEntities, getContext: GetContext) => void,
 *   attention: (str: string, decodeEntities: DecodeEntities, getContext: GetContext) => void,
 *   question: (str: string, getContext: GetContext) => void
 * } & (Proxy extends true ? ElementViewEvents : ElementEvents) } ParserEvents
 */

/**
 * @template { boolean } [Proxy=boolean]
 *
 * @typedef { Proxy extends true ? { proxy: true } : { proxy?: Proxy } } ParserOptions
 */

/**
 * Creates a new parser with the given options.
 *
 * @template { boolean } [Proxy=false]
 *
 * @constructor
 *
 * @param { ParserOptions<Proxy> } [options]
 */
export default function Parser(options) {

  if (!this) {
    return new Parser(options);
  }

  var proxy = options && options['proxy'];

  var onText,
      onOpenTag,
      onCloseTag,
      onCDATA,
      onError = throwFunc,
      onWarning,
      onComment,
      onQuestion,
      onAttention;

  var getContext = noopGetContext;

  /**
   * Are we currently consuming a chunked stream of XML,
   * i.e. is a `write` call in progress that may be followed
   * by more chunks?
   *
   * @type {boolean}
   */
  var streaming = false;

  /**
   * Did we already encounter the root tag?
   *
   * Persisted across `write` calls so we can detect a missing
   * start tag once the stream ends.
   *
   * @type {boolean}
   */
  var rootTagFound = false;

  /**
   * Not yet parsed remainder of the previously written chunk,
   * i.e. an incomplete token that awaits more input.
   *
   * @type {string}
   */
  var leftoverXml = '';

  /**
   * Position of the buffered input within the document.
   *
   * @type { { line: number, column: number } }
   */
  var bufferedPosition = { line: 0, column: 0 };

  /**
   * Buffered length required before parsing an incomplete token again.
   *
   * @type {number}
   */
  var minReparseLength = 0;

  /**
   * Number of namespace prefixes generated for the current document.
   *
   * @type {number}
   */
  var anonymousNsCount = 0;

  /**
   * Do we need to parse the current elements attributes for namespaces?
   *
   * @type {boolean}
   */
  var maybeNS = false;

  /**
   * Do we process namespaces at all?
   *
   * @type {boolean}
   */
  var isNamespace = false;

  /**
   * Should we stop parsing?
   *
   * @type {boolean}
   */
  var parseStop = false;

  /**
   * Namespace + node state shared across (streamed) parse runs.
   */
  var nsChangesStack,
      nsMatrix,
      nodeStack;

  /**
   * Namespaces configured via {@link Parser#ns}.
   *
   * @type {Object<string, string>}
   */
  var nsConfig;

  /**
   * A map of { uri: prefix } used by the parser.
   *
   * This map will ensure we can normalize prefixes during processing;
   * for each uri, only one prefix will be exposed to the handlers.
   *
   * @type {!Object<string, string>}}
   */
  var nsUriToPrefix;

  /**
   * Prefixes exposed to the handlers, each used for one namespace only.
   *
   * @type {Set<string>}
   */
  var usedPrefixes;

  /**
   * Handle parse error.
   *
   * @param  {string} err
   */
  function handleError(err) {
    parseStop = true;

    onError(error(err), getContext);
  }

  /**
   * Handle parse error.
   *
   * @param  {string} err
   */
  function handleWarning(err) {

    if (!onWarning) {
      return;
    }

    onWarning(error(err), getContext);
  }

  /**
   * Register parse listener.
   *
   * @template { keyof ParserEvents<Proxy> } Name
   *
   * @param { Name } name
   * @param { ParserEvents<Proxy>[Name] } cb
   *
   * @return { this }
   */
  this['on'] = function(name, cb) {

    if (typeof cb !== 'function') {
      throw error('required args <name, cb>');
    }

    switch (name) {
    case 'openTag': onOpenTag = cb; break;
    case 'text': onText = cb; break;
    case 'closeTag': onCloseTag = cb; break;
    case 'error': onError = cb; break;
    case 'warn': onWarning = cb; break;
    case 'cdata': onCDATA = cb; break;
    case 'attention': onAttention = cb; break; // <!XXXXX zzzz="eeee">
    case 'question': onQuestion = cb; break; // <? ....  ?>
    case 'comment': onComment = cb; break;
    default:
      throw error('unsupported event: ' + name);
    }

    return this;
  };

  /**
   * Set the namespace to prefix mapping.
   *
   * @example
   *
   * parser.ns({
   *   'http://foo': 'foo',
   *   'http://bar': 'bar'
   * });
   *
   * @param { Record<string, string> } [nsMap]
   *
   * @return { this }
   */
  this['ns'] = function(nsMap) {

    if (typeof nsMap === 'undefined') {
      nsMap = {};
    }

    if (typeof nsMap !== 'object') {
      throw error('required args <nsMap={}>');
    }

    var _nsUriToPrefix = Object.create(null), k;

    _nsUriToPrefix[XML_NS_URI] = 'xml';

    for (k in nsMap) {
      _nsUriToPrefix[k] = nsMap[k];
    }

    isNamespace = true;
    nsConfig = _nsUriToPrefix;

    return this;
  };

  /**
   * Reset the parser state before a (streamed) parse run.
   */
  function resetState() {
    nsUriToPrefix = Object.assign(Object.create(null), nsConfig);
    usedPrefixes = new Set(Object.values(nsUriToPrefix));
    nsChangesStack = isNamespace ? [] : null;
    nsMatrix = isNamespace ? buildNsMatrix(nsUriToPrefix) : null;
    nodeStack = [];

    getContext = noopGetContext;
    parseStop = false;
    rootTagFound = false;
    leftoverXml = '';
    bufferedPosition = { line: 0, column: 0 };
    minReparseLength = 0;
    anonymousNsCount = 0;
  }

  /**
   * Parse a complete xml string.
   *
   * Errors are passed to the `error` handler, or thrown if there is none.
   *
   * @param  {string} xml
   */
  this['parse'] = function(xml) {
    if (typeof xml !== 'string') {
      throw error('required args <xml=string>');
    }

    if (streaming) {
      throw error('parse during stream; call end() first');
    }

    resetState();

    parse(xml);

    getContext = noopGetContext;
    parseStop = false;
  };

  /**
   * Write the next chunk of a streamed xml string.
   *
   * Parse events are emitted for all complete tokens; an
   * incomplete trailing token is buffered until the next
   * `write` or, ultimately, reported as an error on `end`.
   *
   * @param  {string} xml
   *
   * @return { this }
   */
  this['write'] = function(xml) {
    if (typeof xml !== 'string') {
      throw error('required args <xml=string>');
    }

    if (!streaming) {
      resetState();
      streaming = true;
    }

    if (parseStop) {
      return this;
    }

    leftoverXml += xml;

    // back off after a futile attempt to complete the buffered token,
    // so that it is re-scanned a logarithmic number of times only
    if (leftoverXml.length < minReparseLength) {
      return this;
    }

    xml = leftoverXml;
    leftoverXml = parse(xml, true) || '';

    minReparseLength = leftoverXml.length === xml.length ? xml.length * 2 : 0;

    return this;
  };

  /**
   * Finish parsing a streamed xml string, i.e. signal that
   * no more chunks will be written.
   *
   * Errors are passed to the `error` handler, or thrown if there is none.
   */
  this['end'] = function() {
    if (!streaming) {
      resetState();
    }

    // flush the buffered remainder, now treating an incomplete
    // trailing token as a hard error
    streaming = false;

    if (!parseStop) {
      parse(leftoverXml);
    }

    leftoverXml = '';
    getContext = noopGetContext;
    parseStop = false;
  };

  /**
   * Stop parsing.
   */
  this['stop'] = function() {
    parseStop = true;
  };

  /**
   * Parse string, invoking configured listeners on element.
   *
   * Namespace and node stack state is shared across (streamed)
   * invocations via the enclosing parser scope.
   *
   * Internal note: while `streaming`, an incomplete trailing token
   * is not treated as an error but returned so `write` can buffer it
   * and prepend it to the next chunk. This buffered remainder is an
   * implementation detail of the streaming buffer, not a public API;
   * outside of that case the return value is `undefined`.
   *
   * @param {string} xml
   * @param {boolean} streaming
   *
   * @return {string|undefined} buffered remainder, streaming internal use only
   */
  function parse(xml, streaming = false) {

    var elNameCache = null;

    var nsChanges,
        tagStart = false,
        tagEnd = false,
        i = 0, j = 0,
        x, y, q, w, v,
        xmlns,
        elementName,
        _elementName,
        elementProxy,
        text
        ;

    var attrsString = '',
        attrsStart = 0,
        cachedAttrs // null = needs parsing
        ;

    /**
     * Add an attribute under its normalized name, resolving the prefix
     * against the current namespace matrix.
     *
     * Warns and skips the attribute if its name is malformed, its prefix has
     * no namespace, or if it is already defined via another prefix of the
     * same namespace.
     *
     * @param {Object} attrs
     * @param {string} name
     * @param {string} value
     */
    function addNsAttr(attrs, name, value) {
      var w = name.indexOf(':'),
          normalizedName = name;

      // unprefixed attributes have no namespace - https://www.w3.org/TR/xml-names/#defaulting
      if (w !== -1) {
        if (!isPrefixedName(name, w)) {
          return handleWarning(illegalAttributeName(name));
        }

        var nsName = nsMatrix[name.substring(0, w)];

        if (!nsName) {
          return handleWarning(missingNamespaceForPrefix(name.substring(0, w)));
        }

        normalizedName = nsName + name.substr(w);
      }

      // https://www.w3.org/TR/xml-names/#uniqAttrs
      if (Object.hasOwn(attrs, normalizedName)) {
        return handleWarning('duplicate attribute <' + name + '>');
      }

      attrs[normalizedName] = value;
    }

    /**
     * Parse attributes on demand and returns the parsed attributes.
     *
     * Malformed attributes are skipped, and reported as a warning.
     *
     * @return { Record<string, string> }
     */
    function getAttrs() {
      if (cachedAttrs !== null) {
        return cachedAttrs;
      }

      var nsUri,
          attrList = isNamespace && maybeNS ? [] : null,
          i = attrsStart,
          s = attrsString,
          l = s.length,
          newalias,
          value,
          alias,
          name,
          attrs = {},
          seenAttrs = new Set(),
          skipAttr,
          w,
          j;

      parseAttr:
      for (; i < l; i++) {
        skipAttr = false;
        w = s.charCodeAt(i);

        if (w === 32 || (w < 14 && w > 8)) { // WHITESPACE={ \f\n\r\t\v}
          continue;
        }

        // wait for non whitespace character
        if (w < 65 || w > 122 || (w > 90 && w < 97)) {
          if (w !== 95 && w !== 58 && !(w > 127 && isNonAsciiNameStartChar(w))) { // char 95"_" 58":"
            skipAttr = true;
          }
        }

        // parse attribute name
        for (j = i + 1; j < l; j++) {
          w = s.charCodeAt(j);

          if (
            w > 96 && w < 123 ||
            w > 64 && w < 91 ||
            w > 47 && w < 59 ||
            w === 46 || // '.'
            w === 45 || // '-'
            w === 95 || // '_'
            w > 127 && isNonAsciiNameChar(w)
          ) {
            continue;
          }

          // whitespace, only expected before "="
          if (w === 32 || (w < 14 && w > 8)) { // WHITESPACE
            if (s.charCodeAt(skipWhitespace(s, j)) === 61) { // "=" == 61
              break;
            }

            handleWarning('missing value for attribute <' + s.substring(i, j) + '>');
            i = j;

            continue parseAttr;
          }

          // expected "="
          if (w === 61) { // "=" == 61
            break;
          }

          skipAttr = true;
        }

        name = s.substring(i, j);

        if (skipAttr) {
          handleWarning(illegalAttributeName(name));
        }

        // by definition bound to `xmlns`, must not be declared - https://www.w3.org/TR/xml-names/#ns-decl
        if (name === 'xmlns:xmlns') {
          handleWarning('illegal declaration of <xmlns:xmlns>');
          skipAttr = true;
        }

        // skip whitespace around "=" - https://www.w3.org/TR/xml/#NT-Eq
        j = skipWhitespace(s, skipWhitespace(s, j) + 1) - 1;

        w = s.charCodeAt(j + 1);

        if (w === 34) { // '"'
          j = s.indexOf('"', i = j + 2);

          if (j === -1) {
            j = s.indexOf('\'', i);

            if (j !== -1) {
              handleWarning('mismatched quotes for attribute <' + name + '>');
              skipAttr = true;
            }
          }

        } else if (w === 39) { // "'"
          j = s.indexOf('\'', i = j + 2);

          if (j === -1) {
            j = s.indexOf('"', i);

            if (j !== -1) {
              handleWarning('mismatched quotes for attribute <' + name + '>');
              skipAttr = true;
            }
          }

        } else {
          handleWarning('missing quotes for attribute <' + name + '>');
          skipAttr = true;

          // skip to next space
          for (j = j + 1; j < l; j++) {
            w = s.charCodeAt(j + 1);

            if (w === 32 || (w < 14 && w > 8)) { // WHITESPACE
              break;
            }
          }

        }

        if (j === -1) {
          handleWarning('missing closing quote for attribute <' + name + '>');

          j = l;
          skipAttr = true;
        }

        if (!skipAttr) {
          value = s.substring(i, j);
        }

        i = j;

        // ensure SPACE follows attribute
        // skip illegal content otherwise
        // example a="b"c
        for (; j + 1 < l; j++) {
          w = s.charCodeAt(j + 1);

          if (w === 32 || (w < 14 && w > 8)) { // WHITESPACE
            break;
          }

          // FIRST ILLEGAL CHAR
          if (i === j) {
            handleWarning('illegal character after attribute <' + name + '>');
            skipAttr = true;
          }
        }

        // advance cursor to next attribute
        i = j + 1;

        if (skipAttr) {
          continue parseAttr;
        }

        // check attribute re-declaration
        if (seenAttrs.has(name)) {
          handleWarning('duplicate attribute <' + name + '>');
          continue;
        }

        seenAttrs.add(name);

        if (!isNamespace) {
          attrs[name] = value;
          continue;
        }

        // try to extract namespace information
        if (maybeNS) {
          newalias = (
            name === 'xmlns'
              ? 'xmlns'
              : (name.charCodeAt(0) === 120 && name.substr(0, 6) === 'xmlns:')
                ? name.substr(6)
                : null
          );

          // handle xmlns(:alias) assignment
          if (newalias !== null) {
            if (newalias !== 'xmlns' && !isPrefixedName(name, 5)) {
              handleWarning(illegalAttributeName(name));
              continue;
            }

            nsUri = decodeEntities(value);

            // namespace fixed, must not be re-declared - https://www.w3.org/TR/xml-names/#ns-decl
            if (newalias === 'xml' && nsUri !== XML_NS_URI) {
              return handleError('illegal declaration of <xmlns:xml>');
            }

            alias = nsUriToPrefix[nsUri];

            // default namespace removed - https://www.w3.org/TR/xml-names/#defaulting
            if (newalias === 'xmlns' && !nsUri) {
              alias = '';
            } else if (!alias) {

              // no prefix defined, prefix too long to be
              // repeated in every name or prefix collision
              if (
                (newalias === 'xmlns') ||
                (newalias.length > MAX_ALIAS_LENGTH) ||
                usedPrefixes.has(newalias)
              ) {

                // alocate free ns prefix
                do {
                  alias = 'ns' + (anonymousNsCount++);
                } while (usedPrefixes.has(alias));
              } else {
                alias = newalias;
              }

              nsUriToPrefix[nsUri] = alias;
              usedPrefixes.add(alias);
            }

            if (nsMatrix[newalias] !== alias) {

              // mutate matrix in place, tracking changes
              // for restoration once the element closes;
              // null prototype guards against special keys
              if (!nsChanges) {
                nsChanges = Object.create(null);
              }

              // invalidate cached element names
              elNameCache = null;

              setNsEntry(nsMatrix, nsChanges, newalias, alias);

              if (alias) {
                setNsEntry(nsMatrix, nsChanges, uriPrefix(alias), nsUri);
              }

              // keep exposing the namespace of used prefixes
              if (!usedPrefixes.has(newalias)) {
                setNsEntry(nsMatrix, nsChanges, uriPrefix(newalias), nsUri);
              }
            }

            // expose xmlns(:asd)="..." in attributes
            attrs[name] = value;
            continue;
          }

          // collect attributes until all namespace
          // declarations are processed
          attrList.push(name, value);
          continue;

        } /** end if (maybeNs) */

        // handle attributes on element without
        // namespace declarations
        addNsAttr(attrs, name, value);
      }


      // handle deferred, possibly namespaced attributes
      if (maybeNS) {

        // normalize captured attributes
        for (i = 0, l = attrList.length; i < l; i += 2) {
          addNsAttr(attrs, attrList[i], attrList[i + 1]);
        }

        // end: normalize captured attributes
      }

      return cachedAttrs = attrs;
    }

    /**
     * Line found by the last #getPosition call: its number within the
     * document, and where it and the next line start within `xml`.
     *
     * The line may start in a previous chunk, at a negative index.
     */
    var splitsRe = /\r\n?|\n/g,
        line = bufferedPosition.line,
        startOfLine = -bufferedPosition.column,
        startOfNextLine = -1;

    /**
     * Return the document position { line, column } of an index in `xml`.
     *
     * Indexes must not decrease between calls, as we resume
     * from the line found last.
     *
     * @param {number} index
     *
     * @return { { line: number, column: number } }
     */
    function getPosition(index) {
      while (index >= startOfLine) {

        if (startOfNextLine === -1) {
          splitsRe.lastIndex = startOfLine;
          startOfNextLine = splitsRe.test(xml) ? splitsRe.lastIndex : Infinity;
        }

        if (startOfNextLine > index) {
          break;
        }

        // advance to next line
        line += 1;

        startOfLine = startOfNextLine;
        startOfNextLine = -1;
      }

      return {
        line,
        column: index - startOfLine
      };
    }

    /**
     * Suspend parsing at an incomplete token: Remember where in the
     * document it starts, and return it to be continued by the next chunk.
     *
     * @param {number} start index of the token in `xml`
     *
     * @return {string} incomplete token
     */
    function suspendAt(start) {
      bufferedPosition = getPosition(start);

      return xml.substring(start);
    }

    /**
     * Extract the parse context { line, column, part }
     * from the current parser position.
     *
     * @return {Object} parse context
     */
    function getParseContext() {
      var position = getPosition(i === -1 ? j : i);
      var column = position.column;
      var data;

      // EOF errors
      if (i === -1) {
        data = xml.substring(j);
      }

      // start errors
      else if (j === 0 && bufferedPosition.line === 0 && bufferedPosition.column === 0) {
        column = 0;
        data = xml.substring(j, i);
      }

      // other errors
      else {
        data = (j == -1 ? xml.substring(i) : xml.substring(i, j + 1));
      }

      return {
        'data': data,
        'line': position.line,
        'column': column
      };
    }

    getContext = getParseContext;


    if (proxy) {
      elementProxy = Object.create({}, {
        'name': getter(function() {
          return elementName;
        }),
        'originalName': getter(function() {
          return _elementName;
        }),
        'attrs': getter(getAttrs),

        // live view, not enumerable to be excluded from copies
        'ns': {
          'get': function() {
            return nsMatrix || Object.create(null);
          }
        }
      });
    }

    // actual parse logic
    while (j !== -1) {

      if (xml.charCodeAt(j) === 60) { // "<"
        i = j;
      } else {
        i = xml.indexOf('<', j);
      }

      // no (more) tags found
      if (i === -1) {

        // buffer the remainder for the next chunk
        if (streaming) {
          return suspendAt(j);
        }

        if (nodeStack.length) {
          return handleError('unexpected end of file');
        }

        if (!rootTagFound) {
          return handleError('missing start tag');
        }

        if (xml.substring(j).trim()) {
          handleWarning(TEXT_OUTSIDE_ROOT_NODE);
        }

        return;
      }

      // remember that we saw the root tag
      rootTagFound = true;

      // parse text
      if (j !== i) {

        if (nodeStack.length) {
          text = xml.substring(j, i);
          x = indexOfInvalidCharRef(text, 0);
          if (x !== -1) {
            i = j + x;
            return handleError('illegal character reference');
          }

          if (onText) {
            onText(text, decodeEntities, getContext);

            if (parseStop) {
              return;
            }
          }
        } else {
          if (xml.substring(j, i).trim()) {
            handleWarning(TEXT_OUTSIDE_ROOT_NODE);

            if (parseStop) {
              return;
            }
          }
        }
      }

      w = xml.charCodeAt(i + 1);

      // parse comments + CDATA
      if (w === 33) { // "!"
        q = xml.charCodeAt(i + 2);

        // CDATA section
        if (q === 91 && xml.substr(i + 3, 6) === 'CDATA[') { // 91 == "["
          j = xml.indexOf(']]>', i);
          if (j === -1) {
            if (streaming) {
              return suspendAt(i);
            }
            return handleError('unclosed cdata');
          }

          if (onCDATA) {
            onCDATA(xml.substring(i + 9, j), getContext);
            if (parseStop) {
              return;
            }
          }

          j += 3;
          continue;
        }

        // comment
        if (q === 45 && xml.charCodeAt(i + 3) === 45) { // 45 == "-"
          j = xml.indexOf('-->', i + 4);
          if (j === -1) {
            if (streaming) {
              return suspendAt(i);
            }
            return handleError('unclosed comment');
          }


          if (onComment) {
            onComment(xml.substring(i + 4, j), decodeEntities, getContext);
            if (parseStop) {
              return;
            }
          }

          j += 3;
          continue;
        }
      }

      // parse question <? ... ?>
      if (w === 63) { // "?"
        j = xml.indexOf('?>', i + 2);
        if (j === -1) {
          if (streaming) {
            return suspendAt(i);
          }
          return handleError('unclosed tag');
        }

        if (onQuestion) {
          onQuestion(xml.substring(i, j + 2), getContext);
          if (parseStop) {
            return;
          }
        }

        j += 2;
        continue;
      }

      // find matching closing tag for attention or standard tags
      // for that we must skip through attribute values
      // (enclosed in single or double quotes)
      for (x = i + 1; ; x++) {
        v = xml.charCodeAt(x);
        if (isNaN(v)) {
          if (streaming) {
            return suspendAt(i);
          }
          j = -1;
          return handleError('unclosed tag');
        }

        // [10] AttValue ::= '"' ([^<&"] | Reference)* '"' | "'" ([^<&'] | Reference)* "'"
        // skips the quoted string
        // (double quotes) does not appear in a literal enclosed by (double quotes)
        // (single quote) does not appear in a literal enclosed by (single quote)
        //
        // when streaming, an unclosed quote may be completed by a later
        // chunk; wait for more data rather than ending the tag at a `>`
        // inside the attribute value
        if (v === 34) { //  '"'
          q = xml.indexOf('"', x + 1);
          if (q === -1 && streaming) {
            return suspendAt(i);
          }
          x = q !== -1 ? q : x;
        } else if (v === 39) { // "'"
          q = xml.indexOf("'", x + 1);
          if (q === -1 && streaming) {
            return suspendAt(i);
          }
          x = q !== -1 ? q : x;
        } else if (v === 62) { // '>'
          j = x;
          break;
        }
      }


      // parse attention <! ...>
      // previously comment and CDATA have already been parsed
      if (w === 33) { // "!"

        if (onAttention) {
          onAttention(xml.substring(i, j + 1), decodeEntities, getContext);
          if (parseStop) {
            return;
          }
        }

        j += 1;
        continue;
      }

      // don't process attributes;
      // there are none
      cachedAttrs = {};

      // if (xml.charCodeAt(i+1) === 47) { // </...
      if (w === 47) { // </...
        tagStart = false;
        tagEnd = true;

        if (!nodeStack.length) {
          return handleError('unexpected closing tag');
        }

        // verify open <-> close tag match
        x = elementName = nodeStack.pop();
        q = i + 2 + x.length;

        if (xml.substring(i + 2, q) !== x) {
          return handleError('mismatched closing tag');
        }

        // verify chars in close tag
        for (; q < j; q++) {
          w = xml.charCodeAt(q);

          if (w === 32 || (w > 8 && w < 14)) { // \f\n\r\t\v space
            continue;
          }

          return handleError('mismatched closing tag');
        }

      } else {
        if (xml.charCodeAt(j - 1) === 47) { // .../>
          x = elementName = xml.substring(i + 1, j - 1);

          tagStart = true;
          tagEnd = true;

        } else {
          x = elementName = xml.substring(i + 1, j);

          tagStart = true;
          tagEnd = false;
        }

        if (!(w > 96 && w < 123 || w > 64 && w < 91 || w === 95 || w === 58 || w > 127 && isNonAsciiNameStartChar(w))) { // char 95"_" 58":"
          return handleError(illegalElementName(x.split(/\s/, 1)[0]));
        }

        for (q = 1, y = x.length; q < y; q++) {
          w = x.charCodeAt(q);

          if (w > 96 && w < 123 || w > 64 && w < 91 || w > 47 && w < 59 || w === 45 || w === 95 || w == 46 || w > 127 && isNonAsciiNameChar(w)) {
            continue;
          }

          if (w === 32 || (w < 14 && w > 8)) { // \f\n\r\t\v space
            elementName = x.substring(0, q);

            // maybe there are attributes
            cachedAttrs = null;
            break;
          }

          return handleError(illegalElementName(x.split(/\s/, 1)[0]));
        }

        y = indexOfInvalidCharRef(x, q);
        if (y !== -1) {
          i += y + 1;
          return handleError('illegal character reference');
        }

        if (!tagEnd) {
          nodeStack.push(elementName);
        }
      }

      _elementName = elementName;

      if (isNamespace) {

        if (tagStart) {

          // track namespace changes on this element
          // for later restoration
          nsChanges = null;

          if (cachedAttrs === null) {

            // quick check, whether there may be namespace
            // declarations on the node; if that is the case
            // we need to eagerly parse the node attributes
            if ((maybeNS = x.indexOf('xmlns', q) !== -1)) {
              attrsStart = q;
              attrsString = x;

              getAttrs();

              maybeNS = false;

              if (parseStop) {
                return;
              }
            }
          }

          // remember changes made by this element
          // unless we're self-closing
          if (!tagEnd) {
            nsChangesStack.push(nsChanges);
          }
        }

        // memoize normalized names per namespace state; tag names
        // typically repeat heavily and the matrix rarely changes.
        // the cache is rebuilt whenever the matrix changed.
        if (elNameCache === null) {
          elNameCache = Object.create(null);
        }

        var _cachedName = elNameCache[elementName];

        if (_cachedName !== undefined) {
          elementName = _cachedName;
        } else {

          w = elementName.indexOf(':');
          if (w !== -1) {
            if (!isPrefixedName(elementName, w)) {
              return handleError(illegalElementName(elementName));
            }

            xmlns = nsMatrix[elementName.substring(0, w)];

            // prefix given; namespace must exist;
            // <xmlns> is reserved, and holds the default namespace
            if (!xmlns || w === 5 && elementName.startsWith('xmlns')) {
              return handleError(missingNamespaceForPrefix(elementName.substring(0, w)));
            }

            elementName = elementName.substr(w + 1);
          } else {
            xmlns = nsMatrix['xmlns'];

            // if no default namespace is defined,
            // we'll import the element as anonymous.
            //
            // it is up to users to correct that to the document defined
            // targetNamespace, or whatever their undersanding of the
            // XML spec mandates.
          }

          // adjust namespace prefixs as configured
          if (xmlns) {
            elementName = xmlns + ':' + elementName;
          }

          elNameCache[_elementName] = elementName;
        }

      }

      if (tagStart) {
        attrsStart = q;
        attrsString = x;

        if (onOpenTag) {
          if (proxy) {
            onOpenTag(elementProxy, decodeEntities, tagEnd, getContext);
          } else {
            onOpenTag(elementName, getAttrs, decodeEntities, tagEnd, getContext);
          }

          if (parseStop) {
            return;
          }
        }

      }

      if (tagEnd) {

        if (onCloseTag) {
          onCloseTag(proxy ? elementProxy : elementName, decodeEntities, tagStart, getContext);

          if (parseStop) {
            return;
          }
        }

        // restore old namespace
        if (isNamespace) {
          if (!tagStart) {
            nsChanges = nsChangesStack.pop();
          }

          if (nsChanges) {
            restoreNsMatrix(nsMatrix, nsChanges);
            nsChanges = null;

            // invalidate cached element names
            elNameCache = null;
          }
        }
      }

      j += 1;
    }
  } /** end parse */

}
