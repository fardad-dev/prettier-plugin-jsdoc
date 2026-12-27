import { ParserOptions } from "prettier";

export interface JsdocOptions {
  /**
   * How many spaces separate a tag, its type, its name and its description.
   *
   * - `1`: `@param {string} name The name`
   * - `3`: `@param   {string}   name   The name`
   *
   * @default 1
   */
  jsdocSpaces: number;
  /** The print width of comments. If not set, `printWidth` is used. */
  jsdocPrintWidth?: number;
  /**
   * End descriptions with a dot.
   *
   * - `true`: `@param {string} name The name.`
   * - `false`: `@param {string} name The name`
   *
   * @default false
   */
  jsdocDescriptionWithDot: boolean;
  /**
   * Write the `@description` tag in front of the description of a comment.
   *
   * - `true`: `@description The user`
   * - `false`: `The user`
   *
   * @default false
   */
  jsdocDescriptionTag: boolean;
  /**
   * Align the types, names and descriptions of the tags in a comment:
   *
   * - `@param   {string} name The name`
   * - `@returns {User}        The user`
   *
   * @default false
   */
  jsdocVerticalAlignment: boolean;
  /**
   * Keep the indentation of an `@example` which can't be formatted, such as
   * pseudocode. If `false`, all of its lines get the same indentation.
   *
   * @default false
   */
  jsdocKeepUnParseAbleExampleIndent: boolean;
  /**
   * @deprecated Use `jsdocCommentLineStrategy` instead. It has a default value,
   * so this option no longer has an effect.
   * @default true
   */
  jsdocSingleLineComment: boolean;
  /**
   * When to put a comment on a single line.
   *
   * - `"singleLine"`: whenever its content is only one line
   * - `"multiline"`: never
   * - `"keep"`: only if it already was on a single line
   *
   * @default "singleLine"
   */
  jsdocCommentLineStrategy: "singleLine" | "multiline" | "keep";
  /**
   * Add a blank line between the last `@param` and `@returns`.
   *
   * @default false
   */
  jsdocSeparateReturnsFromParam: boolean;
  /**
   * Add a blank line between groups of different tags, for example between all
   * `@param` tags and all `@throws` tags.
   *
   * @default false
   */
  jsdocSeparateTagGroups: boolean;
  /**
   * How many blank lines separate the description from the tags.
   *
   * @default 1
   */
  jsdocLinesBetweenDescriptionAndTags: number;
  /**
   * Add the default value of a parameter or property to its description.
   *
   * - `true`: `` {number} [age=18] The age. Default is `18` ``
   * - `false`: `{number} [age=18] The age`
   *
   * @default true
   */
  jsdocAddDefaultToDescription: boolean;
  /**
   * Start descriptions with a capital letter. If `false`, their first letter is
   * kept as it is.
   *
   * @default true
   */
  jsdocCapitalizeDescription: boolean;
  /**
   * Surround all code blocks in descriptions with triple backticks. If `false`,
   * code blocks without a language are indented by four spaces instead.
   *
   * @default false
   */
  jsdocPreferCodeFences: boolean;
  /**
   * Format comments as [TSDoc](https://tsdoc.org). The content of `@example` is
   * then Markdown, and only the code blocks in it are formatted as code.
   *
   * @default false
   */
  tsdoc: boolean;
  /**
   * How to wrap the lines of descriptions.
   *
   * - `"greedy"`: put as many words on a line as the print width allows
   * - `"balance"`: keep the line breaks of a paragraph if all of its lines fit in
   *   the print width, otherwise the same as `"greedy"`
   *
   * @default "greedy"
   */
  jsdocLineWrappingStyle: "greedy" | "balance";
  /**
   * The weights of tags which should be in another place. Tags with a lower
   * weight come first. See the [default weights](https://github.com/fardad-dev/prettier-plugin-jsdoc/blob/master/doc/CUSTOM_TAGS_ORDER.md).
   *
   * This is a string of JSON, for example `'{"returns": 39}'` puts `@returns` in
   * front of `@param`, which has the weight 40.
   */
  jsdocTagsOrder?: string;
  /**
   * Format `@import` tags. If `false`, their content is kept as it is, and the
   * other options for imports have no effect.
   *
   * @default true
   */
  jsdocFormatImports: boolean;
  /**
   * Add spaces inside the braces of named imports on a single line.
   *
   * - `true`: `@import { A } from "a"`
   * - `false`: `@import {A} from "a"`
   *
   * @default false
   */
  jsdocNamedImportPadding: boolean;
  /**
   * Merge the `@import` tags of a comment which import from the same source.
   *
   * @default true
   */
  jsdocMergeImports: boolean;
  /**
   * Always put each named import of an `@import` tag on its own line, if there
   * are more than one.
   *
   * @default true
   */
  jsdocNamedImportLineSplitting: boolean;
  /**
   * What to do with comments which have no content.
   *
   * @default "remove"
   */
  jsdocEmptyCommentStrategy: "remove" | "keep";
  /**
   * Add spaces inside the braces of types.
   *
   * - `true`: `@param { string } name The name`
   * - `false`: `@param {string} name The name`
   *
   * @default false
   */
  jsdocBracketSpacing: boolean;
}

export interface AllOptions
  extends ParserOptions, Omit<JsdocOptions, "jsdocTagsOrder"> {
  /** The parsed JSON of the option */
  jsdocTagsOrder?: Record<string, number>;
}

type LocationDetails = { line: number; column: number };
type Location = { start: LocationDetails; end: LocationDetails };

export type PrettierComment = {
  type: "CommentBlock" | "Block";
  value: string;
  start: number;
  end: number;
  range?: [number, number];
  loc: Location;
};

export type Token = {
  type:
    | "CommentBlock"
    | "Block"
    | {
        label: string; // "function" | "name";
        keyword?: string;
        beforeExpr: boolean;
        startsExpr: boolean;
        rightAssociative: boolean;
        isLoop: boolean;
        isAssign: boolean;
        prefix: boolean;
        postfix: boolean;
        binop: null;
      };
  value: string;
  start: number;
  end: number;
  loc: Location;
};

export type AST = {
  start: number;
  end: number;
  loc: Location;
  errors: [];
  program: {
    type: "Program";
    start: number;
    end: number;
    loc: [];
    sourceType: "module";
    interpreter: null;
    body: [];
    directives: [];
  };
  comments: PrettierComment[];
  tokens: Token[];
};
