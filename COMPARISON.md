> **DRAFT FOR ANDRIUS TO EDIT.** These are notes in first person, built from my two earlier Mission 2 posts. Rewrite them in my own voice before posting. The numbered post-it notes on the live redesign match the numbered changes below.

# Mission 2: Comparison and recommendation

**Flow tested:** 80000hours.org "most pressing world problems" list, then the "Loss of control" profile, then "Speak with us" (apply for 1-on-1 advising).
**Manual:** VoiceOver on macOS in Zen (Firefox), plus keyboard only.
**Automated:** axe DevTools for Firefox (axe-core 4.10.3, WCAG 2.1 AA ruleset). It reported 55 issues on the list page and 220 on the Loss of control page.
**Redesign:** https://matsenas.github.io/INST631/ is a copy of the three pages with a toolbar at the bottom. "Original" shows the pages as they are, and "Improved" applies my fixes on top. Post-it notes in both views point out the key improvements and where the sample flow continues to the next page.

## Similarities

- Both methods flagged the brand teal as failing contrast. It was my first manual finding and axe's most frequent one, so I am confident it is the biggest single problem across the flow.
- Both pointed at the same root cause on the landing page: the cards are built from several links with weak or missing names.
- Both ended up at the same fixes, which is reassuring: darker teal, one named link per card, named controls.

## Differences

- **Scale vs. meaning.** axe gives exact numbers fast (body links 2.82:1, card links 2.59:1, buttons 2.25:1, metadata 3.2:1) and finds every instance. Manual testing is slower and finds fewer instances, but tells me whether the experience actually makes sense.
- **Presence vs. quality.** axe only checks that a name or alt exists. It cannot tell whether that name is useful.
- **Interaction.** Manual testing exercised real behaviour (pressing Enter or Space, moving through the rotor). axe mostly inspects a static snapshot of the DOM.

## What manual testing caught that axe missed

- **FAQ accordion not operable by keyboard.** On the problem profiles page VoiceOver announced each question as "selectable text, inside a heading level 3", and Enter or Space did nothing, so none of the answers could be opened. axe did not report it as a violation.
- **Fourteen identical "Read more" links.** Each link has text, so axe passes them, but in the VoiceOver link list they are meaningless.
- **Image links named "Decorative post preview".** axe passed them because the alt is non-empty, even though it says nothing about the destination.
- **Missing or useless alt text on the evidence figures** (METR task-length chart, GPT-4o sycophancy screenshot, Sleeper Agents figure). Whether alt text conveys the takeaway is a human judgement.
- **Skip buttons named "10".** axe passes them, but "10 button" does not say what the button does.

## What axe caught that I missed

- **Empty links** (`<a>` with only a space) left over from the card template. Invisible to me visually, and easy to miss when listening.
- **More contrast failures than I noticed**, including author names and dates at 3.2:1, and exact ratios for each case.
- **The audio player's unnamed play button and unlabelled seek slider** on the Loss of control page (4.1.2 Name, Role, Value). I had not tested the player in my manual pass.
- **Four links per card**, which I only noticed after axe highlighted the empty one and I inspected the card.

## Which method helped me understand usability better

Manual testing, by a clear margin. axe told me *where* the code breaks rules, but VoiceOver showed me *what it is like*: tabbing four times per card, hearing "Read more" fourteen times, getting stuck on an FAQ I could not open, and losing the whole evidence section of the article. Those are usability problems, not only compliance problems. The best results came from combining them: axe found issues quickly, and manual testing then showed how far each problem actually reached, which was usually further than axe reported.

## Redesign changes

The Improved view keeps the site's design and content and changes only what the two assessments found, plus a few related basics. Switching back to Original restores the page exactly.

### Key improvements (numbered like the post-it notes, across the whole flow)

Problem profiles:

1. **Links you can see** (manual and automated). The brand teal #0aa9bf becomes #006d7e: body links go from 2.82:1 to 6.02:1, links on the grey cards from 2.59:1 to 5.52:1, and white text on buttons from 2.25:1 to 6.02:1. Links inside text are underlined, so colour is not the only cue. 1.4.3, 1.4.1.
2. **One link per card** (manual and automated). The image link and the empty link are hidden from screen readers and the keyboard, the image gets alt="", and "Read more" is named "Read more about Loss of control". One tab stop per card instead of four. 2.4.4, 4.1.2.
3. **FAQ opens by keyboard** (manual). Each question becomes a button with aria-controls and aria-expanded that follows the panel, and Enter and Space both open it. The same fix applies to the FAQ on Loss of control. 2.1.1, 4.1.2.

Loss of control:

4. **Byline and dates** (automated). Author names and dates go from #8e9092 at 3.2:1 to #5f6264 at 6.14:1. 1.4.3.
5. **Named audio controls** (manual and automated). The play button reads "Play narration" or "Pause narration", the skip buttons "Skip back 10 seconds" and "Skip forward 10 seconds", and the seek slider "Playback position" with aria-valuetext like "2:15 of 45:00". 4.1.2, 1.3.1.
6. **Evidence you can hear** (manual). The METR chart gets alt text with its takeaway, and the GPT-4o sycophancy screenshot and the Sleeper Agents figure get transcriptions. 1.1.1.
7. **Readable call to action** (manual and automated). "Apply to speak with our team", the button that continues the flow to Speak with us, goes from 2.25:1 to 6.02:1 with a darker border. 1.4.3.

Speak with us:

8. **Visible email label** (added in the redesign, not flagged by either assessment). The "Email" label on both application forms was hidden on screen, so once you start typing the placeholder disappears and nothing says what the field is for. The label is now shown above the field. 3.3.2.

### Other changes in the Improved view

- The same darker border on every teal button, including "Discuss this page".
- A visible 3px focus outline (#00586a, or #ffd166 on the dark header and footer). 2.4.7.
- A "Skip to main content" link. 2.4.1.
- White footer column headings, and the grey "Print" share button darkened to #5f6264 (6.14:1). 1.4.3.
- Names for icon-only controls: "Share this page", "Open table of contents", "Discuss this page" and "Play video", plus names for the newsletter email fields. 4.1.2.
- Heading levels that skip are announced in order, empty headings are hidden, and the two application forms get distinct landmark names. 1.3.1.
- Footer link lists stay without underlines, because only links inside running text need them.

My automated post suggested #00788a (5.18:1 on white, 4.75:1 on #f5f5f5). The redesign uses the slightly darker #006d7e to keep a clear margin on the grey cards.

### Results

axe-core 4.10.2, WCAG 2.1 A and AA rules, 1280px wide, issues per page:

| Page | Original | Improved |
| --- | --- | --- |
| Problem profiles | 55 (contrast 40, link names 8, links in text 7) | 0 |
| Loss of control | 230 (contrast 217, links in text 9, button names 3, form label 1) | 0 |
| Speak with us | 13 (links in text 7, contrast 6) | 0 |

The Improved view also has 0 issues at 375px. Zero automated issues is not the same as accessible, which is the main lesson of this comparison: changes 2, 3 and 6 are improvements axe could never have asked for.

*Note: the audio player on the live site is a third-party plugin, so in reality the player changes would be a request to the vendor. The redesign applies them from outside the plugin to show the result.*
