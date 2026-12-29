import * as prettier from "prettier";
import { AllOptions } from "../src/types";

function subject(code: string, options: Partial<AllOptions> = {}) {
  return prettier.format(code, {
    plugins: ["prettier-plugin-jsdoc"],
    parser: "babel-ts",
    ...options,
  } as AllOptions);
}

test("description contain paragraph", async () => {
  const result = await subject(`
/**
 * Does the following things:
 * 
 *    1. Thing 1
 * 
 *    2. Thing 2
 * 
 *    3. Thing 3
 */
    `);

  expect(result).toMatchSnapshot();

  const result2 = await subject(`
  /**
   * Does the following things:
   * 
   *    1. Thing 1
   *    2. Thing 2
   *    3. Thing 3
   */
      `);

  expect(result2).toMatchSnapshot();

  const result3 = await subject(`
  class test {
    /**
     * Lorem ipsum dolor sit amet, consectetur adipiscing elit,
     *  sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
     *
     *  Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
     *
     * lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
     *    Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
     */
    a(){}
  }
  `);
  expect(result3).toMatchSnapshot();

  const result4 = await subject(`
  /**
   * Transforms data
   *
   * @override
   */
   

  /**
   * Bounce give a renderContent and show that around children when isVisible is
   * true
   *
   * @example
   *   <Bounce
   *     isVisible={isVisible}
   *     dismiss={() => setVisible(false)}
   *     renderContent={() => {
   *       return <InsideOfPopeUp />;
   *     }}>
   *     <Button />
   *   </Bounce>;
   *
   * @type {React.FC<BounceProps>}
   */
  
   /**
    * @param {string} a
    *
    * \`\`\`js
    * var a = 0;
    * \`\`\`
    */
   `);

  expect(result4).toMatchSnapshot();
});

test("description new line with dash", async () => {
  const result1 = await subject(`
  /**
   * We will allow the scroll view to give up its lock iff it acquired the lock
   * during an - animation. This is a very useful default that happens to satisfy
   * many common user experiences.
   *
   * - Stop a scroll on the left edge, then turn that into an outer view's
   *   backswipe.
   * - Stop a scroll mid-bounce at the top, continue pulling to have the outer
   *   view dismiss.
   * - However, without catching the scroll view mid-bounce (while it is
   *   motionless), if you drag far enough for the scroll view to become
   *   responder (and therefore drag the scroll view a bit), any backswipe
   *   navigation of a swipe gesture higher in the view hierarchy, should be
   *   rejected.
   */
  function scrollResponderHandleTerminationRequest() {
    return !this.state.observedScrollSinceBecomingResponder;
  }



  /**
   * - stop a scroll on the left edge, then turn that into an outer view's
   *   backswipe.
   * - Stop a scroll mid-bounce at the top, continue pulling to have the outer
   *   view dismiss.
   */
  function scrollResponderHandleTerminationRequest() {
    return !this.state.observedScrollSinceBecomingResponder;
  }

  /**- stop a scroll on the left edge, then turn that into an outer view's
   *   backswipe.
   * - Stop a scroll mid-bounce at the top, continue pulling to have the outer
   *   view dismiss.
   */
  function scrollResponderHandleTerminationRequest() {
    return !this.state.observedScrollSinceBecomingResponder;
  }
  `);
  expect(result1).toMatchSnapshot();

  const result2 = await subject(`
  /**
   * Measures the \`HitRect\` node on activation. The Bounding rectangle is with
   * respect to viewport - not page, so adding the \`pageXOffset/pageYOffset\`
   * should result in points that are in the same coordinate system as an
   * event's \`globalX/globalY\` data values.
   *
   * - Consider caching this for the lifetime of the component, or possibly being able to share this
   *   cache between any \`ScrollMap\` view.
   *
   * @private
   *
   * @sideeffects
   */
  `);

  expect(result2).toMatchSnapshot();

  const result3 = await subject(`
  /**
   * Handles parsing of a test case file.
   *
   *
   * A test case file consists of at least two parts, separated by a line of dashes.
   * This separation line must start at the beginning of the line and consist of at least three dashes.
   *
   * The test case file can either consist of two parts:
   *
   *     const a='' 
   *     const b={c:[]} 
   *
   *
   * or of three parts:
   *
   *     {source code}
   *     ----
   *     {expected token stream}
   *     ----
   *     {text comment explaining the test case}
   *
   * If the file contains more than three parts, the remaining parts are just ignored.
   * If the file however does not contain at least two parts (so no expected token stream),
   * the test case will later be marked as failed.
   *
   *
   */
  `);

  expect(result3).toMatchSnapshot();
});

