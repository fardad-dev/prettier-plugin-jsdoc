import { format, Options, Parser, ParserOptions } from "prettier";
import { AllOptions, Token } from "./types.js";
import BSearch from "binary-searching";
import { TAGS_DEFAULT } from "./roles.js";

function convertToModernType(oldType: string): string {
  return withoutStrings(oldType, (type) => {
    type = type.trim();

    // JSDoc supports generics of the form `Foo.<Arg1, Arg2>`
    type = type.replace(/\.</g, "<");

    // JSDoc supports `*` to match any type
    type = type.replace(/\*/g, " any ");

    // JSDoc supports `?` (prefix or suffix) to make a type nullable
    // This is only a limited approximation because the full solution requires
    // a full TS parser.
    type = type
      .replace(/^\?\s*(\w+)$/, "$1 | null")
      .replace(/^(\w+)\s*\?$/, "$1 | null");

    // convert `Array<Foo>` to `Foo[]`
    let changed = true;
    while (changed) {
      changed = false;
      type = type.replace(
        /(^|[^$\w\xA0-\uFFFF])Array\s*<((?:[^<>=]|=>|=(?!>)|<(?:[^<>=]|=>|=(?!>))+>)+)>/g,
        (_, prefix, inner) => {
          changed = true;
          return `${prefix}(${inner})[]`;
        },
      );
    }

    return type;
  });
}

/**
 * Given a valid TS type expression, this will replace all string literals in
 * the type with unique identifiers. The modified type expression will be passed
 * to the given map function. The unique identifiers in the output if the map
 * function will then be replaced with the original string literals.
 *
 * This allows the map function to do type transformations without worrying
 * about string literals.
 *
 * @param type
 * @param mapFn
 */
