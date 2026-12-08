> **DRAFT FOR ANDRIUS TO EDIT.** These are notes in first person, built from my two earlier Mission 2 posts. Rewrite them in my own voice before posting. Numbers in brackets like [8] point to the annotation markers on the redesigned screens.

# Mission 2: Comparison and recommendation

**Flow tested:** 80000hours.org "most pressing world problems" list, then the "Loss of control" profile, then "Speak with us" (apply for 1-on-1 advising).
**Manual:** VoiceOver on macOS in Zen (Firefox), plus keyboard only.
**Automated:** axe DevTools for Firefox (axe-core 4.10.3, WCAG 2.1 AA ruleset). It reported 55 issues on the list page and 220 on the Loss of control page.

## Similarities

- Both methods flagged the brand teal as failing contrast. It was my first manual finding and axe's most frequent one, so I am confident it is the biggest single problem across the flow.
- Both pointed at the same root cause on the landing page: the cards are built from several links with weak or missing names.
- Both ended up at the same fixes, which is reassuring: darker teal, one named link per card, named controls.

## Differences

- **Scale vs. meaning.** axe gives exact numbers fast (body links 2.82:1, card links 2.59:1, buttons 2.25:1, metadata 3.2:1) and finds every instance. Manual testing is slower and finds fewer instances, but tells me whether the experience actually makes sense.
- **Presence vs. quality.** axe only checks that a name or alt exists. It cannot tell whether that name is useful.
- **Interaction.** Manual testing exercised real behaviour (pressing Enter or Space, moving through the rotor). axe mostly inspects a static snapshot of the DOM.

## What manual testing caught that axe missed

- **FAQ accordion not operable by keyboard.** VoiceOver announced "selectable text, inside a heading level 3", and Enter or Space did nothing, so the answer about applying feeling intimidating was unreachable. axe did not report it as a violation.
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

## Redesign changes (keyed to annotations)

Shared by all three screens:
1. Darker teal #00788a for links and buttons (5.18:1 on white, 4.75:1 on #f5f5f5). 1.4.3, 1.4.11.
2. Metadata, hints and time codes at #4f5b62 (7.0:1). 1.4.3.
3. Skip link, labelled landmarks, one h1 and ordered headings, breadcrumb. 2.4.1, 1.3.1, 2.4.6.
4. Visible 3px focus ring with a white halo everywhere. 2.4.7.
5. Reflow to one column at 320px, Menu button with aria-expanded, targets at least 44px. 1.4.10, 2.5.8.
6. Reduced-motion support and no autoplaying audio. 2.3.3, 1.4.2.
7. Visible "Email address" labels with autocomplete="email". 1.3.1, 3.3.2, 1.3.5.

Screen 1, problems list:

8. One link per card: "Read more about Loss of control", with the whole card clickable. 2.4.4, 2.5.3.
9. Decorative card images with alt="", no image links, no empty links. 1.1.1, 4.1.2.
10. FAQ as real buttons with aria-expanded and aria-controls, Enter and Space both work. 2.1.1, 4.1.2.

Screen 2, Loss of control:

11. Audio buttons named Play or Pause, "Skip back 10 seconds" and "Skip forward 10 seconds". 4.1.2, 2.5.3.
12. Seek slider labelled "Playback position", with aria-valuetext like "2:15 of 1:18:37". 4.1.2, 1.3.1.
13. Alt text with the takeaway, captions and text descriptions for all three figures. The sycophancy screenshot is rebuilt as real text. 1.1.1, 1.4.5.
14. "Discuss this page" moved into the page flow, so it no longer covers text or focus. 2.4.11.

Screen 3, Speak with us:

10. Same accessible FAQ, so "I'm finding applying to be intimidating" is reachable.
15. Error message above the form and under the field, aria-invalid, focus returns to the field, success announced with role="status". 3.3.1, 3.3.3, 4.1.3.
16. Time and steps stated up front, and the topic carried over from the article. 3.3.2.

Changes 1, 2, 8 to 13 come straight from my manual and automated findings. Changes 3 to 7 and 14 to 16 are general good practice I added while rebuilding the flow.

*Note: the player in the live site is a third-party plugin, so in reality changes 11 and 12 would be a request to the vendor.*
