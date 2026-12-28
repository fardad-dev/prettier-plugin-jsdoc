import { parse, Spec, Block, tokenizers } from "comment-parser";
import { fromMarkdown } from "mdast-util-from-markdown";
import {
  addStarsToTheBeginningOfTheLines,
  convertToModernType,
  formatType,
  detectEndOfLine,
  findPluginByParser,
  isDefaultTag,
} from "./utils.js";
import { DESCRIPTION, PARAM, RETURNS, EXAMPLE, IMPORT } from "./tags.js";
import {
  TAGS_DESCRIPTION_NEEDED,
  TAGS_GROUP_HEAD,
  TAGS_GROUP_CONDITION,
  TAGS_NAMELESS,
  TAGS_ORDER,
  TAGS_SYNONYMS,
  TAGS_TYPE_AND_NAME,
  TAGS_TYPE_NEEDED,
  TAGS_TYPELESS,
  TAGS_VERTICALLY_ALIGN_ABLE,
} from "./roles.js";
import { AST, AllOptions, PrettierComment } from "./types.js";
import { stringify } from "./stringify.js";
import { Parser } from "prettier";
import { SPACE_TAG_DATA } from "./tags.js";

const {
  name: nameTokenizer,
  tag: tagTokenizer,
  type: typeTokenizer,
  description: descriptionTokenizer,
} = tokenizers;

type JsdocParser = (
  text: string,
  parsersOrOptions: Parameters<Parser["parse"]>[1],
  maybeOptions?: AllOptions,
) => ReturnType<Parser["parse"]>;