test("numbers and code in description", async () => {
  const result1 = await subject(`
/**
 * ========================== PressResponder Tutorial ==========================
 *
 * The \`PressResponder\` class helps you create press interactions by analyzing the
 * geometry of elements and observing when another responder (e.g. ScrollView)
 * has stolen the touch lock. It offers hooks for your component to provide
 * interaction feedback to the user:
 *
 * - When a press has activated (e.g. highlight an element)
 * - When a press has deactivated (e.g. un-highlight an element)
 * - When a press sould trigger an action, meaning it activated and deactivated while within the geometry of the element without the lock being stolen.
 *
 * A high quality interaction isn't as simple as you might think. There should
 * be a slight delay before activation. Moving your finger beyond an element's
 * bounds should trigger deactivation, but moving the same finger back within an
 * element's bounds should trigger reactivation.
 *
 * 1- In order to use \`PressResponder\`, do the following:
 *\`\`\`js
 *     const pressResponder = new PressResponder(config);
 *\`\`\`
 *   2.   Choose the rendered component who should collect the press events. On that
 *   element, spread \`pressability.getEventHandlers()\` into its props.
 *\`\`\`js
 *    return (
 *      <View {...this.state.pressResponder.getEventHandlers()} />
 *    );
 *\`\`\`
 * 3. Reset \`PressResponder\` when your component unmounts.
 *\`\`\`js
 *    componentWillUnmount() {
 *      this.state.pressResponder.reset();
 *    }
 *\`\`\`
 * ==================== Implementation Details ====================
 *
 * \`PressResponder\` only assumes that there exists a \`HitRect\` node. The \`PressRect\`
 * is an abstract box that is extended beyond the \`HitRect\`.
 *
 * # Geometry
 *  When the press is released outside the \`HitRect\`,
 *  the responder is NOT eligible for a "press".
 *
 */
  `);

  expect(await subject(await subject(result1))).toEqual(result1);

  expect(await subject(await subject(result1))).toMatchSnapshot();

  const result2 = await subject(`
  /**
   * 1-    a keydown event occurred immediately before a focus event
   * 2- a focus event happened on an element which requires keyboard interaction (e.g., a text field);
   * 2- a focus event happened on an element which requires keyboard interaction (e.g., a text field);
   */
`);
  expect(result2).toMatchSnapshot();

  const result3 = await subject(
    `
/**
* The script uses two heuristics to determine whether the keyboard is being used:
*
* 1. a keydown event occurred lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliqimmediately before  a focus event;


* 2.   a focus evenlorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliqt happened on an element which requires keyboard interaction (e.g., a text field);
*
* lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliq
* W3C Software Notice and License: https://www.w3.org/Consortium/Legal/2015/copyright-software-and-document
*
*/
`,
    {
      jsdocDescriptionWithDot: true,
    },
  );

  expect(
    await subject(result3, {
      jsdocDescriptionWithDot: true,
    }),
  ).toEqual(result3);

  expect(result3).toMatchSnapshot();

  const result4 = await subject(`
/**
 * Etiam sit amet orci eget eros faucibus tincidunt. Duis leo. Sed fringilla mauris sit amet nibh. Donec sodales sagittis magna. Sed consequat, leo eget bibendum sodales, augue velit cursus nunc, quis gravida magna mi a libero. Fusce vulputate eleifend sapien. Vestibulum purus quam, scelerisque ut, mollis sed, nonummy id, metus.
 *
 * 1. Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim.
 * 2. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputate eleifend tellus.
 *
 *    Aenean leo ligula, porttitor eu, consequat vitae, eleifend ac, enim. Aliquam lorem ante, dapibus in, viverra quis, feugiat a, tellus. Phasellus viverra nulla ut metus varius laoreet. Quisque rutrum. Aenean imperdiet. Etiam ultricies nisi vel augue. Curabitur ullamcorper ultricies nisi. Nam eget dui.
 *
 * @public
 */
`);
  expect(result4).toMatchSnapshot();
});

test("Nested list", async () => {
  const result1 = await subject(
    `
/**
 * 1.  Foo
 *     1.  Entry 1
 *     2.  Entry 2
 *         - Foo
 *         - bar
 *     3.  Entry 3
 * 2.  Bar
 *     1.  Entry 1
 *     2.  Entry 2
 *     3.  Entry 3
 */
`,
  );

  expect(result1).toMatchSnapshot();
});

test("New line with \\", async () => {
  const result1 = await subject(
    `
/**
 * A short description,\
 * A long description.
 */
`,
  );

  expect(result1).toMatchSnapshot();
  expect(await subject(result1)).toEqual(result1);
});

test("List in tags", async () => {
  const result1 = await subject(
    `
/**
 * @param {any} var An example list:
 *
 *   - Item 1
 *   - Item 2
 *
 * @returns {Promise} A return value.
 */

 /**
  * @param {any} var An example list:
  *
  *   - Item 1
  *   - Item 2
  *
  */
`,
  );

  expect(result1).toMatchSnapshot();
});

