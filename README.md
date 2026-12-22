# Upod cookie banner rules

Rules for handling cookie banners (consent management platforms, or CMPs),
maintained by Utonomy for the Upod browser extension. Anyone may use them under
the MIT licence.

## Where this comes from

This repository started as a fork of
[Consent-O-Matic](https://github.com/cavi-au/Consent-O-Matic) by CAVI, Aarhus
University. Consent-O-Matic is a browser extension with a rule engine and a
set of rules. We kept the rules and their format and have added many rules
since, mostly for Dutch and European sites. Upod runs them with its own engine,
which was ported from Consent-O-Matic's. That's why the extension code is no
longer here.

In this README, "Consent-O-Matic classic" means the original extension.

## Compatibility with Consent-O-Matic classic

The rule format is a **superset** of the classic format:

- Every classic rule works here unchanged.
- Today the formats are identical, so every rule here also works in classic.
- The format only ever grows. New options get documented below, under
  [Additions to the format](#additions-to-the-format), and existing options
  never change meaning. A rule that uses an addition is ignored or only
  partly handled by classic.

To use these rules in Consent-O-Matic classic, open "More add-on settings",
then "Rule lists", and add the raw URL of a rule file, for example
`https://raw.githubusercontent.com/Utonomy/Consent-O-Matic/master/rules/<file>.json`.

## What is here

- `rules/`: one JSON file per CMP or site. Each file is an object of rules,
  keyed by rule name.
- `rules.schema.json`: the JSON schema every rule file is checked against.
  Add `"$schema": "../rules.schema.json"` to a rule file to get validation and
  completion in your editor.

## Additions to the format

None yet. Every option our rules use also exists in classic.

## Features classic supports but never documented

The classic engine understands more than its documentation describes, and many
rules here depend on that. These features behave the same in classic and in
Upod.

### Methods

- **`UTILITY`**: a rule whose only method is `UTILITY` runs that one method
  and lets the engine keep looking for other banners. Use it for one step of
  a larger flow, such as opening a settings dialog that a rule in another frame
  then handles. Utility rules are checked before all others.
- **Custom methods**: a method with `"custom": true` never runs by itself, only
  through a `runmethod` action. The engine uppercases the name it is given, so
  give custom methods uppercase names.

```json
{ "name": "REJECT_ALL", "custom": true, "action": { "type": "click", "target": { "selector": ".reject" } } }
```

### Actions

- **`multiclick`**: clicks every element that matches the target, without
  waiting in between.
- **`runrooted`**: finds the target, then runs `action` with every search
  inside it. With `"ignoreOldRoot": true` the target is looked up in the whole
  page, even inside a `foreach` or another `runrooted`.
- **`runmethod`**: runs the custom method named in `method`. Avoid methods
  that end up calling themselves: the engine doesn't stop that loop.
- **`ifallowall`** / **`ifallownone`**: run `trueAction` when the user allows
  every consent category (or none), and `falseAction` otherwise.
- **`click` options**:
  - `openInTab`: sends a ctrl+shift click.
  - `timeout`: the number of milliseconds to wait before and after clicking a
    visible element.
  - `noTimeout`: skips that wait.
- **`hide` options**:
  - `hideFromDetection`: the element no longer counts as displayed
    (`displayFilter`), even after it is shown again.
  - `forceHide`: see [Differences in the Upod engine](#differences-in-the-upod-engine).

```json
{
  "type": "runrooted",
  "target": { "selector": "#consent-dialog" },
  "action": { "type": "multiclick", "target": { "selector": "input:checked" } }
}
```

### Matchers

- **`url`**: matches the URL of the top frame, also from inside an iframe.
  - `url` can be a string or a list. It matches when the URL contains one of
    them.
  - `"regexp": true` treats them as regular expressions.
  - `"negated": true` inverts the result.
- **`onoff`**: a switch that shows its state through two elements,
  `onMatcher` and `offMatcher`, which are both target selections. Exactly one
  of them must be found. In a consent, the engine clicks `trueAction` or
  `falseAction` only when the switch is in the wrong state.
- **`checkbox`**: also takes `"negated": true`.

```json
{ "type": "url", "url": ["example.com", "example.nl"] }
```

### DOM selection

- `textFilter` can be a list. The element matches when its text contains any
  of them.
- `styleFilters`: a list of `{ "option": "display", "value": "none",
  "negated": true }` checks against the element's computed style.
- `childFilterNegated`: keeps the elements that do **not** contain the
  `childFilter`.

## Differences in the Upod engine

The rules are the same, but the Upod engine runs some of them differently:

- **Hiding**: classic shrinks the banner into a small preview with a progress
  box while it works. Upod makes the banner invisible (opacity 0) and shows it
  again once the rule is done. `forceHide` therefore has no effect in Upod.
- **Showing check**: when a banner is present but not yet showing, classic
  checks again up to 5 times, 250 ms apart. Upod checks again up to 3 times.
- **Giving up**: classic stops looking after 5 seconds. In Upod that time is a
  setting, and it reports a banner that was present but never showed
  separately from no banner at all.
- **Debug settings**: classic's debug switches (slow clicks, painting
  matchers, skipping steps) don't exist in Upod.

## Rule format reference

The reference below comes from the Consent-O-Matic documentation.

### Rule elements

* [Basic Structure](#basic-structure)
   * [Detectors](#detectors)
   * [Methods](#methods)
* [DOM Selection](#dom-selection)
* [Actions](#actions)
   * [Click](#click)
   * [List](#list)
   * [Consent](#consent)
   * [Slide](#slide)
   * [If CSS](#if-css)
   * [Wait For CSS](#wait-for-css)
   * [For Each](#for-each)
   * [Wait](#wait)
   * [Hide](#hide)
   * [Close](#close)
* [Matchers](#matchers)
   * [CSS](#css)
   * [Checkbox](#checkbox)
* [Consent](#consent-1)
   * [Consent Categories](#consent-categories)
* [Full example](#full-example)

### Basic Structure

A rule list for Consent-O-Matic is a JSON structure that contains the rules for detecting a CMP (Consent Management Provider), and
dealing with the CMP popup when it is detected.

Each CMP is a named entry and contains 2 parts, `detectors` and `methods`. The name should ideally be the actual name of the underlying CMP (correctly capitalized and whitespaced) or of the website if it is unique to that domain. The name will be shown in the About section of extension's settings, so make it user-friendly.

```json
{
   "MyCMP": {
      "detectors": [ ... ],
      "methods": [ ... ]
   },
   "AnotherCMP": {
      "detectors": [ ... ],
      "methods": [ ... ]
   },
}
```

If more than 1 detector is added to a CMP, the CMP counts as detected if any of the detectors trigger.

#### Detectors

Detectors are the part that detects if a certain rule set should be applied. Basically, if a detector triggers, the methods will be applied.

Detector structure:

```json
{
   "presentMatcher": [{ ... }],
   "showingMatcher": [{ ... }]
}
```

The present matcher is used to detect if the CMP is present on the page.

Some CMPs still insert the popup HTML into the DOM even when re-visiting a page where you have already given consent earlier. We only want to handle the consent form if its actually showing on the page. This is what the showing matcher is used for.

Both the present and showing matcher follow the common structure of [`Matchers`](#matchers).

Both the present and showing matcher can be multiple matchers, only triggering the detector if all of the matchers (respectively for present and showing) apply.

#### Methods

Methods are collections of actions. There are 4 methods supported by Consent-O-Matic. `OPEN_OPTIONS`, `DO_CONSENT`, `SAVE_CONSENT`, `HIDE_CMP`

All the methods are optional, and, if present, the methods will be run in the order given below when a detector is triggered.

```
HIDE_CMP
OPEN_OPTIONS
HIDE_CMP
DO_CONSENT
SAVE_CONSENT
```

Methods take on the form:

```json
{
   "name": " ... ",
   "action": { ... }
}
```

where the name is one of the 4 supported methods and action is the [action](#actions) to execute.

---

### DOM Selection

Most actions and matchers have some target that they apply to. For this reason, Consent-O-Matic has a DOM selection mechanism that can easily help with selecting the correct DOM element.

```json
"parent": {
   "selector": ".some.css.selector",
   "textFilter": "someTextFilter",
   "styleFilter": {
      "option": "someStyleOption",
      "value": "someStyleValue",
      "negated": false
   },
   "displayFilter": true,
   "iframeFilter": false,
   "childFilter": {}
},
"target": {
   "selector": ".some.css.selector",
   "textFilter": "someTextFilter",
   "styleFilter": {
      "option": "someStyleOption",
      "value": "someStyleValue",
      "negated": false
   },
   "displayFilter": true,
   "iframeFilter": false,
   "childFilter": {}
}
```

There are 2 parts, `parent` and `target`. The `parent` is optional but if it exists it will be resolved first, and used as the starting point for `target`. This allows you to construct very complicated selections of elements that wouldn't otherwise be possible with a single plain CSS selector. One example of such is selecting into shadow DOM - where using parent to target the element with the shadow allows querying its children with the selector.

All the parameters to `parent` and `target` except `selector` are optional.

The selection method works by using the CSS selector from `selector` and then filtering the resulting DOM nodes via the various available filters:

* `textFilter` filters all nodes that do not include the given text. It can also be given as an array `"textFilter":["filter1", "filter2"]` and then it filters all nodes that do not include one of the given text filters.

* `styleFilter` filters based on computedStyles. `option` is the style option to compare for example `position`, `value` is the value to compare against and `negated` sets if the option value should match or not match the given value.

* `displayFilter` can be used to filter nodes based on if they are display hidden or not.

* `iframeFilter` filters nodes based on if they are inside an iframe or not.

* `childFilter` is a fully new DOM selection, that then filters on the original selection, based on if a selection was made by `childFilter` or not.

Here is an example DOM selection:

```json
"parent": {
   "selector": ".myParent",
   "iframeFilter": true,
   "childFilter": {
      "target": {
         "selector": ".myChild",
         "textFilter": "Gregor"
      }
   }
},
"target": {
   "selector": ".myTarget"
}
```

This selector first tries to find the `parent` which is a DOM element with the class `myParent` that is inside an iframe and has a child DOM element with the class `myChild` that contains the text "Gregor".

Then, using this parent as "root", it tries to find a DOM element with the class `myTarget`.

This could then be the target of an action or matcher.

---

### Actions

Actions are the part of Consent-O-Matic that actually do stuff. Some actions do something to a target selection, others have to do with control flow.

#### Click

This action simulates a mouse click on its target.

Example:

```json
{
   "type": "click",
   "target": {
      "selector": ".myButton",
      "textFilter": "Save settings"
   },
   "openInTab": false
}
```

`openInTab` if set to true, will trigger a ctrl+shift+click instead of a click, which should make the link, if any, open in a new tab, and focus that tab.

In this example we only use a simple `target` with a `textFilter` but full [DOM selection](#dom-selection) is supported.

#### List

This action runs a list of actions in order.

Example:

```json
{
   "type": "list",
   "actions": []
}
```

`actions` is an array of actions that will all be run in order.

#### Consent

The consent action takes an array of consents, and tries to apply the users consent selections.

Example:

```json
{
   "type": "consent",
   "consents": []
}
```

`consents` is an array of [Consent](#consent-1) types

#### Slide

Some consent forms use a slider to set a consent level, this action supports simulating sliding with such a slider.

Example:

```json
{
   "type": "slide",
   "target": {
      "selector": ".mySliderKnob"
   },
   "dragTarget": {
      "target": {
         "selector": ".myChoosenOption"
      }
   },
   "axis": "y"
}
```

`target` is the target DOM element to simulate the slide motion on.

`dragTarget` is the DOM element to use for slide distance.

`axis` selects if the slider should go horizontal "x" or vertical "y".

The slide event will simulate that the mouse dragged `target` the distance from `target` to `dragTarget` on the given `axis`.

#### If CSS

This action is used as control flow, running another action depending on if a DOM selection finds an element or not.

Example:

```json
{
   "type": "ifcss",
   "target": {
      "selector": "",
   },
   "trueAction": {
      "type": "click",
      "target": {
         "selector": ".myTrueButton"
      }
   },
   "falseAction": {
      "type": "click",
      "target": {
         "selector": ".myFalseButton"
      }
   }
}
```

`trueAction` is an action that will be run if the DOM selection finds an element.
`falseAction` will be run when the DOM selection does not find an element.

#### Wait For CSS

This action waits until the DOM selector finds a DOM element that matches. This is mostly used if something in the consent form loads slowly and needs to be waited for.

Example:

```json
{
   "type": "waitcss",
   "target": {
      "selector": ".myWaitTarget"
   },
   "retries": 10,
   "waitTime": 200,
   "negated": false
}
```

`retries` is the number of times to check for the target DOM element. Deafults to 10.

`waitTime` determines the time between retry attempts. Defaults to 250.

`negated` makes "Wait For CSS" wait until the target is NOT found.

#### For Each

If some set of actions needs to be run several times, but with different DOM nodes as root, the for each action can be used. It runs its action 1 time for each DOM element that is selected by its DOM selection; all actions run inside the for each loop will see the DOM as starting from the currently selected node.

Example:

```json
{
   "type": "foreach",
   "target": {
      "selector": ".loopElement"
   },
   "action": {}
}
```

`action` is the action to run for each found DOM element.

#### Wait

This action waits the given amount of milliseconds before continuing.

Example:

```json
{
   "type": "wait",
   "waitTime": 250
}
```

#### Hide

This action hides the DOM selection while the rest of the rule runs. How it hides differs per engine, see [Differences in the Upod engine](#differences-in-the-upod-engine).

Example:

```json
{
   "type": "hide",
   "target": {
      "selector": ".myHiddenClass"
   }
}
```

#### Close

This action closes the current tab, useful for consent providers like Evidon, which likes to open new tabs with the consent dashboard inside.

Example:

```json
{
   "type": "close"
}
```

### Matchers

Matchers are used to check for the presence of some DOM selection, or the state of some DOM selection.

#### CSS

This matcher checks for the presence of a DOM selection, and return that it matches if it exists.

Example:

```json
{
   "type": "css",
   "target": {
      "selector": ".myMatchingClass"
   }
}
```

#### Checkbox

This matcher checks the state of an `<input type='checkbox' />` and returns that it matches if the checkbox is checked.

Example:

```json
{
   "type": "checkbox",
   "target": {
      "selector": ".myInputCheckbox"
   }
}
```

---

### Consent

This is what is used inside [Consent Actions](#consent) and defines the actual consent that the user should be giving or not giving.

Each consent has a type, that matches the consent categories inside Consent-O-Matic, so if a user has toggled the first consent category to ON, (Type A) and the consent is of type "A", then the consent will be enabled.

Usually the consent is given either as a toggle, or a set of buttons on/off. Therefore `consent` has a mechanism for each of these cases.

Example:

```json
{
   "type": "A",
   "toggleAction": {},
   "matcher": {},
   "trueAction": {},
   "falseAction": {}
}
```

`type` is the type of consent category this rule defines and determines if this consent should be on or off depending on the user's selection for that type of category.

`toggleAction` this action is used to select consent if the popup uses a toggle or a switch to communicate consent. The action will be run if the matcher says the consent is in a state different from what the user has asked it to be, otherwise it will not be run.

`matcher` is the matcher used to check which state the consent is in. For a [checkbox matcher](#checkbox), the consent is given if the checkbox is checked. For a [CSS matcher](#css) the consent is given if the matcher finds a DOM selection.

`trueAction` and `falseAction` are actions used if consent instead has to be given by pressing one of two buttons, rather than being toggled on/off. These will be run depending on the user's selection of consent. If the user has given consent for this category type, the `trueAction` will be run, and `falseAction` will be run if the user has not given consent to this category type.

If `toggleAction` and `matcher` is present on the content config, toggleAction will be used, if one of them is missing, `trueAction`/`falseAction` will be used instead.

#### Consent Categories

As seen in the addon settings, in the same order:

* D: Information Storage and Access
* A: Preferences and Functionality
* B: Performance and Analytics
* E: Content selection, delivery, and reporting
* F: Ad selection, delivery, and reporting
* X: Other Purposes

---

### Full example

Putting it all together, here is a full example of a CMP "MyCMP" that has 2 consent categories to toggle.

```json
{
   "MyCMP": {
      "detectors": [
         {
            "presentMatcher": {
               "type": "css",
               "target": {
                  "selector": "#theCMP"
               }
            },
            "showingMatcher": {
               "target": {
                  "selector": "#theCMP.isShowing"
               }
            }
         }
      ],
      "methods": [
         {
            "name": "OPEN_OPTIONS",
            "action": {
               "type": "click",
               "target": {
                  "selector": ".button",
                  "textFilter": "Change settings"
               }
            }
         },
         {
            "name": "DO_CONSENT",
            "action": {
               "type": "list",
               "actions": [
                  {
                     "type": "click",
                     "target": {
                        "selector": ".menu-vendors"
                     }
                  },
                  {
                     "type": "consent",
                     "consents": [
                        {
                           "type": "A",
                           "matcher": {
                              "type": "checkbox",
                              "parent": {
                                 "selector": ".vendor-item",
                                 "textFilter": "Functional cookies"
                              },
                              "target": {
                                 "selector": "input"
                              }
                           },
                           "toggleAction": {
                              "type": "click",
                              "parent": {
                                 "selector": ".vendor-item",
                                 "textFilter": "Functional cookies"
                              },
                              "target": {
                                 "selector": "label"
                              }
                           }
                        },
                        {
                           "type": "F",
                           "matcher": {
                              "type": "checkbox",
                              "parent": {
                                 "selector": ".vendor-item",
                                 "textFilter": "Advertisement cookies"
                              },
                              "target": {
                                 "selector": "input"
                              }
                           },
                           "toggleAction": {
                              "type": "click",
                              "parent": {
                                 "selector": ".vendor-item",
                                 "textFilter": "Advertisement cookies"
                              },
                              "target": {
                                 "selector": "label"
                              }
                           }
                        }
                     ]
                  }
               ]
            }
         },
         {
            "name": "SAVE_CONSENT",
            "action": {
               "type": "click",
               "target": {
                  "selector": ".save-consent-btn"
               }
            }
         }
      ]
   }
}
```

## Licence

MIT, see [LICENSE](LICENSE). The rule format, many of the rules and the
reference above come from Consent-O-Matic by CAVI, Aarhus University.