/** @link https://prettier.io/docs/en/api.html#custom-parser-api} */
export const getParser = (
  originalParse: Parser["parse"],
  parserName: string,
): JsdocParser =>
  async function jsdocParser(
    text: string,
    parsersOrOptions: Parameters<Parser["parse"]>[1],
    maybeOptions?: AllOptions,
  ): Promise<AST> {
    let options = (maybeOptions ?? parsersOrOptions) as AllOptions;
    const prettierParse =
      findPluginByParser(parserName, options)?.parse || originalParse;

    const ast = (await prettierParse(text, options)) as AST;

    options = {
      ...options,
      printWidth: options.jsdocPrintWidth ?? options.printWidth,
      jsdocEmptyCommentStrategy: options.jsdocEmptyCommentStrategy ?? "remove",
    };

    const eol =
      options.endOfLine === "auto" ? detectEndOfLine(text) : options.endOfLine;
    options = { ...options, endOfLine: "lf" };

    // Ensure comments array exists (some plugins might not provide it)
    if (!ast.comments) {
      ast.comments = [];
    }

    await Promise.all(
      ast.comments.map(async (comment) => {
        if (
          !isBlockComment(comment) ||
          hasMergeConflictMarkers(comment.value)
        ) {
          return;
        }

        const paramsOrder = getParamsOrders(text, comment);
        const originalValue = comment.value;

        /** Issue: https://github.com/hosseinmd/prettier-plugin-jsdoc/issues/18 */
        comment.value = comment.value.replace(/^([*]+)/g, "*");
        // Create the full comment string with line ends normalized to \n
        // This means that all following code can assume \n and should only use
        // \n.
        const commentString = addMissingSpaceBeforeType(
          `/*${comment.value.replace(/\r\n?/g, "\n")}*/`,
        );

        /**
         * Check if this comment block is a JSDoc. Based on:
         * https://github.com/jsdoc/jsdoc/blob/master/packages/jsdoc/plugins/commentsOnly.js
         */
        if (!/^\/\*\*[\s\S]+?\*\/$/.test(commentString)) return;

        const parsed = parse(commentString, {
          spacing: "preserve",
          tokenizers: [
            tagTokenizer(),
            typeAndNameTokenizer,
            descriptionTokenizer("preserve"),
          ],
        })[0];

        comment.value = "";

        if (!parsed) {
          // Error on commentParser
          return;
        }

        mergeDecoratorsIntoExamples(parsed);
        normalizeTags(parsed);
        convertCommentDescToDescTag(parsed);

        const commentContentPrintWidth = getIndentationWidth(
          comment,
          text,
          options,
          ast,
        );

        let maxTagTitleLength = 0;
        let maxTagTypeLength = 0;
        let maxTagNameLength = 0;

        let tags = parsed.tags
          // Prepare tags data
          .map(({ type, optional, ...rest }) => {
            if (type) {
              /**
               * Convert optional to standard
               * https://jsdoc.app/tags-type.html#:~:text=Optional%20parameter
               */
              type = type.replace(/[=]$/, () => {
                optional = true;
                return "";
              });

              type = convertToModernType(type);
            }

            return {
              ...rest,
              type,
              optional,
            } as Spec;
          });

        // Group tags
        tags = sortTags(tags, paramsOrder, {
          ...options,
          printWidth: commentContentPrintWidth,
        });

        if (options.jsdocSeparateReturnsFromParam) {
          tags = tags.flatMap((tag, index) => {
            if (tag.tag === RETURNS && tags[index - 1]?.tag === PARAM) {
              return [SPACE_TAG_DATA, tag];
            }

            return [tag];
          });
        }
        if (options.jsdocAddDefaultToDescription) {
          tags = tags.map(addDefaultValueToDescription);
        }

        tags = await Promise.all(
          tags
            .map(assignOptionalAndDefaultToName)
            .map(async ({ type, ...rest }) => {
              if (type) {
                type = await formatType(type, {
                  ...options,
                  printWidth: commentContentPrintWidth,
                });
              }

              return {
                ...rest,
                type,
              } as Spec;
            }),
        ).then((formattedTags) =>
          formattedTags.map(({ type, name, description, tag, ...rest }) => {
            const isVerticallyAlignAbleTags =
              TAGS_VERTICALLY_ALIGN_ABLE.includes(tag);

            if (isVerticallyAlignAbleTags) {
              maxTagTitleLength = Math.max(maxTagTitleLength, tag.length);
              maxTagTypeLength = Math.max(maxTagTypeLength, type.length);
              maxTagNameLength = Math.max(maxTagNameLength, name.length);
            }

            return {
              type,
              name,
              description,
              tag,
              ...rest,
            };
          }),
        );

        if (options.jsdocSeparateTagGroups) {
          tags = tags.flatMap((tag, index) => {
            const prevTag = tags[index - 1];
            if (
              prevTag &&
              prevTag.tag !== DESCRIPTION &&
              prevTag.tag !== EXAMPLE &&
              prevTag.tag !== SPACE_TAG_DATA.tag &&
              tag.tag !== SPACE_TAG_DATA.tag &&
              prevTag.tag !== tag.tag
            ) {
              return [SPACE_TAG_DATA, tag];
            }

            return [tag];
          });
        }

        const filteredTags = tags.filter(({ description, tag }) => {
          if (!description && TAGS_DESCRIPTION_NEEDED.includes(tag)) {
            return false;
          }
          return true;
        });

        // Create final jsDoc string
        for (const [tagIndex, tagData] of filteredTags.entries()) {
          const formattedTag = await stringify(
            tagData,
            tagIndex,
            filteredTags,
            { ...options, printWidth: commentContentPrintWidth },
            maxTagTitleLength,
            maxTagTypeLength,
            maxTagNameLength,
          );
          comment.value += formattedTag;
        }

        comment.value = comment.value
          .trimEnd()
          // A `*/` in the formatted text would end the comment early
          .replace(/\*\//g, "*\\/");

        if (comment.value) {
          comment.value = addStarsToTheBeginningOfTheLines(
            originalValue,
            comment.value,
            options,
          );
        }

        if (eol === "cr") {
          comment.value = comment.value.replace(/\n/g, "\r");
        } else if (eol === "crlf") {
          comment.value = comment.value.replace(/\n/g, "\r\n");
        }
      }),
    );

    if (options.jsdocEmptyCommentStrategy === "remove") {
      ast.comments = ast.comments.filter(
        (comment) => !(isBlockComment(comment) && !comment.value),
      );
    }

    return ast;
  };

function sortTags(
  tags: Spec[],
  paramsOrder: string[] | undefined,
  options: AllOptions,
): Spec[] {
  let canGroupNextTags = false;
  let shouldSortAgain = false;
  const importDetailsBySource: { [tag: string]: ImportDetails[] } = {};

  const tagGroups = tags.reduce<Spec[][]>((tagGroups, cur) => {
    if (
      tagGroups.length === 0 ||
      (TAGS_GROUP_HEAD.includes(cur.tag) && canGroupNextTags)
    ) {
      canGroupNextTags = false;
      tagGroups.push([]);
    }

    if (TAGS_GROUP_CONDITION.includes(cur.tag)) {
      canGroupNextTags = true;
    }

    if (options.jsdocFormatImports && cur.tag === IMPORT) {
      const importDetails = getImportDetails(cur);
      if (importDetails) {
        // a namespace or attributes only belong to their own tag
        if (
          options.jsdocMergeImports &&
          !importDetails.namespaceImport &&
          !importDetails.attributes
        ) {
          const existingImport = importDetailsBySource[importDetails.src];
          if (existingImport) {
            importDetailsBySource[importDetails.src].push(importDetails);
            // do not add duplicate import tags to tagGroups
            return tagGroups;
          }
          importDetailsBySource[importDetails.src] = [importDetails];
        } else {
          writeImportDetailsToSpec(importDetails, options);
        }
      }
    }

    tagGroups[tagGroups.length - 1].push(cur);

    return tagGroups;
  }, []);

  // Merge the import details for a given src into a printable tag description
  if (options.jsdocFormatImports && options.jsdocMergeImports) {
    Object.keys(importDetailsBySource).forEach((src) => {
      const importDetails = importDetailsBySource[src];
      // the first spec is the only one added to tagGroups
      const firstImpSpec = importDetails[0].spec;
      const { defaultImport, namedImports } = importDetails.reduce(
        (prev, curr) => {
          prev.namedImports.push(...curr.namedImports);
          // NB: the last default import encountered will be the one used
          if (curr.defaultImport) prev.defaultImport = curr.defaultImport;
          return prev;
        },
        { namedImports: [], defaultImport: undefined } as Pick<
          ImportDetails,
          "defaultImport" | "namedImports"
        >,
      );

      writeImportDetailsToSpec(
        { src, defaultImport, namedImports, spec: firstImpSpec },
        options,
      );
    });
  }

  tags = tagGroups.flatMap((tagGroup, index, array) => {
    // sort tags within groups
    tagGroup.sort((a, b) => {
      if (
        paramsOrder &&
        paramsOrder.length > 1 &&
        a.tag === PARAM &&
        b.tag === PARAM
      ) {
        const aIndex = paramsOrder.indexOf(a.name);
        const bIndex = paramsOrder.indexOf(b.name);
        if (aIndex > -1 && bIndex > -1) {
          //sort params
          return aIndex - bIndex;
        }
        return 0;
      }

      // sorts imports by source and places third party modes at the top
      if (options.jsdocFormatImports && a.tag === IMPORT && b.tag === IMPORT) {
        const aSrc = getImportSource(a);
        const bSrc = getImportSource(b);
        const aVal = aSrc.startsWith(".") ? 1 : 0;
        const bVal = bSrc.startsWith(".") ? 1 : 0;
        if (aVal === bVal) return aSrc.localeCompare(bSrc);
        return aVal - bVal;
      }

      return (
        getTagOrderWeight(a.tag, options) - getTagOrderWeight(b.tag, options)
      );
    });

    // add an empty line between groups
    if (array.length - 1 !== index) {
      tagGroup.push(SPACE_TAG_DATA);
    }

    if (
      index > 0 &&
      tagGroup[0]?.tag &&
      !TAGS_GROUP_HEAD.includes(tagGroup[0].tag)
    ) {
      shouldSortAgain = true;
    }

    return tagGroup;
  });

  return shouldSortAgain ? sortTags(tags, paramsOrder, options) : tags;
}

/**
 * Control order of tags by weights. Smaller value brings tag higher.
 */
function getTagOrderWeight(tag: string, options: AllOptions): number {
  if (tag === DESCRIPTION && !options.jsdocDescriptionTag) {
    return -1;
  }
  let index;

  if (options.jsdocTagsOrder?.[tag] !== undefined) {
    index = options.jsdocTagsOrder[tag];
  } else {
    index = TAGS_ORDER[tag as keyof typeof TAGS_ORDER];
  }

  return index === undefined ? TAGS_ORDER.other : index;
}

function isBlockComment(comment: PrettierComment): boolean {
  return comment.type === "CommentBlock" || comment.type === "Block";
}

const MERGE_CONFLICT_START = /^<{7}(?:\s|$)/;
const MERGE_CONFLICT_SEPARATOR = /^={7}$/;
const MERGE_CONFLICT_END = /^>{7}(?:\s|$)/;

function hasMergeConflictMarkers(commentValue: string): boolean {
  const lines = commentValue.split(/\r\n?|\n/).map((line) =>
    line
      .trimStart()
      .replace(/^\*\s?/, "")
      .trimEnd(),
  );

  const startIndex = lines.findIndex((line) => MERGE_CONFLICT_START.test(line));
  if (startIndex === -1) return false;

  const separatorIndex = lines.findIndex(
    (line, index) => index > startIndex && MERGE_CONFLICT_SEPARATOR.test(line),
  );
  if (separatorIndex === -1) return false;

  return lines.some(
    (line, index) => index > separatorIndex && MERGE_CONFLICT_END.test(line),
  );
}

/**
 * Comments are wrapped during parsing, before Prettier re-indents the code.
 * Estimate the indentation of the printed comment from the AST so misindented
 * input is wrapped for the column Prettier will actually use (and formatting
 * is idempotent).
 */
const INDENTED_NODE_TYPES = new Set([
  "BlockStatement",
  "ClassBody",
  "ObjectExpression",
  "ArrayExpression",
  "TSInterfaceBody",
  "TSEnumBody",
  "TSTypeLiteral",
  "SwitchStatement",
  "SwitchCase",
]);

// Prettier hugs these call arguments on the call's line, so the call itself
// does not add an indentation level for content inside them.
const SELF_INDENTING_ARGUMENT_TYPES = new Set([
  "FunctionExpression",
  "ArrowFunctionExpression",
  "ObjectExpression",
  "ArrayExpression",
  "ClassExpression",
]);

function getIndentationWidth(
  comment: PrettierComment,
  text: string,
  options: AllOptions,
  ast?: AST,
): number {
  let indentation: number | undefined;
  if (ast) {
    const commentStart = comment.start ?? comment.range?.[0];
    if (commentStart !== undefined) {
      indentation =
        getAstIndentationLevel(ast, commentStart) * options.tabWidth;
    }
  }

  if (indentation === undefined) {
    const line = text.split(/\r\n?|\n/g)[comment.loc.start.line - 1];

    let spaces = 0;
    let tabs = 0;
    for (let i = comment.loc.start.column - 1; i >= 0; i--) {
      const c = line[i];
      if (c === " ") {
        spaces++;
      } else if (c === "\t") {
        tabs++;
      } else {
        break;
      }
    }
    indentation = spaces + tabs * options.tabWidth;
  }

  return options.printWidth - indentation - " * ".length;
}

type AstNode = {
  type?: unknown;
  start?: unknown;
  end?: unknown;
  range?: unknown;
  [key: string]: unknown;
};

type AstStep = {
  node: AstNode;
  childKey?: string;
  childType?: string;
};

function containsOffset(node: unknown, offset: number): node is AstNode {
  if (!node || typeof node !== "object") return false;
  const { start, end, range } = node as AstNode;
  const [nodeStart, nodeEnd] =
    typeof start === "number" && typeof end === "number"
      ? [start, end]
      : Array.isArray(range) && range.length >= 2
        ? range
        : [];
  return (
    typeof nodeStart === "number" &&
    typeof nodeEnd === "number" &&
    nodeStart <= offset &&
    offset <= nodeEnd
  );
}

function getAstIndentationLevel(ast: unknown, offset: number): number {
  const steps: AstStep[] = [];
  let current: unknown = ast;
  const skippedKeys = new Set([
    "loc",
    "range",
    "comments",
    "tokens",
    "errors",
    "parent",
    "type",
    "start",
    "end",
  ]);

  while (current && typeof current === "object") {
    if (Array.isArray(current)) {
      current = current.find((item) => containsOffset(item, offset));
      continue;
    }

    const node = current as AstNode;
    if (!containsOffset(node, offset)) break;

    const step: AstStep = { node };
    steps.push(step);

    let next: unknown;
    let nextKey: string | undefined;
    for (const [key, value] of Object.entries(node)) {
      if (skippedKeys.has(key) || !value || typeof value !== "object") {
        continue;
      }
      if (Array.isArray(value)) {
        const child = value.find((item) => containsOffset(item, offset));
        if (child) {
          next = child;
          nextKey = key;
          break;
        }
      } else if (containsOffset(value, offset)) {
        next = value;
        nextKey = key;
        break;
      }
    }

    if (!next) break;
    step.childKey = nextKey;
    step.childType = (next as AstNode).type as string | undefined;
    current = next;
  }

  let level = 0;
  for (const { node, childKey, childType } of steps) {
    if (typeof node.type !== "string") continue;

    if (INDENTED_NODE_TYPES.has(node.type)) {
      level++;
    } else if (node.type === "CallExpression" || node.type === "NewExpression") {
      if (
        childKey === "arguments" &&
        (!childType || !SELF_INDENTING_ARGUMENT_TYPES.has(childType))
      ) {
        level++;
      }
    }
  }

  return level;
}
const TAGS_ORDER_ENTRIES = Object.entries(TAGS_ORDER);

/** Adjust the casing of a tag title and resolve synonyms. */
function normalizeTagTitle(tag: string): string {
  tag = tag.trim();
  const lower = tag.toLowerCase();
  const tagIndex = TAGS_ORDER_ENTRIES.findIndex(
    ([key]) => key.toLowerCase() === lower,
  );
  if (tagIndex >= 0) {
    return TAGS_ORDER_ENTRIES[tagIndex][0];
  }
  return lower in TAGS_SYNONYMS
    ? TAGS_SYNONYMS[lower as keyof typeof TAGS_SYNONYMS]
    : tag;
}

/** `comment-parser` doesn't see a tag in `@type{import("a/b")}`. */
function addMissingSpaceBeforeType(comment: string): string {
  return comment.replace(
    /^([ \t]*(?:(?:\/\*)?\*[ \t]*)?@[^\s{}/]+)(?={\S*}(?:\s|\*\/))/gm,
    "$1 ",
  );
}

/**
 * Split the type and the name from the text of a tag. Everything which is not a
 * type or a name stays in the description as it is written.
 */
function typeAndNameTokenizer(spec: Spec): Spec {
  const tag = normalizeTagTitle(spec.tag);

  // Only the type of these tags may be on the next line
  if (
    !TAGS_TYPE_NEEDED.includes(tag) &&
    !spec.source[0].tokens.description.trim()
  ) {
    return spec;
  }

  if (!TAGS_TYPELESS.includes(tag) && !isDefaultTag(tag)) {
    spec = typeTokenizer("preserve")(spec);
  }

  if (!TAGS_NAMELESS.includes(tag) && !spec.problems.length) {
    const { type } = spec;
    // If there is a type, `comment-parser` also looks for the name on the next
    // lines, but most tags have their description there
    if (!TAGS_TYPE_AND_NAME.includes(tag)) spec.type = "";
    spec = nameTokenizer()(spec);
    spec.type = type;

    if (spec.problems.length) {
      // `[name=]` is not valid, but it's still the name
      const { tokens } = spec.source.find((line) =>
        line.tokens.description.trim(),
      )!;
      const match = /^((?:\[.*?\]|[^\s[])\S*)(\s*)(.*)/.exec(
        tokens.description,
      );
      if (match) {
        [, tokens.name, tokens.postName, tokens.description] = match;
        spec.name = tokens.name;
      }
    }
  }

  // Without this, `comment-parser` drops all the text if it can't read a part
  return { ...spec, problems: [] };
}

/**
 * `comment-parser` starts a new tag at every line which begins with `@`. Add the
 * decorators of an example back to the example they were cut from.
 */
function mergeDecoratorsIntoExamples(parsed: Block): void {
  parsed.tags = parsed.tags.reduce<Spec[]>((tags, tag) => {
    const previous = tags[tags.length - 1];

    if (previous && isExample(previous) && isDecorator(tag, previous)) {
      const code = tag.source.map(({ tokens }) =>
        [
          tokens.delimiter ? tokens.postDelimiter.slice(1) : tokens.start,
          tokens.tag,
          tokens.postTag,
          tokens.type,
          tokens.postType,
          tokens.name,
          tokens.postName,
          tokens.description,
        ].join(""),
      );
      previous.description += `\n${code.join("\n")}`;
    } else {
      tags.push(tag);
    }

    return tags;
  }, []);
}

function isExample({ tag }: Spec): boolean {
  const lower = tag.toLowerCase();
  return lower === EXAMPLE || lower === "examples";
}

/**
 * A decorator is either called or indented deeper than the example tag. The
 * names are case-sensitive, `@Param()` is a decorator and `@param` is a tag.
 */
function isDecorator({ tag, source }: Spec, example: Spec): boolean {
  const [name] = /^[\w$.]*/.exec(tag)!;
  if (!name || name in TAGS_ORDER || name in TAGS_SYNONYMS) return false;
  if (tag[name.length] === "(") return true;

  const { tokens } = source[0];
  const { tokens: exampleTokens } = example.source[0];

  return tokens.delimiter && exampleTokens.delimiter
    ? tokens.postDelimiter.length > exampleTokens.postDelimiter.length
    : !tokens.delimiter &&
        !exampleTokens.delimiter &&
        tokens.start.length > exampleTokens.start.length;
}

/**
 * This will adjust the casing of tag titles, resolve synonyms, fix
 * incorrectly parsed tags, correct incorrectly assigned names and types, and
 * trim spaces.
 *
 * @param parsed
 */
function normalizeTags(parsed: Block): void {
  parsed.tags = parsed.tags.map(
    ({
      tag,
      type,
      name,
      description,
      default: _default,
      optional,
      source,
      ...rest
    }) => {
      tag = tag || "";
      type = type || "";
      name = name || "";
      description = description || "";
      _default = _default?.trim();

      tag = normalizeTagTitle(tag);
      type = type.trim();
      name = name.trim();

      return {
        tag,
        type,
        name,
        description,
        default: _default,
        optional,
        source,
        ...rest,
      };
    },
  );
}

/**
 * This will merge the comment description and all `@description` tags into one
 * `@description` tag.
 *
 * @param parsed
 */
function convertCommentDescToDescTag(parsed: Block): void {
  let description = parsed.description || "";
  parsed.description = "";

  parsed.tags = parsed.tags.filter(({ description: _description, tag }) => {
    if (tag.toLowerCase() === DESCRIPTION) {
      if (_description.trim()) {
        description += "\n\n" + _description;
      }
      return false;
    } else {
      return true;
    }
  });

  if (description) {
    parsed.tags.unshift({
      tag: DESCRIPTION,
      description,
      name: undefined as any,
      type: undefined as any,
      source: [],
      optional: false,
      problems: [],
    });
  }
}

/**
 * This is for find params of function name in code as strings of array. Since
 * tokens are not available in newer Prettier versions, we'll parse the text
 * directly.
 */
function getParamsOrders(
  text: string,
  comment: PrettierComment,
): string[] | undefined {
  try {
    // Not every parser adds `loc` to the comments
    const commentEnd = comment.end ?? comment.range?.[1];
    if (commentEnd === undefined) return undefined;

    const textAfterComment = text.slice(commentEnd);

    const functionMatch = textAfterComment.match(
      /^\s*function\s+\w*\s*\(([^)]*)\)/,
    );
    if (functionMatch) {
      const paramsString = functionMatch[1];
      const params = paramsString
        .split(",")
        .map((param) => {
          const trimmed = param.trim();
          const colonIndex = trimmed.indexOf(":");
          const paramName =
            colonIndex > -1 ? trimmed.slice(0, colonIndex) : trimmed;
          return paramName.split(/\s+/)[0].replace(/[{}[\]]/g, "");
        })
        .filter((param) => param && param !== "...");

      return params;
    }

    const arrowMatch = textAfterComment.match(
      /^\s*(?:const|let|var)\s+\w+\s*=\s*\(([^)]*)\)\s*=>/,
    );
    if (arrowMatch) {
      const paramsString = arrowMatch[1];
      const params = paramsString
        .split(",")
        .map((param) => {
          const trimmed = param.trim();
          const colonIndex = trimmed.indexOf(":");
          const paramName =
            colonIndex > -1 ? trimmed.slice(0, colonIndex) : trimmed;
          return paramName.split(/\s+/)[0].replace(/[{}[\]]/g, "");
        })
        .filter((param) => param && param !== "...");

      return params;
    }

    const methodMatch = textAfterComment.match(/^\s*(\w+)\s*\(([^)]*)\)/);
    if (methodMatch) {
      const paramsString = methodMatch[2];
      const params = paramsString
        .split(",")
        .map((param) => {
          const trimmed = param.trim();
          const colonIndex = trimmed.indexOf(":");
          const paramName =
            colonIndex > -1 ? trimmed.slice(0, colonIndex) : trimmed;
          return paramName.split(/\s+/)[0].replace(/[{}[\]]/g, "");
        })
        .filter((param) => param && param !== "...");

      return params;
    }

    return undefined;
  } catch (error) {
    return undefined;
  }
}