test("code in description", async () => {
  const result1 = await subject(`
/**
 * \`Touchable\`: Taps done right.
 *
 * You hook your \`ResponderEventPlugin\` events into \`Touchable\`. \`Touchable\`
 * will measure time/geometry and tells you when to give feedback to the user.
 *
 * ====================== Touchable Tutorial ===============================
 * The \`Touchable\` mixin helps you handle the "press" interaction. It analyzes 
 *  the geometry of elements, and observes when another responder (scroll view
 * etc) has stolen the touch lock. It notifies your component when it should
 * give feedback to the user. (bouncing/highlighting/unhighlighting).
 *
 * - When a touch was activated (typically you highlight)
 * - When a touch was deactivated (typically you unhighlight)
 * - When a touch was "pressed" - a touch ended while still within the geometry
 *   of the element, and no other element (like scroller) has "stolen" touch
 *   lock ("responder") (Typically you bounce the element).
 *
 * A good tap interaction isn't as simple as you might think. There should be a
 * slight delay before showing a highlight when starting a touch. If a
 * subsequent touch move exceeds the boundary of the element, it should
 * unhighlight, but if that same touch is brought back within the boundary, it
 * should rehighlight again. A touch can move in and out of that boundary
 * several times, each time toggling highlighting, but a "press" is only
 * triggered if that touch ends while within the element's boundary and no
 * scroller (or anything else) has stolen the lock on touches.
 *
 * To create a new type of component that handles interaction using the
 * \`Touchable\` mixin, do the following:
 *
 * - Initialize the \`Touchable\` state.
 *\`\`\`js
 *   getInitialState: function(   ) {
 *     return merge(this.touchableGetInitialState(), yourComponentState);
 *   }
 *\`\`\`
 * - Choose the rendered component who's touches should start the interactive
 *   sequence. On that rendered node, forward all \`Touchable\` responder
 *   handlers. You can choose any rendered node you like. Choose a node whose
 *   hit target you'd like to instigate the interaction sequence:
 *\`\`\`js
 *   // In render function:
 *   return (
 *     <View
 * 
 *       onStartShouldSetResponder={this.touchableHandleStartShouldSetResponder}
 *       onResponderTerminationRequest={this.touchableHandleResponderTerminationRequest}
 *       onResponderGrant={this.touchableHandleResponderGrant}
 *       onResponderMove={this.touchableHandleResponderMove}
 *       onResponderRelease={this.touchableHandleResponderRelease}
 *       onResponderTerminate={this.touchableHandleResponderTerminate}>
 *       <View>
 *         Even though the hit detection/interactions are triggered by the
 *         wrapping (typically larger) node, we usually end up implementing
 *         custom logic that highlights this inner one.
 *       </View>
 *     </View>
 *   );
 *\`\`\`
 * - You may set up your own handlers for each of these events, so long as you
 *   also invoke the \`touchable*\` handlers inside of your custom handler.
 *
 * - Implement the handlers on your component class in order to provide
 *   feedback to the user. See documentation for each of these class methods
 *   that you should implement.
 *\`\`\`js
 *   touchableHandlePress: function() {
 *      this.performBounceAnimation();  // or whatever you want to do.
 *   },
 *   touchableHandleActivePressIn: function() {
 *     this.beginHighlighting(...);  // Whatever you like to convey activation
 *   },
 *   touchableHandleActivePressOut: function() {
 *     this.endHighlighting(...);  // Whatever you like to convey deactivation
 *   },
 *\`\`\`
 * - There are more advanced methods you can implement (see documentation below):
 * \`\`\`js
 *   touchableGetHighlightDelayMS: function() {
 *     return 20;
 *   }
 *   // In practice, *always* use a predeclared constant (conserve memory).
 *   touchableGetPressRectOffset: function() {
 *     return {top: 20, left: 20, right: 20, bottom: 100};
 *   }
 * \`\`\`
 */
  `);

  expect(result1).toMatchSnapshot();

  const result2 = await subject(
    await subject(`
    /**
     * Utility type for getting the values for specific style keys.
     * # test:
     * The following is bad because position is more restrictive than 'string':
     * \`\`\`
     * type Props = {position: string};
     * \`\`\`
     *
     * You should use the following instead:
     *
     * \`\`\`
     * type Props = {position: TypeForStyleKey<'position'>};
     * \`\`\`
     *
     * This will correctly give you the type 'absolute' | 'relative'
     */
`),
  );

  expect(await subject(await subject(result2))).toEqual(result2);

  expect(result2).toMatchSnapshot();
});

test("printWidth", async () => {
  const _subject = (content: string) =>
    subject(content, {
      jsdocPrintWidth: 80,
    });

  const result1 = await _subject(
    `/**
  * A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A
  * A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A
  * A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A
  *
  * A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A
  * A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A
  * A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A A
  */`,
  );

  expect(await _subject(await _subject(result1))).toEqual(result1);

  expect(result1).toMatchSnapshot();
});

test("matches prettier markdown format", async () => {
  const result1 = await subject(
    `/**
 * Header
 * ======
 *
 * _Look,_ code blocks are formatted *too!*
 *
 * \`\`\` js
 * function identity(x) { return x }
 * \`\`\`
 *
 * Pilot|Airport|Hours
 * --|:--:|--:
 * John Doe|SKG|1338
 * Jane Roe|JFK|314
 *
 * - - - - - - - - - - - - - - -
 *
 * + List
 *  + with a [link] (/to/somewhere)
 * + and [another one]
 *
 *
 *   [another one]:  http://example.com 'Example title'
 *
 * Lorem ipsum dolor sit amet, consectetur adipiscing elit.
 * Curabitur consectetur maximus risus, sed maximus tellus tincidunt et.
 *
 * @param {string} a __very__ important!
 * @param {string} b _less_ important...
 * @param {string} a __very__ important!
 * @param {string} b *less* important...
 */`,
  );

  expect(result1).toMatchSnapshot();
});

test("description start underscores", async () => {
  const result1 = await subject(
    `/**
 * @param {string} a __very__ important!
 * @param {string} b _less_ important...
 */`,
  );

  expect(result1).toMatchSnapshot();
});

test("description on the line after tag name is capitalized", async () => {
  const result1 = await subject(
    `/**
 * @param {string} a
 * description on next line
 */`,
  );

  expect(result1).toEqual(
    `/** @param {string} a Description on next line */\n`,
  );

  const result2 = await subject(result1);

  expect(result2).toEqual(result1);
});

test("`#` in text", async () => {
  const result1 = await subject(
    `/**
* JS: \`console.log("foo # bar");\`
*
* Some # text
*
* More text
*/`,
  );

  expect(result1).toMatchSnapshot();
});

test("empty lines", async () => {
  const result1 = await subject(
    `/**
* Foo
*
*
*
*
*
* Bar
*
*
*
*
* @param a Baz
*/`,
  );

  expect(result1).toMatchSnapshot();
});

