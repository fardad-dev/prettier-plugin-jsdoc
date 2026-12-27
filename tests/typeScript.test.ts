import * as prettier from "prettier";
import { AllOptions } from "../src/types";

function subject(code: string, options: Partial<AllOptions> = {}) {
  return prettier.format(code, {
    parser: "typescript",
    plugins: ["prettier-plugin-jsdoc"],
    jsdocSpaces: 1,
    ...options,
  } as AllOptions);
}

test("JS code should be formatted as usuall", async () => {
  const result = await subject(`
  /**
 @typedef {
    {
        "userId": string,
        "title": string,
        "profileImageLink": string,
        "identityStatus": "None",
        "isBusinessUser": boolean,
        "isResellerUser": boolean,
        "isSubUser": boolean,
        "shareCode": number,
        "referredBy": string,
        "businessName": string,
        "businessUserId": string,
        "nationalCode": string,
        "state": string,
        "city": string,
        "address": string,
        "phoneNumber": string
      }
     } User
     */
  export let User

  /**
     @typedef {
      {
        "domainId": 0,
        persianName: string,
        "englishName": string, // comment
        "resellerUserId": string,
        "isActive": true,
        "logoFileUniqueId": string,
        "logoFileName": string,
        "logoFileUrl": string,
        "domainPersianName": string,
        "domainEnglishName": string,
        "resellerUserDisplayName": string,
        "about": string
      }
     } SubDomain
     */

    /**
     @typedef {
      () => a.b
     } SubDomain
     */
    `);

  expect(result).toMatchSnapshot();
});

test("hoisted object", async () => {
  const result = await subject(`
  /**
 @typedef {
    {
        "userId": {
        title: string,
        "profileImageLink": *,
        "identityStatus": "None",
        "isBusinessUser": "isResellerUser"|"isBoolean"|  "isSubUser" |    "isNot",
        "shareCode": number,
        "referredBy": any,
        },
        id:number
      }
     } User
     */
 
    `);

  expect(result).toMatchSnapshot();
});

test("max width challenge", async () => {
  const result = await subject(
    `
class test {
  /**
   * Replaces text in a string, using a regular expression or search string.
   * @param {string | RegExp} searchValue A string to search for.
   * @param {string | (substring: string, ...args: any[]) => string} replaceValue A string containing the text to replace for every successful match of searchValue in this string.
   * @param {string | (substring: string, ...args: any[]) => string} A_big_string_for_test A string containing the text to replace for every successful match of searchValue in this string.
   * @param {string | (substring: string, ...args: any[]) => string} replaceValue A_big_string_for_test string containing the text to replace for every successful match of searchValue in this string.
   * @param {string | (substring: string, ...args: any[]) => string} A_big_string_for_test A_big_string_for_test string containing the text to replace for every successful match of searchValue in this string.
   * @returns {StarkStringType & NativeString}
   */
  replace(searchValue, replaceValue) {
    class test{
      /**
     * Replaces text in a string, using a regular expression or search string.
     *
     * @param {string | RegExp} searchValue A string to search for.
     * @param {string | (substring: string, ...args: any[]) => string} replaceValue
     *     A string containing the text to replace for every successful match of
     *     searchValue in this string.
     * @param {string | (substring: string, ...args: any[]) => string} A_big_string_for_test
     *     A string containing the text to replace for every successful match of searchValue
     *     in this string.
     * @param {string | (substring: string, ...args: any[]) => string} replaceValue
     *     A_big_string_for_test string containing the text to replace for every
     *     successful match of searchValue in this string.
     * @param {string | (substring: string, ...args: any[]) => string} A_big_string_for_test
     *     A_big_string_for_test string containing the text to replace for every successful
     *     match of searchValue in this string.
     * @returns {StarkStringType & NativeString}
     */
        testFunction(){
  
        }
      }
  
    this._value = this._value.replace(searchValue, replaceValue);
    return this;
  }
}
`,
  );

  expect(result).toMatchSnapshot();
});

test("description in interface", async () => {
  const result = await subject(
    `
export interface FetchCallbackResponseArray<T, V> {
  resource: Resource<T>;
      /**
       * @deprecated Resolve clear with condition in your fetch api this function will be remove
       */
  refetch: (...arg: V[]) => void;
  /**
   * @deprecated Resolve clear with condition in your fetch api this function will be remove
   */
  clear: () => void;
}
`,
  );

  expect(await subject(await subject(result))).toMatchSnapshot();
});

test("Default export", async () => {
  const result = await subject(`
/**
 * @typedef {import("Foo")} Foo
 */
`);

  expect(result).toMatchSnapshot();
});

test("Union types", async () => {
  const result = await subject(`
/**
 * @typedef {{ foo: string } | { bar: string; manyMoreLongArguments: object } | { baz: string }} Foo
 */
`);

  expect(result).toMatchSnapshot();
});

test("Long type Union types", async () => {
  const result = await subject(`
  /**
   * Gets a configuration object assembled from environment variables and .env configuration files.
   *
   * @memberof Config
   * @function getEnvConfig
   * @returns {Config.SomeConfiguration | Config.SomeOtherConfiguration | Config.AnotherConfiguration | Config.YetAnotherConfiguration } The environment configuration
   */
  export default () => configurator.config;
`);

  expect(result).toMatchSnapshot();
});

