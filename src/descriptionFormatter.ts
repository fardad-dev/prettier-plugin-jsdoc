import { format, BuiltInParserName } from "prettier";
import { DESCRIPTION, EXAMPLE, TODO } from "./tags.js";
import { AllOptions } from "./types.js";
import { capitalizer, formatCode } from "./utils.js";
import { Blockquote, Root, Content, LinkReference, Text, List } from "mdast";
import { TAGS_PEV_FORMATE_DESCRIPTION } from "./roles.js";
import { Extension, Handle, fromMarkdown } from "mdast-util-from-markdown";

const TABLE = "2@^5!~#sdE!_TABLE";

/** Protect inline-code pipes in table rows so Prettier does not treat them as column separators. */
function maskPipesInInlineCode(line: string, placeholder: string): string {
  let result = "";
  let index = 0;

  while (index < line.length) {
    if (line[index] === "\\" && index + 1 < line.length) {
      result += line.slice(index, index + 2);
      index += 2;
      continue;
    }

    if (line[index] !== "`") {
      result += line[index];
      index += 1;
      continue;
    }

    let ticks = 1;
    while (line[index + ticks] === "`") ticks += 1;

    let searchFrom = index + ticks;
    let closeIndex = -1;
    while (searchFrom < line.length) {
      if (line[searchFrom] !== "`") {
        searchFrom += 1;
        continue;
      }
      let closingTicks = 1;
      while (line[searchFrom + closingTicks] === "`") closingTicks += 1;
      if (closingTicks === ticks) {
        closeIndex = searchFrom;
        break;
      }
      searchFrom += closingTicks;
    }

    if (closeIndex === -1) {
      result += line.slice(index, index + ticks);
      index += ticks;
      continue;
    }

    const delimiter = "`".repeat(ticks);
    const content = line.slice(index + ticks, closeIndex);
    result += delimiter + content.replace(/\|/g, placeholder) + delimiter;
    index = closeIndex + ticks;
  }

  return result;
}

function getPipePlaceholder(text: string): string {
  for (let codePoint = 0xe000; codePoint <= 0xf8ff; codePoint += 1) {
    const candidate = String.fromCodePoint(codePoint);
    if (!text.includes(candidate)) return candidate;
  }
  return "\uE000";
}

interface DescriptionEndLineParams {
  tag: string;
  isEndTag: boolean;
  linesAfterDescription: number;
}

/** Add the source of an escape or a character reference to the text node. */
const keepSource: Handle = function (token) {
  const { line, column, offset } = token.end;
  const text = this.stack.pop() as Text;
  text.value += this.sliceSerialize(token);
  text.position!.end = { line, column, offset };
};

/**
 * `\*` and `&lt;` are decoded by default. The text is printed as markdown
 * again, so decoding them would change what the description means.
 */
const keepEscapes: Extension = {
  exit: {
    characterEscapeValue() {},
    characterEscape: keepSource,
    characterReferenceValue() {},
    characterReference: keepSource,
    labelText(token) {
      const reference = this.stack[this.stack.length - 2] as LinkReference;
      reference.label = this.sliceSerialize(token);
    },
  },
};

const parserSynonyms = (lang: string): BuiltInParserName[] => {
  switch (lang) {
    case "js":
    case "javascript":
    case "jsx":
      return ["babel", "babel-flow", "vue"];
    case "ts":
    case "typescript":
    case "tsx":
      return ["typescript", "babel-ts", "angular"];
    case "json":
    case "css":
      return ["css"];
    case "less":
      return ["less"];
    case "scss":
      return ["scss"];
    case "html":
      return ["html"];
    case "yaml":
      return ["yaml"];
    default:
      return ["babel"];
  }
};

function descriptionEndLine({
  tag,
  isEndTag,
  linesAfterDescription,
}: DescriptionEndLineParams): string {
  if (isEndTag) {
    return "";
  }

  if (tag === DESCRIPTION) {
    return "\n".repeat(linesAfterDescription);
  }

  return [EXAMPLE, TODO].includes(tag) ? "\n" : "";
}