test("Non-english description with dot", async () => {
  const result = await subject(
    `/**

* Wir brauchen hier eine effizientere Lösung. Die generierten Dateien sind zu groß

*
* Wir brauchen hier eine effizientere Lösung. Die generierten Dateien sind zu 3434

*


* @description Wir brauchen hier eine effizientere Lösung. Die generierten Dateien sind zu groß


* @param a ssss

*/

/**
 * Unicode est un standard informatique qui permet des échanges de textes dans différentes langues, à un niveau mondial. Il est développé par le Consortium Unicode, qui vise au codage de texte écrit en donnant à tout caractère de n'importe quel système d'écriture un nom et un identifiant numérique, et ce de manière unifiée, quels que soient la plate-forme informatique ou le logiciel utilisé
 *
 * @see https://fr.wikipedia.org/wiki/Unicode
 */

/**
 * Юнико́д[1] (чаще всего) или Унико́д[2] (англ. Unicode) — стандарт кодирования символов, включающий в себя знаки почти всех письменных языков мира[3]. В настоящее время стандарт является преобладающим в Интернете
 *
 * @see https://ru.wikipedia.org/wiki/%D0%AE%D0%BD%D0%B8%D0%BA%D0%BE%D0%B4
 */

/**
 * Unicode（ユニコード）は、符号化文字集合や文字符号化方式などを定めた、文字コードの業界規格。文字集合（文字セット）が単一の大規模文字セットであること（「Uni」という名はそれに由来する）などが特徴である
 *
 * @see https://ja.wikipedia.org/wiki/Unicode
 */
`,
    {
      jsdocDescriptionWithDot: true,
    },
  );

  expect(result).toMatchSnapshot();
});

test("New Lines with star", async () => {
  const result1 = await subject(
    `/**
 * Simplifies the token stream to ease the matching with the expected token stream.
 *
 * * Strings are kept as-is
 * * In arrays each value is transformed individually
 * * Values that are empty (empty arrays or strings only containing whitespace)
 *
 * @param {TokenStream} tokenStream
 * @returns {SimplifiedTokenStream}
 */
`,
  );

  expect(result1).toMatchSnapshot();

  const result2 = await subject(
    `/**
    * Some comment text.
    *
    * **Warning:** I am a warning.
    */
`,
  );

  expect(result2).toMatchSnapshot();
});

test("# in block code", async () => {
  const result1 = await subject(
    `/**
* \`\`\`py
* # This program adds two numbers
*
* num1 = 1.5
* num2 = 6.3
*
* # Add two numbers
* sum = num1 + num2
*
* # Display the sum
* print('The sum of {0} and {1} is {2}'.format(num1, num2, sum))
* \`\`\`
*/
`,
  );

  expect(result1).toMatchSnapshot();
});

test("Long words", async () => {
  const result2 = await subject(
    `
/**
 * 1234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567
 */
`,
    {
      jsdocCommentLineStrategy: "multiline",
    },
  );

  expect(result2).toMatchSnapshot();
});

test("Markdown Table", async () => {
  const result1 = await subject(
    `
/**
 * description 
 * | A| B |C |
 * | - | - | - |
 * |C | V | B |
 * |1|2|3|
 * 
 * description 
 * 
 * 
 * | A| B |C |
 * |C | V | B |
 * |1|2|3|
 * end
 */
`,
  );

  expect(result1).toMatchSnapshot();

  const result2 = await subject(
    `
/**
 * | A| B |C |
 * | - | - | - |
 * |C | V | B |
 * |1|2|3|
 */
`,
  );

  expect(result2).toMatchSnapshot();

  const result3 = await subject(
    `
/**
 * @param {string} a description
 * | A| B |C |
 * | - | - | - |
 * |C | V | B |
 * |1|2|3|
 */
`,
  );

  expect(result3).toMatchSnapshot();

  const result4 = await subject(
    `
/**
 * description
 * \`\`\`
 * fenced code
 * | A| B |C |
 * | - | - | - |
 * |C | V | B |
 * |1|2|3|
 * \`\`\`
 *
 * \`\`\`
 * Second fenced table-like
 * 10
 * |--3
 * \`--4
 * \`\`\`
 */
    `,
  );

  expect(result4).toMatchSnapshot();

  const result5 = await subject(
    `
/**
 * description
 *
 * indented code
 *
 *     | A| B |C |
 *     | - | - | - |
 *     |C | V | B |
 *     |1|2|3|
 */
`,
  );

  expect(result5).toMatchSnapshot();
});

test("Markdown Table keeps pipes inside inline code", async () => {
  const result = await subject(`/**
 * | Scenario       | Pseudocode             | Outcome               |
 * | :------------- | :--------------------- | --------------------- |
 * | \`Ok || Err\`    | \`pipe(Ok, or(Err))\`    | \`Ok\`                  |
 * | \`Err || Ok\`    | \`pipe(Err, or(Ok))\`    | \`Ok\`                  |
 * | \`Err1 || Err2\` | \`pipe(Err1, or(Err2))\` | \`Err2\`                |
 * | \`Ok1 || Ok2\`   | \`pipe(Ok1, or(Ok2))\`   | \`Ok1\` (first Ok wins) |
 */
`);

  expect(result).toEqual(`/**
 * | Scenario       | Pseudocode             | Outcome               |
 * | :------------- | :--------------------- | --------------------- |
 * | \`Ok || Err\`    | \`pipe(Ok, or(Err))\`    | \`Ok\`                  |
 * | \`Err || Ok\`    | \`pipe(Err, or(Ok))\`    | \`Ok\`                  |
 * | \`Err1 || Err2\` | \`pipe(Err1, or(Err2))\` | \`Err2\`                |
 * | \`Ok1 || Ok2\`   | \`pipe(Ok1, or(Ok2))\`   | \`Ok1\` (first Ok wins) |
 */
`);
});