test("type imports", async () => {
  const result = await subject(
    `
/**
 * @import BM, { B as B1,
 * B2   , B4 } from 'moduleb'
 * @typedef {Object} Foo
 * @import BMain, {B3  } from "moduleb"
 * @import {A} from 'modulea'
 */
/**
 * @import BDefault, {        B5 } from   './moduleb'
 * @import C    from    "modulec"
 */
    `,
  );

  expect(result).toMatchSnapshot();
});

test("type imports with named import padding", async () => {
  const result = await subject(
    `
/**
 * @import BM, { B as B1,
 * B2   , B4 } from 'moduleb'
 * @typedef {Object} Foo
 * @import BMain, {B3  } from "moduleb"
 * @import {A} from 'modulea'
 */
/**
 * @import BDefault, {        B5 } from   './moduleb'
 * @import C    from    "modulec"
 */
    `,
    { jsdocNamedImportPadding: true },
  );

  expect(result).toMatchSnapshot();
});

test("type imports with import merging turned off", async () => {
  const result = await subject(
    `
/**
 * @import BM, { B as B1,
 * B2   , B4 } from 'moduleb'
 * @typedef {Object} Foo
 * @import BMain, {B3  } from "moduleb"
 * @import {A} from 'modulea'
 */
/**
 * @import BDefault, {        B5 } from   './moduleb'
 * @import C    from    "modulec"
 */
    `,
    { jsdocMergeImports: false },
  );

  expect(result).toMatchSnapshot();
});

test("type imports with named import line splitting turned off", async () => {
  const result = await subject(
    `
/**
 * @import BM, { B as B1,
 * B2   , B4 } from 'moduleb'
 * @typedef {Object} Foo
 * @import BMain, {B3  } from "moduleb"
 * @import {A} from 'modulea'
 */
/**
 * @import BDefault, {        B5 } from   './moduleb'
 * @import C    from    "modulec"
 */
    `,
    { jsdocNamedImportLineSplitting: false },
  );

  expect(result).toMatchSnapshot();
});

test("type imports longer than the print width are split", async () => {
  const options = {
    jsdocNamedImportLineSplitting: false,
    jsdocPrintWidth: 38,
  };
  // The first import is as long as the print width allows, the second is one
  // character longer
  const result = await subject(
    `
/**
 * @import {One, Two, Three4} from 'a'
 * @import {One, Two, Three45} from 'b'
 * @import {OnlyOneNameWhichCanNotBeSplit} from 'c'
 */
/**
 * @import {One} from 'd'
 * @import Default, {Two, Three} from 'd'
 */
class A {
  /**
   * @import {One, Two, Three4} from 'a'
   */
  a;
}
`,
    options,
  );

  expect(result).toEqual(`/**
 * @import {One, Three4, Two} from "a"
 * @import {
 *   One,
 *   Three45,
 *   Two
 * } from "b"
 * @import {OnlyOneNameWhichCanNotBeSplit} from "c"
 */
/**
 * @import Default, {
 *   One,
 *   Three,
 *   Two
 * } from "d"
 */
class A {
  /**
   * @import {
   *   One,
   *   Three4,
   *   Two
   * } from "a"
   */
  a;
}
`);
  expect(await subject(result, options)).toEqual(result);
});

test("type imports with no import formatting", async () => {
  const result = await subject(
    `
/**
 * @import BM, { B as B1,
 * B2   , B4 } from 'moduleb'
 * @typedef {Object} Foo
 * @import BMain, {B3  } from "moduleb"
 * @import {A} from 'modulea'
 */
/**
 * @import BDefault, {        B5 } from   './moduleb'
 * @import C    from    "modulec"
 */
    `,
    { jsdocFormatImports: false },
  );

  expect(result).toMatchSnapshot();
});

test("type import with single quote", async () => {
  const result = await subject(
    `
/**
 * @import {  A  } from "foo"
 * @import {  B  } from 'bar'
 */
`,
    { singleQuote: true },
  );

  expect(result).toMatchSnapshot();
});

test("type imports with double quote", async () => {
  const result = await subject(
    `
/**
 * @import {  A  } from 'foo'
 * @import {  B  } from "bar"
 */
`,
    { singleQuote: false },
  );

  expect(result).toMatchSnapshot();
});

test("type imports of a namespace", async () => {
  const result = await subject(`
/**
 * @import * as z from 'modulea'
 * @import   Default,   * as ns from "modulea"
 * @import {A} from "modulea"
 * @import {B} from "modulea"
 */
let a;
`);

  // They can't be merged with the named imports
  expect(result).toEqual(`/**
 * @import * as z from "modulea"
 * @import Default, * as ns from "modulea"
 * @import {
 *   A,
 *   B
 * } from "modulea"
 */
let a;
`);
  expect(await subject(result)).toEqual(result);
});

test("type imports with attributes", async () => {
  const result = await subject(`
/**
 * @import {C} from './modulec'
 * @import {B} from 'moduleb' with {
 *   "resolution-mode": "import"
 * }
 * @import {A} from 'moduleb'
 */
let a;
`);

  expect(result).toEqual(`/**
 * @import {B} from "moduleb" with { "resolution-mode": "import" }
 * @import {A} from "moduleb"
 * @import {C} from "./modulec"
 */
let a;
`);
  expect(await subject(result)).toEqual(result);
});

test("type imports which are not understood are kept", async () => {
  const code = `/**
 * @import {type D, E} from 'd'
 * @import {"a name" as A, F} from 'e'
 * @import {B} from 'f' A comment
 * @import {C} from "g"
 */
let a;
`;

  expect(await subject(code)).toEqual(code);
});
