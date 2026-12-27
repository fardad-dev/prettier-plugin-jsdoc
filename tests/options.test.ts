import { readFileSync } from "fs";
import ts from "typescript";
import { options } from "../dist/index.js";

// Editors show the comments of the declaration files for the `Options` type
test("Every option is documented in the declaration files", () => {
  const file = "dist/types.d.ts";
  const { statements } = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const { members } = statements
    .filter(ts.isInterfaceDeclaration)
    .find(({ name }) => name.text === "JsdocOptions")!;

  const documented = members.map((member) => {
    const [doc] = ts.getJSDocCommentsAndTags(member) as ts.JSDoc[];
    const tags = (doc?.tags ?? []).map(({ tagName, comment }) => [
      tagName.text,
      ts.getTextOfJSDocComment(comment),
    ]);
    const {
      deprecated,
      default: defaultValue,
      ...otherTags
    } = Object.fromEntries(tags);

    return [
      member.name!.getText(),
      {
        hasText: Boolean(doc?.comment || deprecated),
        defaultValue,
        // An `@` which isn't in inline code starts a tag, also in an example
        otherTags,
      },
    ];
  });

  expect(Object.fromEntries(documented)).toEqual(
    Object.fromEntries(
      Object.entries(options).map(([name, option]) => [
        name,
        {
          hasText: true,
          defaultValue: JSON.stringify(option.default),
          otherTags: {},
        },
      ]),
    ),
  );
});