test("Jsdoc link in description", async () => {
  const result1 = await subject(`
/**
 * Calculate the 
 * {@link https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between two sets.
 * @param second
 * @param first
 */
 export function difference<T>(first: Set<T>, second: Set<T>): Set<T>


 /**
 * Calculate the 
 * {@link https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * {@link https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between two sets.
 */

  /**
 * Calculate the 
 * {@link https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between
 * {@link https://en.wikipedia.org/wiki/Complement}
 * between two sets.
 */`);

  expect(result1).toMatchSnapshot();
});

test("Jsdoc link synonyms in description", async () => {
  const result1 = await subject(`
/**
 * Calculate the 
 * {@linkcode https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between two sets.
 * @param second
 * @param first
 */
 export function difference<T>(first: Set<T>, second: Set<T>): Set<T>


 /**
 * Calculate the 
 * {@linkcode https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * {@linkcode https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between two sets.
 */

  /**
 * Calculate the 
 * {@linkcode https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between
 * {@linkcode https://en.wikipedia.org/wiki/Complement}
 * between two sets.
 */

  /**
 * Calculate the 
 * {@linkplain https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between two sets.
 * @param second
 * @param first
 */
 export function difference<T>(first: Set<T>, second: Set<T>): Set<T>


 /**
 * Calculate the 
 * {@linkplain https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * {@linkplain https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between two sets.
 */

  /**
 * Calculate the 
 * {@linkplain https://en.wikipedia.org/wiki/Complement_(set_theory)#Relative_complement difference}
 * between
 * {@linkplain https://en.wikipedia.org/wiki/Complement}
 * between two sets.
 */`);

  expect(result1).toMatchSnapshot();
});

test("Markdown link", async () => {
  const result1 = await subject(`
/**
 @param {string} [dir] [Next.js](https://nextjs.org) project directory path.
 */
`);

  expect(result1).toMatchSnapshot();
});

test("Jsx tsx css ", async () => {
  const result1 = await subject(`
 /**
  * \`\`\`js
  * let   a
  * \`\`\`
  * 
  * \`\`\`jsx
  * let   a
  * \`\`\`
  * 
  * \`\`\`css
  * .body {color:red;
  * }
  * \`\`\`
  * 
  * \`\`\`html
  * <div class="body"  >   </   div>
  * \`\`\`
  */
`);

  expect(result1).toMatchSnapshot();
});

test("Should keep the info and the length of code fences", async () => {
  const code = `/**
 * \`\`\`ts twoslash title="a.ts" {1,3}
 * const a = 1;
 * \`\`\`
 *
 * \`\`\`md title="A table"
 * | a | b |
 * \`\`\`
 *
 * \`\`\`\`md
 * \`\`\`js
 * foo(...
 * \`\`\`
 * | a | b |
 * \`\`\`\`
 *
 * ~~~ts title="\`a\`"
 * const a = "\`\`\`";
 * const b = "\`\`\`";
 * ~~~
 *
 * - One
 *
 *   \`\`\`ts twoslash
 *   const a = 1;
 *   \`\`\`
 *
 * @returns Text
 *
 *   \`\`\`ts twoslash
 *   const a = 1;
 *   \`\`\`
 */
const a = 1;
`;

  expect(await subject(code)).toEqual(code);

  // Backticks are used if the info allows it
  expect(
    await subject(`/**
 * ~~~~md
 * | a | b |
 * ~~~~
 *
 * ~~~js   no_run
 * const a = "~~~";
 * ~~~
 */
const a = 1;
`),
  ).toEqual(`/**
 * \`\`\`md
 * | a | b |
 * \`\`\`
 *
 * \`\`\`js no_run
 * const a = "~~~";
 * \`\`\`
 */
const a = 1;
`);
});

test("Not Capitalizing", async () => {
  const comment = `/**

  * simplifies the token stream to ease the matching with the expected token stream.
 
  * Simplifies the token stream to ease the matching with the expected token stream.
  *
  * * Strings are kept as-is
  * * in arrays each value is transformed individually
  * * Values that are empty (empty arrays or strings only containing whitespace)
  *
  * @param {TokenStream} tokenStream Description
  * @returns {SimplifiedTokenStream} description
  */
 `;
  const result1 = await subject(comment, {
    jsdocCapitalizeDescription: false,
  });

  expect(result1).toMatchSnapshot();

  const result2 = await subject(comment, {
    jsdocCapitalizeDescription: true,
  });

  expect(result2).toMatchSnapshot();
});

test("Code in description", async () => {
  const comment = `
  /**
   * Inspired from react-native View
   *
   * \`\`\`js
   * import { View } from "react-native";
   *
   * 
   * 
   * function MyComponent() {
   *  return (
   *   <View style={{ alignItems: 'center' }}>
   *    <View variant="a" href="/" onPress={()=>{
   * history.push('/')
   * }} style={{ width:300,height:50 }} >
   *    <Text>Hello World</Text>
   *   </View>
   *  </View>
   * );
   * }
   * \`\`\`
   */
 `;

  const indented = `
/**
 * description
 *
 *     an indented code block
 *     of a few lines.
 */
`;

  const fenced = `
/**
 * description
 *
 * \`\`\`
 * A fenced code block
 * spanning a few lines.
 * \`\`\`
 */
`;

  const result1 = await subject(comment);

  expect(result1).toMatchSnapshot();

  const result2 = await subject(indented);

  expect(result2).toMatchSnapshot();

  const result3 = await subject(indented, { jsdocPreferCodeFences: true });

  expect(result3).toMatchSnapshot();

  const result4 = await subject(fenced);

  expect(result4).toMatchSnapshot();

  const result5 = await subject(fenced, { jsdocPreferCodeFences: true });

  expect(result5).toMatchSnapshot();
});