function formatTitle(title?: string | null): string {
  // Quotes which are already escaped stay as they are
  return title
    ? ` "${title.replace(/\\.|"/gs, (part) => (part === '"' ? '\\"' : part))}"`
    : "";
}

interface FormatOptions {
  tagStringLength?: number;
  beginningSpace: string;
}

/**
 * Trim, make single line with capitalized text. Insert dot if flag for it is
 * set to true and last character is a word character
 *
 * @private
 */
async function formatDescription(
  tag: string,
  text: string,
  options: AllOptions,
  formatOptions: FormatOptions,
): Promise<string> {
  if (!text) return text;

  const { printWidth } = options;
  const { tagStringLength = 0, beginningSpace } = formatOptions;

  /**
   * change list with dash to dot for example:
   * 1- a thing
   *
   * to
   *
   * 1. a thing
   */
  text = text.replace(/^(\d+)[-][\s|]+/g, "$1. "); // Start
  text = text.replace(/\n+(\s*\d+)[-][\s]+/g, "\n$1. ");

  const fencedCodeBlocks = text.matchAll(/(`{3,}|~{3,})[^`\n]*\n[\s\S]+?\1/gm);
  const indentedCodeBlocks = text.matchAll(
    /^\r?\n^(?:(?:(?:[ ]{4}|\t).*(?:\r?\n|$))+)/gm,
  );
  const allCodeBlocks = [...fencedCodeBlocks, ...indentedCodeBlocks];
  const tables: string[] = [];
  text = text.replace(
    /((\n|^)\|[\s\S]*?)((\n[^|])|$)/g,
    (code, _1, _2, _3, _, offs: number) => {
      // If this potential table is inside a code block, don't touch it
      for (const block of allCodeBlocks) {
        if (
          block.index !== undefined &&
          block.index <= offs + 1 &&
          offs + code.length + 1 <= block.index + block[0].length
        ) {
          return code;
        }
      }

      code = _3 ? code.slice(0, -1) : code;

      tables.push(code);
      return `\n\n${TABLE}\n\n${_3 ? _3.slice(1) : ""}`;
    },
  );

  if (
    options.jsdocCapitalizeDescription &&
    !TAGS_PEV_FORMATE_DESCRIPTION.includes(tag)
  ) {
    text = capitalizer(text);
  }

  text = `${tagStringLength ? `${"!".repeat(tagStringLength - 1)}?` : ""}${
    text.startsWith("```") ? "\n" : ""
  }${text}`;

  let tableIndex = 0;

  text = text.replace(
    new RegExp("\\n" + `[\u0020]{${beginningSpace.length}}`, "g"),
    "\n",
  );

  const rootAst = fromMarkdown(text, { mdastExtensions: [keepEscapes] });

  async function stringifyASTWithoutChildren(
    mdAst: Content | Root,
    intention: string,
    parent: Content | Root | null,
  ) {
    if (mdAst.type === "inlineCode") {
      return formatInlineCode(mdAst.value);
    }

    if (mdAst.type === "code") {
      let result = mdAst.value || "";
      let _intention = intention;

      if (result) {
        // Remove two space from lines, maybe added previous format
        if (mdAst.lang) {
          const supportParsers = parserSynonyms(mdAst.lang.toLowerCase());
          const parser = supportParsers?.includes(options.parser as any)
            ? options.parser
            : supportParsers?.[0] || mdAst.lang;

          result = await formatCode(result, intention, {
            ...options,
            parser,
            jsdocKeepUnParseAbleExampleIndent: true,
          });
        } else if (options.jsdocPreferCodeFences || false) {
          result = await formatCode(result, _intention, {
            ...options,
            jsdocKeepUnParseAbleExampleIndent: true,
          });
        } else {
          _intention = intention + " ".repeat(4);

          result = await formatCode(result, _intention, {
            ...options,
            jsdocKeepUnParseAbleExampleIndent: true,
          });
        }
      }
      const addFence = options.jsdocPreferCodeFences || !!mdAst.lang;
      result = addFence ? result : result.trimEnd();
      if (!result) return "";
      if (!addFence) return `\n${result}`;

      const info = [mdAst.lang, mdAst.meta].filter(Boolean).join(" ");
      const fence = getFence(result, info);
      return `\n\n${_intention}${fence}${info}${result}${fence}`;
    }

    if ((mdAst as Text).value === TABLE) {
      if (parent) {
        (parent as any).costumeType = TABLE;
      }

      if (tables.length > 0) {
        let result = tables?.[tableIndex] || "";
        tableIndex++;
        if (result) {
          const placeholder = getPipePlaceholder(result);
          const masked = result
            .split("\n")
            .map((line) => maskPipesInInlineCode(line, placeholder))
            .join("\n");
          result = (
            await format(masked, {
              ...options,
              parser: "markdown",
            })
          ).trim();
          result = result.split(placeholder).join("|");
        }
        return `${
          result
            ? `\n\n${intention}${result.split("\n").join(`\n${intention}`)}`
            : (mdAst as Text).value
        }`;
      }
    }

    if (mdAst.type === "break") {
      return `\\\n`;
    }

    return (mdAst as Text).value || "";
  }

  async function stringyfy(
    mdAst: Content | Root,
    intention: string,
    parent: Content | Root | null,
  ): Promise<string> {
    if (!Array.isArray((mdAst as Root).children)) {
      return stringifyASTWithoutChildren(mdAst, intention, parent);
    }

    return (
      await Promise.all(
        ((mdAst as Root).children as Content[]).map(async (ast, index) => {
          switch (ast.type) {
            case "listItem": {
              let _listCount = `\n${intention}- `;
              // .replace(/((?!(^))\n)/g, "\n" + _intention);
              if (typeof (mdAst as List).start === "number") {
                const count = index + (((mdAst as List).start as number) ?? 1);
                _listCount = `\n${intention}${count}. `;
              }

              // `_listCount` already starts with `intention`, count only the marker
              const markerWidth = _listCount.length - 1 - intention.length;
              const _intention = intention + " ".repeat(markerWidth);

              // Reserve the full first-line prefix width (`_intention.length`)
              // because `breakDescriptionToLines` measures `str` without the
              // prefix on the first iteration (it prepends `beginningSpace` only
              // after the loop and on continuation lines).
              const firstChild = (ast.children as Content[])[0];
              if (firstChild && firstChild.type === "paragraph") {
                (firstChild as any).firstLineOffset = _intention.length;
              }

              const result = (await stringyfy(ast, _intention, mdAst)).trim();

              // Keep the blank lines between items of a loose list
              const separator = (mdAst as List).spread && index > 0 ? "\n" : "";

              return `${separator}${_listCount}${result}`;
            }

            case "list": {
              let end = "";
              /**
               * Add empty line after list if that is end of description
               * issue: {@link https://github.com/hosseinmd/prettier-plugin-jsdoc/issues/98}
               */
              if (
                tag !== DESCRIPTION &&
                mdAst.type === "root" &&
                index === mdAst.children.length - 1
              ) {
                end = "\n";
              }
              // In a tight list item, a list right after the text needs no blank line
              const start =
                mdAst.type === "listItem" &&
                !mdAst.spread &&
                mdAst.children[index - 1]?.type === "paragraph"
                  ? ""
                  : "\n";
              return `${start}${await stringyfy(ast, intention, mdAst)}${end}`;
            }

            case "paragraph": {
              const paragraph = await stringyfy(ast, intention, parent);
              if ((ast as any).costumeType === TABLE) {
                return paragraph;
              }

              return `\n\n${paragraph
                /**
                 * Break by backslash\
                 * issue: https://github.com/hosseinmd/prettier-plugin-jsdoc/issues/102
                 */
                .split("\\\n")
                .map((_paragraph) => {
                  const links: string[] = [];
                  // Find jsdoc links and remove spaces
                  _paragraph = _paragraph.replace(
                    /{@(link|linkcode|linkplain)[\s](([^{}])*)}/g,
                    (_, tag: string, link: string) => {
                      links.push(link);

                      return `{@${tag}${"_".repeat(link.length)}}`;
                    },
                  );

                  // In balance mode, check if we should preserve original line breaks
                  // Helper: Apply capitalization to first character if needed
                  const applyCapitalization = (text: string): string => {
                    const shouldCapitalize =
                      options.jsdocCapitalizeDescription &&
                      !TAGS_PEV_FORMATE_DESCRIPTION.includes(tag);
                    return shouldCapitalize ? capitalizer(text) : text;
                  };

                  // Helper: Add trailing dot if needed
                  const applyTrailingDot = (text: string): string => {
                    return options.jsdocDescriptionWithDot
                      ? text.replace(/([\w\p{L}])$/u, "$1.")
                      : text;
                  };

                  // Helper: Format text with standard transformations
                  const applyStandardFormatting = (text: string): string => {
                    return applyTrailingDot(applyCapitalization(text));
                  };

                  // Helper: Join lines with proper indentation
                  const joinWithIndentation = (lines: string[]): string => {
                    const indentedLines = lines.map(
                      (line) => `${intention}${line}`,
                    );
                    return indentedLines.join("\n");
                  };

                  // Helper: Apply greedy wrapping
                  const applyGreedyWrapping = (text: string): string => {
                    const singleLine = text.replace(/\s+/g, " ");
                    const formatted = applyStandardFormatting(singleLine);
                    return breakDescriptionToLines(
                      formatted,
                      printWidth,
                      intention,
                      (ast as any).firstLineOffset || 0,
                    );
                  };

                  // Main logic: Determine wrapping strategy
                  const isBalanceMode =
                    options.jsdocLineWrappingStyle === "balance";
                  const lines = _paragraph
                    .split("\n")
                    .map((line) => line.trim())
                    .filter((line) => line.length > 0);

                  let result: string;

                  if (isBalanceMode && lines.length > 1) {
                    const allLinesFit = lines.every(
                      (line) => intention.length + line.length <= printWidth,
                    );

                    if (allLinesFit) {
                      // Preserve original line breaks
                      const formattedLines = lines.map((line, index) => {
                        const isFirstLine = index === 0;
                        const isLastLine = index === lines.length - 1;

                        let formatted = line;
                        if (isFirstLine) {
                          formatted = applyCapitalization(formatted);
                        }
                        if (isLastLine) {
                          formatted = applyTrailingDot(formatted);
                        }
                        return formatted;
                      });

                      result = joinWithIndentation(formattedLines);
                    } else {
                      // Fall back to greedy wrapping
                      result = applyGreedyWrapping(_paragraph);
                    }
                  } else {
                    // Default greedy wrapping mode
                    result = applyGreedyWrapping(_paragraph);
                  }

                  // Replace links
                  result = result.replace(
                    /{@(link|linkcode|linkplain)([_]+)}/g,
                    (original: string, tag: string, underline: string) => {
                      const link = links[0];

                      if (link.length === underline.length) {
                        links.shift();
                        return `{@${tag} ${link}}`;
                      }

                      return original;
                    },
                  );

                  return result;
                })
                .join("\\\n")}`;
            }

            case "strong": {
              return `**${await stringyfy(ast, intention, mdAst)}**`;
            }

            case "emphasis": {
              return `_${await stringyfy(ast, intention, mdAst)}_`;
            }

            case "heading": {
              return `\n\n${intention}${"#".repeat(
                ast.depth,
              )} ${await stringyfy(ast, intention, mdAst)}`;
            }

            case "thematicBreak": {
              const rule = text.slice(
                ast.position?.start.offset,
                ast.position?.end.offset,
              );
              return `\n\n${intention}${rule}`;
            }

            case "link": {
              return `[${await stringyfy(ast, intention, mdAst)}](${ast.url}${formatTitle(ast.title)})`;
            }

            case "image":
            case "imageReference": {
              return text.slice(
                ast.position?.start.offset,
                ast.position?.end.offset,
              );
            }

            case "linkReference": {
              return `[${await stringyfy(ast, intention, mdAst)}][${
                ast.label
              }]`;
            }
            case "definition": {
              return `\n\n[${ast.label}]: ${ast.url}${formatTitle(ast.title)}`;
            }

            case "html": {
              // Tags in a line of text are wrapped with the text
              if (!["root", "listItem", "blockquote"].includes(mdAst.type)) {
                break;
              }

              const previous = (mdAst as Root).children[index - 1]?.position;
              const isNextLine =
                previous?.end.line === ast.position!.start.line - 1;
              // Put back the lines which look like a table
              const html = ast.value
                .split(`\n\n${TABLE}\n\n`)
                .reduce((start, end) => start + tables[tableIndex++] + end);

              return `${isNextLine ? "\n" : "\n\n"}${intention}${html
                .split("\n")
                .join(`\n${intention}`)}`;
            }

            case "blockquote": {
              if (isAlert(ast, text)) {
                return `\n\n${text
                  .slice(ast.position?.start.offset, ast.position?.end.offset)
                  .split("\n")
                  .map((line) => `${intention}${line.trimStart()}`)
                  .join("\n")}`;
              }

              const paragraph = await stringyfy(ast, "", mdAst);
              return `\n\n> ${paragraph
                .trim()
                .replace(/(\n+)/g, `$1${intention}> `)}`;
            }
          }
          return stringyfy(ast, intention, mdAst);
        }),
      )
    ).join("");
  }

  let result = await stringyfy(rootAst, beginningSpace, null);

  result = result.replace(/^[\s\n]+/g, "");
  result = result.replace(/^([!]+\?)/g, "");

  return result;
}

/** Choose a backtick delimiter and padding that keep inline code intact. */
function formatInlineCode(value: string): string {
  const lengths = value.match(/`+/g)?.map((run) => run.length) ?? [];
  const ticks = "`".repeat(Math.max(0, ...lengths) + 1);
  const pad =
    value.startsWith("`") ||
    value.endsWith("`") ||
    (value.startsWith(" ") && value.endsWith(" ") && value.trim().length > 0)
      ? " "
      : "";

  return `${ticks}${pad}${value}${pad}${ticks}`;
}

