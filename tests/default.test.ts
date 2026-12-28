import * as prettier from "prettier";
import { AllOptions } from "../src/types";

function subject(code: string, options: Partial<AllOptions> = {}) {
  return prettier.format(code, {
    parser: "babel",
    plugins: ["prettier-plugin-jsdoc"],
    jsdocSpaces: 1,
    ...options,
  } as AllOptions);
}

test("default string with description", async () => {
  const result = await subject(`
  /**
   * The summary
   *
   * @default "type" description
   */
`);

  expect(result).toMatchSnapshot();
});

test("convert double quote @default to single quote", async () => {
  const result = await subject(
    `
  /**
   * The summary
   *
   * @default "value"
   */
`,
    { singleQuote: true },
  );

  expect(result).toMatchSnapshot();
});

test("convert single quote @default to double quote", async () => {
  const result = await subject(
    `
  /**
   * The summary
   *
   * @default 'value'
   */
`,
    { singleQuote: false },
  );

  expect(result).toMatchSnapshot();
});

test("Can't convert double quote @default if a single quote character is in the string", async () => {
  const result = await subject(
    `
  /**
   * The summary
   *
   * @default "This isn't bad"
   */
`,
    { singleQuote: true },
  );

  expect(result).toMatchSnapshot();
});

test("default empty array", async () => {
  const input = `
  /**
   * The summary
   *
   * @default []
   */
`;
  const result = await subject(input);

  expect(result).toMatchSnapshot();
});

test("default empty object", async () => {
  const input = `
  /**
   * The summary
   *
   * @default {}
   */
`;
  const result = await subject(input);

  expect(result).toMatchSnapshot();
});

test("empty default tag", async () => {
  const input = `
  /**
   * The summary
   *
   * @default
   */
`;
  const result = await subject(input);

  expect(result).toMatchSnapshot();
});

["default", "defaultValue"].forEach((tag: string) => {
  test(`@${tag} filled array`, async () => {
    const input = `
    /**
     * The summary
     *
     * @${tag} [1,'two',{three:true},['four']]
     */
  `;
    const result = await subject(input);

    expect(result).toMatchSnapshot();
  });

  test(`@${tag} filled object`, async () => {
    const input = `
    /**
     * The summary
     *
     * @${tag} {object:'value',nestingTest:{obj:'nested'}}
     */
  `;
    const result = await subject(input);

    expect(result).toMatchSnapshot();
  });
});

test("double default one", async () => {
  const input = `
  /**
   * The summary
   *
   * @default "something"
   * @default {}
   */
`;
  const result = await subject(input);

  expect(result).toMatchSnapshot();
});

test("double default two", async () => {
  const input = `
  /**
   * The summary
   *
   * @default {}
   * @default "something"
   */
`;
  const result = await subject(input);

  expect(result).toMatchSnapshot();
});

test("Single line codegen", async () => {
  const result = await subject(
    `
    /** @default codegen */
`,
  );

  expect(result).toMatchSnapshot();
});

test("Multi line codegen", async () => {
  const result = await subject(
    `
    /** 
     * @default codegen 
     */
`,
  );

  expect(result).toMatchSnapshot();
});

test("code in default", async () => {
  const result = await subject(
    `/**
     * The path to the config file or directory contains the config file.
     *
     * @default process.cwd()
     */
`,
  );

  expect(result).toMatchSnapshot();
});

test("default value on several lines", async () => {
  const result = `/**
 * @default [
 *   ".env",
 *   ".npmrc",
 * ]
 */
let files;
/**
 * @default {
 *   retries: 3,
 *   delay: 100,
 * } for every request
 * @see retry
 */
let options;
`;

  expect(await subject(result)).toBe(result);
});

test("default value that is too long for one line", async () => {
  const result = await subject(`
/** @default ['ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', 'ENETDOWN', 'EHOSTDOWN'] or none */
let codes;
/** @default { position: true, 'z-index': 1, label: 'a; b', size: { x: 1, y: 2 } } */
let style;
`);

  expect(result).toBe(`/**
 * @default [
 *   "ECONNRESET",
 *   "ECONNREFUSED",
 *   "ENOTFOUND",
 *   "ENETDOWN",
 *   "EHOSTDOWN",
 * ] or none
 */
let codes;
/**
 * @default {
 *   position: true,
 *   "z-index": 1,
 *   label: "a; b",
 *   size: { x: 1, y: 2 },
 * }
 */
let style;
`);
  expect(await subject(result)).toBe(result);
});

test("default array of objects", async () => {
  const result = await subject(
    "/** @default [{ name: 'a', value: 1 }, { name: 'b; c' }] */",
  );

  expect(result).toBe(
    `/** @default [{ name: "a", value: 1 }, { name: "b; c" }] */\n`,
  );
  expect(await subject(result)).toBe(result);
});

test.each([
  '"strict" - errors on unknown keys',
  "`30_000` (30 seconds).",
  "`30` (`20` for GIF)",
  "`false`, which will scale the content",
  "'server' if it isn't the client environment",
  "(option) => option.label ?? option",
  "[ ] when empty",
])("keeps %s in a default tag", async (text) => {
  const result = `/** @default ${text} */\n`;

  expect(await subject(result)).toBe(result);
});

test.each([
  ["'it\\'s' in this case", `"it's" in this case`],
  ["[1,2] or more", "[1, 2] or more"],
  ["{a:1} or more", "{ a: 1 } or more"],
])("formats the value in @default %s", async (text, formatted) => {
  expect(await subject(`/** @default ${text} */`)).toBe(
    `/** @default ${formatted} */\n`,
  );
  expect(await subject(`/** @defaultvalue ${text} */`)).toBe(
    `/** @defaultValue ${formatted} */\n`,
  );
});

test("keeps the lines after a default value", async () => {
  const result = `/**
 * @default "a"
 *   when it is not set
 *   and not required
 * @defaultValue \`PrivateThread\` in API v9.
 * In a future version this will be a required field.
 */
`;

  expect(await subject(result.replace('"a"', "'a'"))).toBe(result);
  expect(await subject(result)).toBe(result);
});

test("blank lines after a default tag", async () => {
  const result = await subject(`
/**
 * @default 5
 *
 * @see a
 */
let a;
/**
 * @default "b"
 *
 * @see b
 */
let b;
/**
 * @type {number}
 * @default 7
 */
let c;
`);

  expect(result).toBe(`/**
 * @default 5
 *
 * @see a
 */
let a;
/**
 * @default "b"
 * @see b
 */
let b;
/**
 * @default 7
 * @type {number}
 */
let c;
`);
});