test("Link ", async () => {
  const result = await subject(`
  /**
   * Name of something.
   *
   * See [documentation](1) for more details.
   *
   * # 1
   * https://www.documentation.com
   */
`);

  expect(result).toMatchSnapshot();
});

test("Reference-style Links ", async () => {
  const result = await subject(`
  /**
   * Name of something.
   *
   * See [documentation][1] for more details.
   *
   * [1]: https://www.documentation.com
   */
`);

  expect(result).toMatchSnapshot();

  const result2 = await subject(`
  /**
   * This is a [link][1] test.
   *
   * [1]: https://www.google.com/
   *
   * @param value - Any value you want to test is a number.
   */ 
   function test(value) {
    return true
   } 
`);

  expect(result2).toMatchSnapshot();
});

test("Reference-style Links ", async () => {
  const result = await subject(
    `
  /**
   * Testing docBlocks.
   *
   * @param   ...args Arguments.
   *
   * @returns         Something.
   *
   *   - Note: here is a list item in markdown.
   *
   * @see https://link.example
   */
`,
    {
      jsdocSeparateTagGroups: true,
    },
  );

  expect(result).toMatchSnapshot();
});

test("Markdown table replaced ", async () => {
  const result = await subject(
    `
    /**
     * @param options Options object for setting file system flags (default: \`"r"\`):
     *
     * | flags   | description                                                                                                    |
     * | ------- | -------------------------------------------------------------------------------------------------------------- |
     * | \`"a"\`   | Open file for appending. The file is created if it does not exist.                                             |
     * | \`"ax"\`  | Like \`"a"\` but fails if the path exists.                                                                       |
     * | \`"a+"\`  | Open file for reading and appending. The file is created if it does not exist.                                 |
     * | \`"ax+"\` | Like \`"a+"\` but fails if the path exists.                                                                      |
     * | \`"as"\`  | Open file for appending in synchronous mode. The file is created if it does not exist.                         |
     * | \`"as+"\` | Open file for reading and appending in synchronous mode. The file is created if it does not exist.             |
     * | \`"r"\`   | Open file for reading. An exception occurs if the file does not exist.                                         |
     * | \`"r+"\`  | Open file for reading and writing. An exception occurs if the file does not exist.                             |
     * | \`"rs+"\` | Open file for reading and writing in synchronous mode. Instructs the OS to bypass the local file system cache. |
     * | \`"w"\`   | Open file for writing. The file is created (if it does not exist) or truncated (if it exists).                 |
     * | \`"wx"\`  | Like \`"w"\` but fails if the path exists.                                                                       |
     * | \`"w+"\`  | Open file for reading and writing. The file is created (if it does not exist) or truncated (if it exists).     |
     * | \`"wx+"\` | Like \`"w+"\` but fails if the path exists.                                                                      |
     */
`,
  );

  expect(result).toMatchSnapshot();
});

test("jsdocLineWrappingStyle balance", async () => {
  // Test that balance mode preserves existing line breaks when lines are shorter than printWidth
  const result1 = await subject(
    `/**
 * This is a carefully formatted description
 * with multiple lines that are balanced
 * to avoid runts and improve readability.
 *
 * @param {string} name - The name parameter
 * @returns {boolean} Returns true if successful
 */`,
    {
      jsdocLineWrappingStyle: "balance",
      printWidth: 80,
    },
  );

  expect(result1).toMatchSnapshot();

  // Test that balance mode falls back to greedy wrapping when lines exceed printWidth
  const result2 = await subject(
    `/**
 * This is a very long line that exceeds the print width limit and should be wrapped using greedy wrapping even in balance mode because it's too long to preserve as is.
 *
 * @param {string} name - The name parameter
 * @returns {boolean} Returns true if successful
 */`,
    {
      jsdocLineWrappingStyle: "balance",
      printWidth: 40,
    },
  );

  expect(result2).toMatchSnapshot();

  // Test that greedy mode (default) wraps lines greedily regardless of original formatting
  const result3 = await subject(
    `/**
 * This is a carefully formatted description
 * with multiple lines that are balanced
 * to avoid runts and improve readability.
 *
 * @param {string} name - The name parameter
 * @returns {boolean} Returns true if successful
 */`,
    {
      jsdocLineWrappingStyle: "greedy",
      printWidth: 80,
    },
  );

  expect(result3).toMatchSnapshot();

  // Test balance mode with @param descriptions
  const result4 = await subject(
    `/**
 * @param {string} name - This is a carefully formatted
 *   parameter description with balanced lines
 *   that should be preserved in balance mode
 * @param {number} age - Another parameter with
 *   balanced formatting
 * @returns {boolean} Returns true
 */`,
    {
      jsdocLineWrappingStyle: "balance",
      printWidth: 80,
    },
  );

  expect(result4).toMatchSnapshot();
});

test("jsdocLineWrappingStyle balance with link in description", async () => {
  const result4 = await subject(
    `/**
 * @param {string} name - This is a carefully formatted
 *   parameter description with balanced lines
 *   that should be preserved in balance mode
 *   issue: {@link https://github.com/hosseinmd/prettier-plugin-jsdoc/issues/98?prettier-plugin-jsdocprettier-plugin-jsdocprettier-plugin-jsdoc}
 * @param {number} age - Another parameter with
 *   balanced formatting
 * @returns {boolean} Returns true
 */`,
    {
      jsdocLineWrappingStyle: "balance",
      printWidth: 80,
    },
  );

  expect(result4).toMatchSnapshot();
});