/**
 * If the given tag has a default value, then this will add a note to the
 * description with that default value. This is done because TypeScript does
 * not display the documented JSDoc default value (e.g. `@param [name="John"]`).
 *
 * If the description already contains such a note, it will be updated.
 */
function addDefaultValueToDescription(tag: Spec): Spec {
  if (tag.optional && tag.default) {
    let { description } = tag;

    // A long default may wrap onto several lines, but not past a blank line.
    const oldNote = /(?:\s*Default\s+is\s+`(?:[^`\n]|\n(?![ \t]*\n))*`\.?)+/g;

    // Untagged fences can become indented code (two spaces for the tag,
    // four for the code). Only remove notes from the prose around examples.
    let prefix = "";
    let offset = 0;
    if (/\n(?:[ \t]*(?:`{3,}|~{3,})| {6})/.test(description)) {
      for (const block of fromMarkdown(description).children) {
        if (block.type !== "code") continue;
        const { start, end } = block.position!;
        prefix += description.slice(offset, start.offset).replace(oldNote, "");
        prefix += description.slice(start.offset, end.offset);
        offset = end.offset!;
      }
    }
    description = description.slice(offset).replace(oldNote, "");
    // the space before `*/` is kept in the description; it must not count as
    // "needs a `.`" below, or every format adds another one
    description = description.replace(/[ \t]+$/, "");

    // add a `.` at the end of previous sentences
    if (description && !/[.\n]$/.test(description)) {
      description += ".";
    }

    const separator = prefix && !description.trim() ? "\n\n" : " ";
    description += `${separator}Default is \`${tag.default}\``;

    return {
      ...tag,
      description: prefix ? prefix + description : description.trim(),
    };
  } else {
    return tag;
  }
}