function withoutStrings(type: string, mapFn: (type: string) => string): string {
  const strings: string[] = [];
  let modifiedType = type.replace(
    // copied from Prism's C-like language that is used to tokenize JS strings
    // https://github.com/PrismJS/prism/blob/266cc7002e54dae674817ab06a02c2c15ed64a6f/components/prism-clike.js#L15
    /(["'])(?:\\(?:\r\n|[\s\S])|(?!\1)[^\\\r\n])*\1/g,
    (m) => {
      strings.push(m);
      // the pattern of the unique identifiers
      // let's hope that nobody uses an identifier like this in real code
      return `String$${strings.length - 1}$`;
    },
  );

  if (modifiedType.includes("`")) {
    // We are current unable to correct handle template literal types.
    return type;
  }

  modifiedType = mapFn(modifiedType);

  return modifiedType.replace(/String\$(\d+)\$/g, (_, index) => strings[index]);
}

async function formatType(type: string, options?: Options): Promise<string> {
  try {
    const TYPE_START = "type name = ";

    let pretty = type;

    // Rest parameter types start with "...". This is supported by TS and JSDoc
    // but it's implemented in a weird way in TS. TS will only acknowledge the
    // "..." if the function parameter is a rest parameter. In this case, TS
    // will interpret `...T` as `T[]`. But we can't just convert "..." to arrays
    // because of @callback types. In @callback types `...T` and `T[]` are not
    // equivalent, so we have to support "..." as is.
    //
    // This formatting itself is rather simple. If `...T` is detected, it will
    // be replaced with `T[]` and formatted. At the end, the outer array will
    // be removed and "..." will be added again.
    //
    // As a consequence, union types will get an additional pair of parentheses
    // (e.g. `...A|B` -> `...(A|B)`). This is technically unnecessary but it
    // makes the operator precedence very clear.
    //
    // https://www.typescriptlang.org/docs/handbook/functions.html#rest-parameters
    let rest = false;
    if (pretty.startsWith("...")) {
      rest = true;
      pretty = `(${pretty.slice(3)})[]`;
    }

    pretty = await format(`${TYPE_START}${pretty}`, {
      ...options,
      parser: "typescript",
      plugins: [],
      filepath: "file.ts",
    });
    pretty = pretty.slice(TYPE_START.length);

    pretty = pretty
      .replace(/^\s*/g, "")
      .replace(/[;\n]*$/g, "")
      .replace(/^\|/g, "")
      .trim();

    if (rest) {
      pretty = "..." + pretty.replace(/\[\s*\]$/, "");
    }

    return pretty;
  } catch (error) {
    // console.log("jsdoc-parser", error);
    return type;
  }
}

function addStarsToTheBeginningOfTheLines(
  originalComment: string,
  comment: string,
  options: AllOptions,
): string {
  if (
    numberOfAStringInString(comment.trim(), "\n") === 0 &&
    (options.jsdocCommentLineStrategy === "singleLine" ||
      (options.jsdocCommentLineStrategy === "keep" &&
        numberOfAStringInString(originalComment, "\n") === 0))
  ) {
    return `* ${comment.trim()} `;
  }

  return `*${comment.replace(/(\n(?!$))/g, "\n * ")}\n `;
}

function numberOfAStringInString(string: string, search: string | RegExp) {
  return (string.match(new RegExp(search, "g")) || []).length;
}

// capitalize if needed
function capitalizer(str: string): string {
  if (!str) {
    return str;
  }

  const leadingNewLines = str.match(/^(?:\r?\n)+/)?.[0];
  if (leadingNewLines) {
    return leadingNewLines + capitalizer(str.slice(leadingNewLines.length));
  }

  if (str.match(/^https?:\/\//i)) {
    return str;
  }

  if (str.startsWith("- ")) {
    return str.slice(0, 2) + capitalizer(str.slice(2));
  }

  return str[0].toUpperCase() + str.slice(1);
}

/**
 * Detects the line ends of the given text.
 *
 * If multiple line ends are used, the most common one will be returned.
 *
 * If the given text is a single line, "lf" will be returned.
 *
 * @param text
 */
function detectEndOfLine(text: string): "cr" | "crlf" | "lf" {
  const counter = {
    "\r": 0,
    "\r\n": 0,
    "\n": 0,
  };

  const lineEndPattern = /\r\n?|\n/g;
  let m;
  while ((m = lineEndPattern.exec(text))) {
    counter[m[0] as keyof typeof counter]++;
  }

  const cr = counter["\r"];
  const crlf = counter["\r\n"];
  const lf = counter["\n"];
  const max = Math.max(cr, crlf, lf);

  if (lf === max) {
    return "lf";
  } else if (crlf === max) {
    return "crlf";
  } else {
    return "cr";
  }
}

/**
 * Returns the index of a token within the given token array.
 *
 * This method uses binary search using the token location.
 *
 * @param tokens
 * @param token
 */
function findTokenIndex(tokens: Token[], token: Token): number {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return -1;
  }
  return BSearch.eq(tokens, token, (a, b) => {
    if (a.loc.start.line === b.loc.start.line) {
      return a.loc.start.column - b.loc.start.column;
    } else {
      return a.loc.start.line - b.loc.start.line;
    }
  });
}

/**
 * Remove the indentation which a tag is printed with. If a line doesn't have
 * it, the text isn't formatted yet, and its indentation has a meaning, like in
 * a nested list or in code.
 */
function removeIndentation(text: string, indentation: string): string {
  const [firstLine, ...lines] = text.split("\n");

  if (lines.some((line) => line.trim() && !line.startsWith(indentation))) {
    return text;
  }

  return [
    firstLine,
    ...lines.map((line) => line.slice(indentation.length)),
  ].join("\n");
}

async function formatCode(
  result: string,
  beginningSpace: string,
  options: AllOptions,
): Promise<string> {
  const { printWidth, jsdocKeepUnParseAbleExampleIndent } = options;
  // The code isn't the file, `file.d.ts` would only allow declarations in it
  options = { ...options, filepath: undefined as any };

  try {
    let formattedExample = "";
    const examplePrintWith = printWidth - 4;

    // If example is a json
    if (result.trim().startsWith("{")) {
      formattedExample = await format(result || "", {
        ...options,
        parser: "json",
        printWidth: examplePrintWith,
      });
    } else {
      formattedExample = await format(result || "", {
        ...options,
        printWidth: examplePrintWith,
      });
    }

    result = formattedExample.replace(/(^|\n)/g, `\n${beginningSpace}`); // Add spaces to start of lines
  } catch (err) {
    result = `\n${result
      .split("\n")
      .map(
        (l) =>
          `${beginningSpace}${
            jsdocKeepUnParseAbleExampleIndent ? l : l.trim()
          }`,
      )
      .join("\n")}\n${beginningSpace}`;

    result = result.replace(/^\n[\s]+\n/g, "\n");
  }

  return result;
}

const BUILTIN_PLUGIN_NAMES = new Set([
  "acorn",
  "angular",
  "babel",
  "estree",
  "flow",
  "glimmer",
  "graphql",
  "html",
  "markdown",
  "meriyah",
  "postcss",
  "typescript",
  "yaml",
]);

const findPluginEntryByParser = (
  parserName: string,
  options: ParserOptions,
  originalParser?: Parser,
  maxIndex?: number,
  hook?: "preprocess" | "parse",
): { parser: Parser; index: number } | undefined => {
  const plugins = options.plugins ?? [];

  // Only consider plugins that appear *before* prettier-plugin-jsdoc (or before
  // maxIndex when unwinding a re-entrant plugin chain).
  // Plugins that appear after us typically wrap our parser; delegating to them
  // from our parse/preprocess hooks can create infinite recursion.
  const jsdocIndex = plugins.findIndex((plugin) => {
    return (
      typeof plugin === "object" &&
      plugin !== null &&
      !(plugin instanceof URL) &&
      ((plugin as any).name === "prettier-plugin-jsdoc" ||
        Boolean(
          (plugin as any).parsers && "jsdoc-parser" in (plugin as any).parsers,
        ))
    );
  });

  const endIndex =
    maxIndex !== undefined
      ? maxIndex
      : jsdocIndex === -1
        ? plugins.length
        : jsdocIndex;

  for (let i = endIndex - 1; i >= 0; i--) {
    const plugin = plugins[i];
    if (
      typeof plugin !== "object" ||
      plugin === null ||
      plugin instanceof URL
    ) {
      continue;
    }

    const pluginName = (plugin as any).name;
    if (
      pluginName === "prettier-plugin-jsdoc" ||
      (typeof pluginName === "string" && BUILTIN_PLUGIN_NAMES.has(pluginName))
    ) {
      continue;
    }

    const parsers = (plugin as any).parsers;
    if (
      !parsers ||
      "jsdoc-parser" in parsers ||
      !Object.prototype.hasOwnProperty.call(parsers, parserName)
    ) {
      continue;
    }

    const parser = parsers[parserName];
    if (
      typeof parser !== "object" ||
      parser === null ||
      (originalParser && parser === originalParser) ||
      (!pluginName && Object.getPrototypeOf(parsers) === null)
    ) {
      continue;
    }

    if (hook === "preprocess" && typeof parser.preprocess !== "function") {
      continue;
    }

    if (hook === "parse" && typeof parser.parse !== "function") {
      continue;
    }

    return { parser: parser as Parser, index: i };
  }

  return undefined;
};

const findPluginByParser = (
  parserName: string,
  options: ParserOptions,
  originalParser?: Parser,
) => {
  return findPluginEntryByParser(parserName, options, originalParser)?.parser;
};

const isDefaultTag = (tag: string): boolean => TAGS_DEFAULT.includes(tag);

export {
  convertToModernType,
  formatType,
  addStarsToTheBeginningOfTheLines,
  capitalizer,
  detectEndOfLine,
  findTokenIndex,
  formatCode,
  removeIndentation,
  findPluginByParser,
  findPluginEntryByParser,
  isDefaultTag,
};