test("jsdocLineWrappingStyle balance with paraghraph in description", async () => {
  const result4 = await subject(
    `/**
 * This is a carefully formatted that should be preserved in balance mode that should be preserved in balance mode
 *
 * 
 * paragraph description with balanced lines
 *
 * 
 * 
 * 
 * that should be preserved in balance mode that should be preserved in balance mode that should be preserved in balance mode
 * 
 *   
 */`,
    {
      jsdocLineWrappingStyle: "balance",
      printWidth: 80,
    },
  );

  expect(result4).toMatchSnapshot();
});

test("jsdocLineWrappingStyle balance keeps each paragraph and list item once", async () => {
  const input = `/**
 * First line of the first paragraph.
 * Second line of the first paragraph.
 *
 * First line of the second paragraph.
 * Second line of the second paragraph.
 *
 * - First item
 *   on two lines
 * - Second item
 *
 * @param {string} name First line
 *   second line
 *
 *   Another paragraph
 *   on two lines
 */
`;

  expect(await subject(input, { jsdocLineWrappingStyle: "balance" })).toEqual(
    input,
  );
});

test("Blank lines in nested lists", async () => {
  const input = `/**
 * Spaced Repetition
 *
 * - If Correct (Quality >= 3):
 *   - If repetitions == 0: interval = 1.
 *   - If repetitions == 1: interval = 6.
 *
 * - If Incorrect (Quality < 3):
 *   - Repetitions = 0.
 *   - Interval = 1.
 */
`;

  expect(await subject(input)).toEqual(input);
});

test("Deeply nested list in tag description", async () => {
  const input = `/**
 * @param {string} a Desc
 *
 *   - A
 *     - B
 *       - C
 *         - D
 */
`;

  expect(await subject(input)).toEqual(input);
});

test("Nested list after a code block in a tight list item", async () => {
  const input = `/**
 * - A
 *   \`\`\`js
 *   a();
 *   \`\`\`
 *   - B
 * - C
 */
`;

  const result = await subject(input);

  expect(result).toEqual(`/**
 * - A
 *
 *   \`\`\`js
 *   a();
 *   \`\`\`
 *
 *   - B
 * - C
 */
`);
  expect(await subject(result)).toEqual(result);
});

test("Should keep the escaped end of a comment", async () => {
  const code = `/** Matches src/**\\/*.ts files. */
const a = 1;

/**
 * Turns off a rule with /* eslint-disable *\\/ in the file.
 *
 * - A list item with *\\/ in it
 *
 * @param {string} glob A pattern like src/**\\/*.ts
 */
function b(glob) {}
`;
  const result = await subject(code);

  expect(result).toEqual(code);
  expect(await subject(result)).toEqual(result);
});

test("Images and link titles", async () => {
  const input = `/**
 * See ![the logo](logo.png) and ![](icon.png "Icon").
 *
 * [![Build](badge.svg)](https://example.com "Build \\"status\\"")
 *
 * ![chart][chart]
 *
 * [chart]: chart.png "Chart"
 *
 * @param {string} a Shown in ![a screenshot](a.png)
 */
`;

  expect(await subject(input)).toEqual(input);
});

test("Horizontal rules", async () => {
  const input = `/**
 * The target element.
 *
 * ---
 *
 * Some more notes here.
 *
 * ***
 *
 * - Item
 *
 *   ___
 *
 *   More
 *
 * @param {string} a Desc
 *
 *   ---
 *
 *   More
 */
`;

  expect(await subject(input)).toEqual(input);
});

test("HTML blocks", async () => {
  const code = `/**
 * Defines the inputs.
 *
 * <p>Modeled after the native interface, and this line is longer than the print width.
 *
 * The corners stay as they are:
 * <pre>
 * +---+-----+
 * | A |  B  |
 *   |   C   |
 * +---+-----+
 *
 *   One     two
 * </pre>
 *
 * <!-- A comment -->
 * <ul>
 *   <li>one</li>
 *   <li>two</li>
 * </ul>
 *
 * | a   | b   |
 * | --- | --- |
 * | 1   | 2   |
 *
 * - One
 *
 *   <details>
 *     <summary>More</summary>
 *   </details>
 *
 * - Two
 *   <div>
 *     Three
 *   </div>
 *
 * @param {string} name The name
 *
 *   <pre>
 *   | A |  B  |
 *     | C |
 *
 *       D
 *   </pre>
 *
 *   More text
 * @returns
 *   <ul>
 *     <li>one</li>
 *   </ul>
 */
const a = 1;
`;

  expect(await subject(code)).toEqual(code);
});

test("HTML tags in a text are wrapped with it", async () => {
  const result = await subject(`/**
 * Text with <b>bold
 * words</b> and<br/>
 * <a href="http://a.com">a link</a> which is longer than the print width
 */
const a = 1;
`);

  expect(result).toEqual(`/**
 * Text with <b>bold words</b> and<br/> <a href="http://a.com">a link</a> which
 * is longer than the print width
 */
const a = 1;
`);
  expect(await subject(result)).toEqual(result);
});