/**
 * This will combine the `name`, `optional`, and `default` properties into name
 * setting the other two to `false` and `undefined` respectively.
 */
function assignOptionalAndDefaultToName({
  name,
  optional,
  default: default_,
  tag,
  type,
  source,
  description,
  ...rest
}: Spec): Spec {
  if (isDefaultTag(tag)) {
    const usefulSourceLine =
      source.find((x) => x.source.includes(`@${tag}`))?.source || "";

    const tagMatch = usefulSourceLine.match(
      /@default(Value)? (\[.*]|{.*}|\(.*\)|'.*'|".*"|`.*`| \w+)( ((?!\*\/).+))?/,
    );
    const tagValue = tagMatch?.[2] || "";
    const tagDescription = tagMatch?.[4] || "";

    if (tagMatch) {
      type = tagValue;
      name = "";
      description = tagDescription;
    }
  } else if (optional) {
    if (name) {
      // Figure out if tag type have default value
      if (default_) {
        name = `[${name}=${default_}]`;
      } else {
        name = `[${name}]`;
      }
    } else {
      type = `${type} | undefined`;
    }
  } else if (name) {
    // `X=1` and `"X"` are kept as they are written
    name = source.find(({ tokens }) => tokens.name)?.tokens.name || name;
  }

  return {
    ...rest,
    tag,
    name,
    description,
    optional,
    type,
    source,
    default: default_,
  };
}

