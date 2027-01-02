# Changelog

All notable changes to [saxen](https://github.com/nikku/saxen) are documented here. We use [semantic versioning](http://semver.org/) for releases.

## Unreleased

___Note:__ Yet to be released changes appear here._

* `FEAT`: reject malformed namespaced names in namespace mode ([#78](https://github.com/nikku/saxen/pull/78))
* `FEAT`: unify error messages ([#79](https://github.com/nikku/saxen/pull/79))
* `FIX`: warn once per illegal attribute name ([#79](https://github.com/nikku/saxen/pull/79))

### Breaking Changes

* In namespace mode, namespaced names must consist of a prefix and a local part ([spec](https://www.w3.org/TR/xml-names/#ns-qualnames)). Elements such as `<a:b:c />`, `<a: />` or `<:b />` are reported as an error; attributes and namespace declarations are skipped with a warning.

## 14.0.0

* `FEAT`: do not return errors from `Parser#parse` and `Parser#end` ([#68](https://github.com/nikku/saxen/pull/68))
* `FEAT`: add type definitions ([#73](https://github.com/nikku/saxen/pull/73))
* `FIX`: always provide `data` in parse context ([#73](https://github.com/nikku/saxen/pull/73))
* `FIX`: expose `originalName` in proxy mode without namespace handling ([#70](https://github.com/nikku/saxen/pull/70))
* `FIX`: stop parsing on illegal `xmlns:xml` declaration in namespace mode ([#69](https://github.com/nikku/saxen/pull/69))
* `FIX`: reject elements using the reserved `xmlns` prefix in namespace mode ([#69](https://github.com/nikku/saxen/pull/69))
* `FIX`: keep prefix of attributes in the default namespace ([#72](https://github.com/nikku/saxen/pull/72))
* `FIX`: warn on attributes declared twice via different prefixes of the same namespace ([#72](https://github.com/nikku/saxen/pull/72))
* `CHORE`: require `Node >= 22.12` ([#74](https://github.com/nikku/saxen/pull/74))
* `CHORE`: ship library sources, drop pre-built `dist` ([#67](https://github.com/nikku/saxen/pull/67))

### Breaking Changes

* Require `Node >= 22.12`. Node 20 is no longer supported.
* `Parser#parse` and `Parser#end` no longer return an error. Register an `error` hook to handle errors; without one, they are thrown.
* In namespace mode, an illegal `xmlns:xml` declaration now stops parsing, like any other error. Without namespace handling, it is no longer reported.
* In namespace mode, elements using the reserved `xmlns` prefix (`<xmlns:foo />`) are reported as an error. They used to end up in the default namespace.
* In namespace mode, prefixed attributes in the default namespace keep their prefix: With `xmlns="http://my"` and `xmlns:p="http://my"`, `p:id` is reported as `ns0:id`, no longer as `id`.
* In namespace mode, attributes declared twice via different prefixes of the same namespace are reported with a warning, and the first value is kept. Previously the last one silently won.

## 13.0.1

* `FIX`: do not publish leftover CJS distribution ([#66](https://github.com/nikku/saxen/pull/66))

## 13.0.0

* `FIX`: access `el.ns` in proxy mode in constant time ([#62](https://github.com/nikku/saxen/pull/62), [`GHSA-f77r-vwxx-g7rx`](https://github.com/nikku/saxen/security/advisories/GHSA-f77r-vwxx-g7rx))
* `FIX`: scale namespace declarations on many sibling elements linearly ([#62](https://github.com/nikku/saxen/pull/62), [`GHSA-f77r-vwxx-g7rx`](https://github.com/nikku/saxen/security/advisories/GHSA-f77r-vwxx-g7rx))

### Breaking Changes

* In proxy mode `el.ns` reflects the current parser state and is no longer enumerable. Look up the prefixes you need while handling the element; copies of the element do not include it.
* In proxy mode prefixes that are no longer in scope may remain in `el.ns` with an `undefined` value. Check the value, not `prefix in el.ns`.

## 12.2.0

* `FEAT`: report parse context relative to the document when streaming ([#60](https://github.com/nikku/saxen/pull/60))

## 12.1.3

* `FIX`: keep generated namespace prefixes unique across streamed chunks ([#57](https://github.com/nikku/saxen/pull/57), [`GHSA-mjcc-h86j-6wfj`](https://github.com/nikku/saxen/security/advisories/GHSA-mjcc-h86j-6wfj))
* `FIX`: do not carry over namespaces between documents ([#57](https://github.com/nikku/saxen/pull/57), [`GHSA-mjcc-h86j-6wfj`](https://github.com/nikku/saxen/security/advisories/GHSA-mjcc-h86j-6wfj))
* `FIX`: ensure reported namespace prefixes are unique per document; a prefix re-used for another namespace is reported as `nsN` ([#58](https://github.com/nikku/saxen/pull/58), [`GHSA-mjcc-h86j-6wfj`](https://github.com/nikku/saxen/security/advisories/GHSA-mjcc-h86j-6wfj))
* `FIX`: shorten overly long namespace prefixes, unless registered via `parser.ns(...)` ([#56](https://github.com/nikku/saxen/pull/56), [`GHSA-f47r-pw2j-h6px`](https://github.com/nikku/saxen/security/advisories/GHSA-f47r-pw2j-h6px))

## 12.1.2

* `FIX`: accept whitespace around `=` in attributes ([#51](https://github.com/nikku/saxen/pull/51))
* `FIX`: handle removal of default namespace via `xmlns=""` ([#53](https://github.com/nikku/saxen/pull/53))
* `FIX`: do not require declaration of `xml` prefix ([#52](https://github.com/nikku/saxen/pull/52))
* `FIX`: compute parse context in linear time ([#54](https://github.com/nikku/saxen/pull/54), [`GHSA-889g-prhj-g2f8`](https://github.com/nikku/saxen/security/advisories/GHSA-889g-prhj-g2f8))
* `FIX`: report actual line and column for end of file errors ([#54](https://github.com/nikku/saxen/pull/54))
* `FIX`: buffer incomplete tokens in linear time when streaming; events may be emitted later than the token completes ([#55](https://github.com/nikku/saxen/pull/55), [`GHSA-2pw6-w4hr-95jx`](https://github.com/nikku/saxen/security/advisories/GHSA-2pw6-w4hr-95jx))

## 12.1.1

* `FIX`: do not end comments and processing instructions within their opening delimiter ([#48](https://github.com/nikku/saxen/pull/48/changes), [`GHSA-jc65-9835-xxfv`](https://github.com/nikku/saxen/security/advisories/GHSA-jc65-9835-xxfv))
* `FIX`: ignore remaining streamed input after `parser.stop()` ([#50](https://github.com/nikku/saxen/pull/50))
* `FIX`: do not throw when decoding out of range character references ([#49](https://github.com/nikku/saxen/pull/49))

## 12.1.0

* `FEAT`: accept non-ASCII characters in element and attribute names ([#39](https://github.com/nikku/saxen/issues/39))

## 12.0.1

* `FIX`: do not end tag on `>` inside an attribute value split across streamed chunks ([`GHSA-9phx-3fcw-32vf`](https://github.com/nikku/saxen/security/advisories/GHSA-9phx-3fcw-32vf))

## 12.0.0

* `FEAT`: treat invalid character references as `error` ([#38](https://github.com/nikku/saxen/pull/38))
* `FIX`: correct decoding of character references above `U+FFFF` ([#36](https://github.com/nikku/saxen/issues/36), [#38](https://github.com/nikku/saxen/pull/38))

## 11.2.0

* `FEAT`: handle illegal `xmlns:xml` namespace re-definition ([#32](https://github.com/nikku/saxen/pull/32), [#5](https://github.com/nikku/saxen/issues/5))
* `FIX`: parse nested namespace declarations linearly ([#33](https://github.com/nikku/saxen/pull/33), [`GHSA-6w8c-5m3c-g2m8`](https://github.com/nikku/saxen/security/advisories/GHSA-6w8c-5m3c-g2m8))

## 11.1.1

* `CHORE`: reject object prototype properties ([#31](https://github.com/nikku/saxen/pull/31))

## 11.1.0

* `FEAT`: support streaming XML in chunks via `Parser#write` and `Parser#end` ([#3](https://github.com/nikku/saxen/issues/3), [#30](https://github.com/nikku/saxen/pull/30))
* `FEAT`: various parsing performance improvements ([#29](https://github.com/nikku/saxen/pull/29))

## 11.0.2

* `CHORE`: mark as side-effect free

## 11.0.1

* `FIX`: restore `main` export, still used by some bundlers

## 11.0.0

* `FEAT`: drop CJS distribution ([#26](https://github.com/nikku/saxen/pull/26))
* `CHORE`: require `Node >= 20.12`

### Breaking Changes

* Require `Node >= 20.12` to consume ES module from CommonJS

## 10.0.0

* `FEAT`: turn into ES module
* `CHORE`: require `Node >= 18`
* `CHORE`: drop UMD distribution

### Breaking Changes

* No longer ships UMD distribution
* Requires `Node >= 18`

## 9.0.0

* `FEAT`: do not transform `xsi:type` attribute contents ([#23](https://github.com/nikku/saxen/pull/23))
* `FEAT`: do not hardcode `xsi` namespace prefix ([#23](https://github.com/nikku/saxen/pull/23))

### Breaking Changes

* Moved `xsi:type` attribute manipulation by `saxen` and `xsi` prefix binding out of this library, to be handled by downstream libraries, this one is low-level ([#23](https://github.com/nikku/saxen/pull/23))

## 8.1.2

* `FIX`: correct skipping of `>` in body tag ([#22](https://github.com/nikku/saxen/pull/22))

## 8.1.1

* `FIX`: parse `>` in attribute names ([#17](https://github.com/nikku/saxen/issues/17), [#20](https://github.com/nikku/saxen/pull/20))
* `CHORE`: drop leftover `console.log` statement

## 8.1.0

* `FEAT`: warn on non-whitespace outside root node ([#11](https://github.com/nikku/saxen/issues/11), [#12](https://github.com/nikku/saxen/issues/12))
* `FEAT`: allow dots in tag names

## 8.0.0

### Breaking Changes

* `CHORE`: rename ES module to `dist/index.esm.js` for improved bundler compatibility
* `FIX`: drop `browser` field for better interoperability with module bundlers

## 7.0.1

* `FIX`: allow `.` in attribute name part

## 7.0.0

### Breaking Changes

* `FEAT`: expose `Parser` and `decode` via single export only. Use `import` or destructuring to access it:

  ```javascript
  var { Parser } = require('saxen');
  ```

### Other Improvements

* `FEAT`: generate pre-built distributions for CommonJS and Browser targets
* `FEAT`: generate UMD bundle
* `CHORE`: Migrate code base to ES6

## 6.0.1

_This is a re-publish of the broken `v6.0.0` version._

* `FEAT`: recover from attribute parse errors ([#13](https://github.com/nikku/saxen/issues/13))

## 6.0.0

_Unpublished; Use `v6.0.1` instead._

## 5.7.0

* `FEAT`: detect and gracefully handle local attribute re-declarations that are forbidden via the XML spec: We'll now emit a warning and ignore the offending attribute ([`7d0c8629`](https://github.com/nikku/saxen/commit/7d0c8629c6b7afe82953e86b7351ae30be41730c))

## 5.6.0

_This release accidently introduced backwards incompatible changes; use `>= 5.7.0` instead._

## 5.5.0

* `FEAT`: expose `getContext` on all hooks ([`634857b0`](https://github.com/nikku/saxen/commit/634857b0db8ac91d87520dfa6314cb67a4d05e5f))

## 5.4.1

* `FIX`: bundle `decode.js` with published package ([`528cd1c0`](https://github.com/nikku/saxen/commit/528cd1c0bbc1f2a76812b626cce87b3362ab1bb3))

## 5.4.0

* `CHORE`: configure hooks only if actually used ([`5ab3e2ee`](https://github.com/nikku/saxen/commit/066e712dd89f15f913387b40f0198575e1083d2f))

## 5.3.1

* `FIX`: properly handle missing open tags `</a>`

## 5.3.0

* `CHORE`: simplify and speed up entity decoding ([`066e712d`](https://github.com/nikku/saxen/commit/066e712dd89f15f913387b40f0198575e1083d2f))

## 5.2.0

* `CHORE`: properly compile with [Google Closure compiler](https://github.com/google/closure-compiler)

## 5.1.0

* `FEAT`: proxy mode exposes clonable view ([`73c6c44a`](https://github.com/nikku/saxen/commit/73c6c44ade3127f3819ceb825e241bb39d74fd93))

## 5.0.1

* `FIX`: return `{}` on non-existing attributes, too

## 5.0.0

* `CHORE`: don't return `true` on empty attrs ([`f7360b11`](https://github.com/nikku/saxen/commit/f7360b115b651b9eb9ca3488a48e827d974deae1))

## 4.0.1

* `DOCS`: improve readme

## 4.0.0

* `FEAT`: fully support anonymous elements in namespace mode ([`2f48744a`](https://github.com/nikku/saxen/commit/2f48744a077ec096a411d60f3f948903fa53bfc2))
* `FEAT`: emit `<warn>` for all attribute parse issues ([`a5014b25`](https://github.com/nikku/saxen/commit/a5014b257cc4635d55daa2df9d38ce6e3b0da13d))

## 3.1.0

* `FEAT`: keep non-decodeable entities _as is_
* `FEAT`: decode only [required sub-set](https://www.w3.org/TR/REC-xml/#sec-predefined-ent) of named entities

## 3.0.1

* `CHORE`: add license field to `package.json`

## 3.0.0

* `FEAT`: throw on handler errors ([`4b0ebb1`](https://github.com/nikku/saxen/commit/4b0ebb12edb6f98064f33f555d519f58a8ec3a63))
* `FEAT`: expose current namespaces in proxy mode
* `FEAT`: normalize `xsi:type` attribute values ([#4](https://github.com/nikku/saxen/issues/4))
* `FEAT`: add `warn` event, informing about recoverable errors ([`7fce2151`](https://github.com/nikku/saxen/commit/7fce2151acc9bf006feab6cb3d892a004504c6ce))

## 2.0.0

* `FEAT`: rename events

  * `textNode -> text`
  * `startNode -> openTag`
  * `endNode -> closeTag`

## 1.1.0

* `FEAT`: handle non-xml input

## 1.0.4

* `DOCS`: better `@type` annotations
* `CHORE`: save a few bytes in decoding logic

## 1.0.3

* `DOCS`: correct `@type` and `@return` annotations in parser

## 1.0.2

* `FIX`: properly handle namespace prefix collisions ([#1](https://github.com/nikku/saxen/issues/1))

## 1.0.1

* `CHORE`: improve test coverage and documentation

## 1.0.0

* `FEAT`: don't skip unknown namespace nodes
* `FEAT`: expose parse context in `startNode`, `endNode` and `error`
* `FEAT`: introduce parser object mode
* `FEAT`: pipe handler errors to `error` handler
* `FEAT`: allow non-args `#ns` call
* `FIX`: various namespace handling errors
* `STYLE`: unify code style
* `CHORE`: rename library to _saxen_
* `CHORE`: improve test coverage
* `CHORE`: add linting
* `DOCS`: move to english language for documentation and README

## ...

Check `git log` for earlier history.