/** The fence has to be longer than the ones in the code. */
function getFence(code: string, info: string): string {
  // The info after a fence of backticks can't contain backticks
  const [char, fences] = info.includes("`") ? ["~", /~+/g] : ["`", /`+/g];
  const lengths = code.match(fences)?.map((fence) => fence.length) ?? [];

  return char.repeat(Math.max(2, ...lengths) + 1);
}

function isAlert(quote: Blockquote, text: string): boolean {
  const start = quote.position?.start.offset ?? 0;
  const linePrefix = text.slice(text.lastIndexOf("\n", start - 1) + 1, start);
  const [firstBlock] = quote.children;
  const marker =
    firstBlock?.type === "paragraph" ? firstBlock.children[0] : undefined;

  return (
    !linePrefix.includes(">") &&
    marker?.type === "text" &&
    /^\[![a-z]+\]/i.test(marker.value)
  );
}

function breakDescriptionToLines(
  desContent: string,
  maxWidth: number,
  beginningSpace: string,
  firstLineOffset = 0,
): string {
  let str = desContent.trim();

  if (!str) {
    return str;
  }

  let result = "";
  let lineMaxWidth = maxWidth - firstLineOffset;
  while (str.length > lineMaxWidth) {
    let sliceIndex = str.lastIndexOf(
      " ",
      str.startsWith("\n") ? lineMaxWidth + 1 : lineMaxWidth,
    );
    /**
     * When a str is a long word lastIndexOf will gives 4 every time loop
     * running unlimited time
     */
    const minSlice = result ? beginningSpace.length : 0;
    if (sliceIndex <= minSlice) sliceIndex = str.indexOf(" ", minSlice + 1);

    if (sliceIndex === -1) sliceIndex = str.length;

    result += str.substring(0, sliceIndex);
    str = str.substring(sliceIndex + 1);
    if (str) {
      str = `${beginningSpace}${str}`;
      str = `\n${str}`;
    }
    lineMaxWidth = maxWidth;
  }

  result += str;

  return `${beginningSpace}${result}`;
}

export { descriptionEndLine, FormatOptions, formatDescription };