type ImportDetails = {
  /** the spec associated with this import tag */
  spec: Spec;
  /** the source of the module that types were imported from */
  src: string;
  defaultImport?: string;
  /** the name of the namespace (EX: "* as B" is "B") */
  namespaceImport?: string;
  /** EX: `with { "resolution-mode": "import" }` */
  attributes?: string;
  /** the types that were imported */
  namedImports: {
    name: string;
    /** the alias assigned to the type (EX: alias of "B as B0" is "B0") */
    alias?: string;
  }[];
};

/**
 * Writes the import details given to the description field of the spec
 */
function writeImportDetailsToSpec(
  importDetails: ImportDetails,
  options: AllOptions,
) {
  const {
    defaultImport,
    namespaceImport,
    namedImports,
    src,
    attributes,
    spec,
  } = importDetails;

  // sort the import details
  namedImports.sort((a, b) =>
    (a.alias ?? a.name).localeCompare(b.alias ?? b.name),
  );

  const getDescription = (makeMultiLine: boolean) => {
    const importClauses = [];
    if (defaultImport) importClauses.push(defaultImport);
    if (namespaceImport) importClauses.push(`* as ${namespaceImport}`);
    if (namedImports.length > 0) {
      const typeString = namedImports
        .map((t) => {
          const val = t.alias ? `${t.name} as ${t.alias}` : `${t.name}`;
          return makeMultiLine ? `  ${val}` : val;
        })
        .join(makeMultiLine ? ",\n" : ", ");
      const namedImportClause = makeMultiLine
        ? `{\n${typeString}\n}`
        : options.jsdocNamedImportPadding
          ? `{ ${typeString} }`
          : `{${typeString}}`;
      importClauses.push(namedImportClause);
    }
    const quote = options.singleQuote ? "'" : '"';
    const description = `${importClauses.join(", ")} from ${quote}${src}${quote}`;
    return attributes ? `${description} ${attributes}` : description;
  };

  // write the merged import details to the spec description
  spec.description = getDescription(false);
  const tagLength =
    `@${IMPORT}`.length + options.jsdocSpaces + spec.description.length;

  if (
    namedImports.length > 1 &&
    (options.jsdocNamedImportLineSplitting || tagLength > options.printWidth)
  ) {
    spec.description = getDescription(true);
  }
}