test("List item first line stays within printWidth including marker", async () => {
  const input = `interface State {
  /**
   * Intro.
   *
   * - The current image has finished its fade-in animation (so there are no "jumps" in the animation, and there is no need for the user to be able to hit Next every .5 seconds).
   * 10. The current image has finished its fade-in animation (so there are no "jumps" in the animation, and there is no need for the user to be able to hit Next every .5 seconds).
   */
  readonly isReady: boolean;
}
`;
  const result = await subject(input, {
    parser: "typescript",
    printWidth: 100,
  });

  for (const line of result.split("\n")) {
    expect(line.length).toBeLessThanOrEqual(100);
  }
  expect(result).toContain(
    `   * - The current image has finished its fade-in animation (so there are no "jumps" in the\n` +
      `   *   animation, and there is no need for the user to be able to hit Next every .5 seconds).`,
  );
  expect(result).toContain(
    `   * 10. The current image has finished its fade-in animation (so there are no "jumps" in the\n` +
      `   *     animation, and there is no need for the user to be able to hit Next every .5 seconds).`,
  );
  expect(await subject(result, { parser: "typescript", printWidth: 100 })).toEqual(
    result,
  );
});

test("Alert blocks", async () => {
  const input = `/**
 * > [!NOTE]
 * > Something to know.
 * > More details here.
 *
 * Text between.
 *
 * - Item
 *
 *   > [!TIP]
 *   > First paragraph.
 *   >
 *   > - One
 *   > - Two
 *
 * @remarks
 *   > [!WARNING] Title
 *   > Something to avoid.
 */
`;

  expect(await subject(input)).toEqual(input);
});

test("An alert block inside a quote does not grow", async () => {
  const result = await subject(`/**
 * > > [!NOTE]
 * > > Something to know.
 */
`);

  expect(result).toEqual(`/** > > [!NOTE] Something to know. */
`);
  expect(await subject(result)).toEqual(result);
});

test("Should keep backslash escapes and character references", async () => {
  const code = `/**
 * \\*Not emphasis\\*, \\_neither is this\\_, C:\\\\dir and \\\\\\\\server.
 *
 * Write &lt;div&gt; or &#42;x&#42;, a&nbsp;b and AT&T.
 *
 * > A quote with \\*stars\\*
 *
 * - 1\\. is not a nested list
 *
 * @param {string} a \\- A dash, a \\| pipe and an \\@ sign
 * @returns {string} True if a \\>= b
 */
function a(a) {}
`;
  const result = await subject(code);

  expect(result).toEqual(code);
  expect(await subject(result)).toEqual(result);
});

test("Should keep escapes in links", async () => {
  const code = `/**
 * [A\\]b](http://a.com/\\)b "The \\"title\\" &quot;") and [x\\*y][c\\*d].
 *
 * [c\\*d]: http://b.com/a\\_b "The \\"title\\""
 */
const a = 1;
`;
  const result = await subject(code);

  expect(result).toEqual(code);
  expect(await subject(result)).toEqual(result);

  // The label has to match the one of the definition
  const shortcut = await subject(`/**
 * See [a\\_b] and [c&amp;d][].
 *
 * [a\\_b]: http://a.com
 *
 * [c&amp;d]: http://b.com
 */
const a = 1;
`);

  expect(shortcut).toEqual(`/**
 * See [a\\_b][a\\_b] and [c&amp;d][c&amp;d].
 *
 * [a\\_b]: http://a.com
 *
 * [c&amp;d]: http://b.com
 */
const a = 1;
`);
  expect(await subject(shortcut)).toEqual(shortcut);
});

test("Should use jsdocLinesBetweenDescriptionAndTags", async () => {
  const code = `/**
 * A list:
 *
 * - One
 *
 * @type {ModuleConfig}
 *
 * @example
 *   foo();
 * @see bar
 */
const a = 1;
`;
  const none = await subject(code, { jsdocLinesBetweenDescriptionAndTags: 0 });

  // Only the line between the description and the first tag is removed
  expect(none).toEqual(`/**
 * A list:
 *
 * - One
 * @example
 *   foo();
 *
 * @type {ModuleConfig}
 * @see bar
 */
const a = 1;
`);
  expect(
    await subject(none, { jsdocLinesBetweenDescriptionAndTags: 0 }),
  ).toEqual(none);

  // The lines are added again
  const one = await subject(none);

  expect(one).toContain(" * - One\n *\n * @example");
  expect(
    await subject(one, { jsdocLinesBetweenDescriptionAndTags: 2 }),
  ).toContain(" * - One\n *\n *\n * @example");

  expect(
    await subject("/** Only text */\nconst a = 1;\n", {
      jsdocLinesBetweenDescriptionAndTags: 2,
    }),
  ).toEqual("/** Only text */\nconst a = 1;\n");
});

test("Should keep backticks inside inline code", async () => {
  const code = [
    "/** Use `` `foo` `` for code. */",
    "/** Use ``` ``bar`` ``` or ``a ` b`` for code. */",
    "/** Literal `` ` `` backtick. */",
    "/** Mixed ```a``b``` delimiter. */",
    "/** @param {string} delim Delimiter such as `` ` ``. */",
    "const a = 1;",
    "",
  ].join("\n");

  const result = await subject(code);

  expect(result).toEqual(code);
  expect(await subject(result)).toEqual(result);

  // In balance mode, singleLine does not collapse spaces inside inline code,
  // so CommonMark space padding must also be preserved across passes.
  const padded = [
    "/**",
    " * Line one",
    " * Padded `  foo  ` here.",
    " */",
    "const a = 1;",
    "",
  ].join("\n");
  const balanced = await subject(padded, { jsdocLineWrappingStyle: "balance" });

  expect(balanced).toEqual(padded);
  expect(
    await subject(balanced, { jsdocLineWrappingStyle: "balance" }),
  ).toEqual(balanced);
});