/** The src of any import tag, also of the ones which are kept as written */
function getImportSource({ description }: Spec): string {
  return description.match(/from\s*["']([^"'\n]+)["']/)?.[1] ?? description;
}

/**
 * Extracts the imports and the src associated with a given import tag. Returns
 * null when a part of the tag isn't understood, so that it's kept as written.
 */
function getImportDetails(spec: Spec): ImportDetails | null {
  // step 1: capture the import clause, src and attributes
  const match = spec.description.match(
    /^(.*?)\sfrom\s*["']([^"'\n]+)["']\s*(with\s*\{[^{}]*\})?\s*;?\s*$/s,
  );
  if (!match) return null;
  const [, clause, src, attributes] = match;

  // step 2: get the default import and the namespace or named imports
  const clauseMatch = clause.match(
    /^\s*(?:([^\s,{}*"']+)\s*(?:,\s*(?=[*{])|$))?(?:\*\s*as\s+([^\s,{}*"']+)|\{([^{}]*)\})?\s*$/,
  );
  if (!clauseMatch) return null;
  const [, defaultImport, namespaceImport, namedImportsClause = ""] =
    clauseMatch;

  // step 3: get all named imports from the named import section
  const namedImports = [];
  for (const namedImport of namedImportsClause.split(",")) {
    if (!namedImport.trim()) continue;

    const nameMatch = namedImport.match(
      /^\s*([^\s"']+)(?:\s+as\s+([^\s"']+))?\s*$/,
    );
    if (!nameMatch) return null;

    namedImports.push({ name: nameMatch[1], alias: nameMatch[2] });
  }

  if (!defaultImport && !namespaceImport && namedImports.length === 0) {
    return null;
  }

  return {
    spec,
    src,
    namedImports,
    defaultImport,
    namespaceImport,
    attributes: attributes?.replace(/\s+/g, " "),
  };
}
