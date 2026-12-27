# Vellum Design System

Version 1.0. A design system for calm, readable products: apps, dashboards, tools and sites. Style: **Warm Editorial Minimalism**.

## 1. Identity

**Vellum** feels like a well set page: warm paper, deep ink, one steady teal and two small warm accents.

| Principle | In practice |
|---|---|
| Type leads | Size and weight create hierarchy before boxes or colour |
| Borders, not shadows | Structure is drawn with ink lines |
| Colour is a signal | Accent means action, state or emphasis |
| Calm surfaces | Flat. No gradients, blur or glass |
| Honest controls | Looks tappable only if it is |
| Nothing extra | Remove what does not help the user |

## 2. Colour

### Core tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | #F6F1E7 | #111621 | Page background |
| `paper-deep` | #ECE6D3 | #1C2331 | Pressed, selected, wells |
| `surface` | #FEFDF9 | #181F2C | Cards, inputs, overlays |
| `ink` | #111B2D | #F1EBDD | Text, outlines |
| `ink-soft` | #344052 | #D0CCC0 | Long body copy |
| `muted` | #616672 | #9A9FAA | Hints, metadata |
| `line` | #D8D3C4 | #333B4B | Dividers only |
| `teal` | #12756A | #4DB6A8 | Primary accent |
| `teal-strong` | #0B625B | #3A9C8F | Pressed primary |
| `on-teal` | #FEFDF9 | #0C1A19 | Content on teal |
| `ember` | #DA6039 | #EC7A55 | Markers, destructive fill |
| `ember-text` | #A8431F | #F08A68 | Error and destructive **text** |
| `mustard` | #F2B832 | #F2B832 | Highlight fill |
| `on-accent` | #111B2D | #111B2D | Content on ember or mustard |
| `scrim` | ink 55% | black 55% | Behind overlays |

### Status

Every status pairs colour with an icon or word.

| Status | Marker | Text |
|---|---|---|
| Success | `teal` | `teal` |
| Warning | `mustard` | `ink` |
| Error | `ember` | `ember-text` |
| Info | `ink` | `ink` |

### Soft tints

For user chosen or category surfaces. Text stays `ink`.

| Tint | Light | Dark |
|---|---|---|
| sand | #F5E6BF | #342D18 |
| sage | #DCE9D5 | #1D2E23 |
| sky | #D8E7EF | #172C3A |
| rose | #F4DDD6 | #38231F |
| lilac | #E6DEEF | #2A2439 |

### Balance

About 70% paper and surface, 18% ink, 8% teal, 4% ember and mustard.

## 3. Typography

**Family:** Instrument Sans, then `system-ui, sans-serif`. Self host it.
**Weights:** 400 regular, 500 medium, 600 semibold. No others, no fake bold.

| Style | Mobile / desktop | Weight | Line | Tracking |
|---|---|---|---|---|
| `display` | 40 / 56px | 600 | 1.05 | -0.03em |
| `h1` | 32 / 40px | 600 | 1.1 | -0.025em |
| `h2` | 24 / 28px | 600 | 1.2 | -0.02em |
| `h3` | 19 / 20px | 600 | 1.3 | -0.01em |
| `body-lg` | 17 / 18px | 400 | 1.7 | 0 |
| `body` | 16px | 400 | 1.55 | 0 |
| `body-sm` | 14px | 400 | 1.5 | 0 |
| `label` | 14px | 600 | 1.3 | 0 |
| `caption` | 13px | 400 | 1.4 | 0 |
| `micro` | 12px | 500 | 1.3 | 0 |

- Sentence case everywhere. No all caps.
- Left aligned. Centre only short alerts and empty states.
- Reading measure 45 to 75 characters.
- Numbers in tables use tabular figures.
- Inputs are at least 16px.

## 4. Space and layout

**Scale** (4px base): 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80.

| Use | Value |
|---|---|
| Icon to text | 8px |
| Between cards | 12px |
| Inside cards | 18 to 24px |
| Page gutter, mobile / desktop | 20 / 40px |
| Between groups | 28 to 32px |
| Between page sections | 48 to 80px |

| Breakpoint | Width | Layout |
|---|---|---|
| Compact | under 600px | One column, bottom navigation |
| Medium | 600 to 899px | One column, max 640px |
| Expanded | 900px up | Sidebar 220px, optional list 380px, content |

Content max width: 720px reading, 1120px dashboards. Respect safe areas.

## 5. Shape, border, depth

| Token | Value | Use |
|---|---|---|
| `radius-sm` | 4px | Checkbox, tag |
| `radius-md` | 5px | Button, input |
| `radius-lg` | 7px | Card, panel |
| `radius-xl` | 8px | Drawer, alert |

- `border` 1.5px ink: cards and controls.
- `border-strong` 2px ink: overlays and switch.
- `divider` 1px line: inside containers.
- Only switches and radios are round.

**Depth** comes from border and background, never shadow.

| Layer | z-index |
|---|---|
| Content | 0 |
| Sticky header, floating bar | 10 |
| Drawer, dialog, scrim | 20 |
| Toast | 30 |

## 6. Signature: the gapped underline

A short rule under a label or active tab: a **teal** bar, a 6 to 8px gap, then a 10px **ember** bar. 2.5px thick, 8px below the text.

Use it for section labels, active tabs and overlay titles. Never under body text or more than once in a row.

**Text links** use a 2px underline offset 6px.

## 7. Iconography

- **Iconsax, Broken** style only. Never mix sets.
- 18px inline, 22px in controls, 32px in feature tiles.
- Colour follows the text (`currentColor`).
- Icon only controls need an accessible name.
- **Icon tile:** 40px (64px large), 6px radius, 1.5px ink, teal or mustard fill.

## 8. Actions

### Button

| Variant | Fill | Text | When |
|---|---|---|---|
| Primary | teal | on-teal | One main action per view |
| Secondary | surface | ink | Everything else |
| Highlight | mustard | on-accent | Toggled on, featured |
| Destructive | ember | on-accent | Delete, remove |
| Link | none | ink | Tertiary |

Sizes: small 36px, medium 44px, large 48px. Padding 16px. Weight 600.

| State | Treatment |
|---|---|
| Hover | `paper-deep`, or `teal-strong` for primary |
| Pressed | Same as hover |
| Focus | 2px teal outline, 2px offset |
| Disabled | 40% opacity, not clickable |
| Loading | Label says what is happening: "Saving…" |

### Icon button

44 × 44px, outlined.

### Floating action

48px square, teal, bottom right, 16px in. One per screen.

### Floating toolbar

Outlined bar of 44px items, groups split by a divider, scrolls sideways.

## 9. Inputs

### Text field and textarea

48px high, `surface`, 1.5px ink, 5px radius, 14px padding. Label above. Hint below in `muted`. Error below in `ember-text`, with the field border ember.

### Search

Field with a leading icon. The whole box takes the focus outline.

### Checkbox

22px square, 4px radius, 2px ink. Checked: teal fill with a tick.

### Radio

22px circle, 2px ink. Checked: 10px teal dot.

### Switch

Material behaviour in Vellum colours.

| State | Track 52 × 32 | Thumb |
|---|---|---|
| Off | paper-deep | 16px ink |
| On | teal | 24px on-teal with ember tick |
| Pressed | same | 7px teal halo |
| Disabled | 40% opacity | same |

### Select

A secondary button with a down arrow that opens a drawer (popover on desktop). Selected option: `paper-deep` with a 10px ember square.

### PIN or code entry

16px squares that fill teal. 3 × 4 keypad with 52px keys.

## 10. Navigation

| Component | Rules |
|---|---|
| Header | Back or brand left, up to 3 icon actions right. Stays visible |
| Bottom bar | 3 to 5 items, icon over `micro` label. Active: teal, 600. No box |
| Sidebar | 220px, icon beside label, primary action at the bottom |
| Tabs | 46px, scroll sideways. Active: ink, gapped underline |
| Breadcrumb | `caption`, slash separated, desktop only |

## 11. Containers and data

### Card

surface, 1.5px ink, 7px radius, 18px padding. Title, body, then an optional footer above a divider.

- Featured: 6px mustard top border.
- Selected: 2px teal outline.
- Grid: one column compact, two or more when wider.

### Panel and list row

Outlined group of rows, 62px minimum: tile, title and hint, trailing control. Divided by `line`.

### Table

1px ink cells, `paper-deep` header, scrolls sideways on small screens.

### Tag

24px, 4px radius, 1.5px ink, `micro`. Fill with a tint for category.

### Badge

Small ember square (8px) for "new", or a mustard square with a count.

### Avatar

40px square, 6px radius, outlined, initials on a tint.

## 12. Overlays and feedback

### Drawer

Bottom sheet for menus, choices and short forms.

- 2px ink, 8px top corners, max 460px wide, 85% tall.
- Drag handle **120 × 5px**.
- Closes by drag over 90px, scrim tap or Escape.
- Expanded screens: centred dialog, no handle.

### Alert

Max 340px, centred. 64px icon tile, title, one sentence, two equal buttons. Cancel first and focused. The action names itself: "Delete", not "OK".

### Toast

Ink bar with surface text. 4 seconds. One at a time. Offers Undo when possible.

### Banner

Full width outlined strip for lasting states, such as offline. Icon, one line, optional link.

### Progress

8px bar, 1.5px ink, teal fill. Show a percentage when known.

### Skeleton: page sweep

Outlined block with `paper-deep` bars. A slanted teal slab (13%) and a thin mustard line cross it every 1.3s. Use for loads over 300ms, shaped like the real content.

### Empty state

Icon tile, one sentence, one action.

## 13. Motion

| Token | Value | Use |
|---|---|---|
| `fast` | 160ms | Press, colour |
| `base` | 200ms | Fade, page entry (6px rise) |
| `slow` | 240ms | Drawer, screen slide |

Easing `ease-out`. No bounce or looping decoration. Honour reduced motion and offer an in-app "Calm motion" switch.

## 14. Patterns

- **Forms:** one column, labels above, one primary button. Validate on submit, keep what was typed.
- **Errors:** say what happened and what to do next.
- **Destructive:** confirm, then offer Undo. Permanent actions say so.
- **Loading:** skeleton for content, label change for buttons.
- **Offline:** keep working, show state quietly, sync later.
- **Sign in:** brand, two line heading, fields, one button, links below.
- **Settings:** groups with a gapped label, each a panel of rows.
- **Touch:** long press (380ms) for options, always with a visible or keyboard alternative.
- **Scroll:** return people to where they were.
- **Selection:** in app shells, allow it on content people read or write, not on controls.

## 15. Voice

Plain, short and warm. Sentence case. Speak to "you".

| Say | Not |
|---|---|
| Move to trash? | Are you sure you want to proceed? |
| Could not save. Check your connection. | Error 500 |
| Create folder | Submit |

Page headings can be two short lines with a full stop: "Your orders."

## 16. Accessibility

- Text contrast 4.5:1, large text and controls 3:1.
- `ember` is for fills and markers. Use `ember-text` for words.
- Touch targets 44px.
- Visible focus on everything.
- Never colour alone.
- Headings in order, labels on every input.
- Allow browser zoom on websites. Lock it only in an installed app, and offer a reading size setting.

## 17. Tokens

```css
:root {
  --paper:#F6F1E7; --paper-deep:#ECE6D3; --surface:#FEFDF9;
  --ink:#111B2D; --ink-soft:#344052; --muted:#616672; --line:#D8D3C4;
  --teal:#12756A; --teal-strong:#0B625B; --on-teal:#FEFDF9;
  --ember:#DA6039; --ember-text:#A8431F; --mustard:#F2B832; --on-accent:#111B2D;
  --scrim:rgb(17 27 45 / .55);

  --font:'Instrument Sans', system-ui, sans-serif;
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:20px;
  --space-6:24px; --space-8:32px; --space-10:40px; --space-12:48px; --space-16:64px; --space-20:80px;

  --border:1.5px solid var(--ink); --border-strong:2px solid var(--ink); --divider:1px solid var(--line);
  --radius-sm:4px; --radius-md:5px; --radius-lg:7px; --radius-xl:8px;

  --fast:160ms ease-out; --base:200ms ease-out; --slow:240ms ease-out;
}
[data-theme="dark"] {
  --paper:#111621; --paper-deep:#1C2331; --surface:#181F2C;
  --ink:#F1EBDD; --ink-soft:#D0CCC0; --muted:#9A9FAA; --line:#333B4B;
  --teal:#4DB6A8; --teal-strong:#3A9C8F; --on-teal:#0C1A19;
  --ember:#EC7A55; --ember-text:#F08A68; --scrim:rgb(0 0 0 / .55);
}
```

## 18. Starter CSS

```css
body { margin:0; background:var(--paper); color:var(--ink); font:400 16px/1.55 var(--font); }
*, *::before, *::after { box-sizing:border-box; }
:focus-visible { outline:2px solid var(--teal); outline-offset:2px; }

.btn { min-height:44px; padding:0 16px; border:var(--border); border-radius:var(--radius-md);
  background:var(--surface); color:var(--ink); font:600 14px var(--font); cursor:pointer;
  transition:background var(--fast); }
.btn:hover { background:var(--paper-deep); }
.btn-primary { background:var(--teal); color:var(--on-teal); }
.btn-primary:hover { background:var(--teal-strong); }
.btn-danger, .btn-danger:hover { background:var(--ember); color:var(--on-accent); }
.btn:disabled { opacity:.4; cursor:default; }

.field { width:100%; min-height:48px; padding:0 14px; border:var(--border);
  border-radius:var(--radius-md); background:var(--surface); color:var(--ink); font:400 16px var(--font); }
.field[aria-invalid="true"] { border-color:var(--ember); }
.error { color:var(--ember-text); font-weight:600; font-size:14px; }

.card { padding:18px; background:var(--surface); border:var(--border); border-radius:var(--radius-lg); }
.card-featured { border-top:6px solid var(--mustard); }

.label { display:inline-block; width:fit-content; position:relative; padding-bottom:10px; font-size:14px; font-weight:600; }
.label::before, .label::after { content:""; position:absolute; bottom:0; height:2.5px; }
.label::before { left:0; right:16px; background:var(--teal); }
.label::after { right:0; width:10px; background:var(--ember); }

.switch { appearance:none; position:relative; width:52px; height:32px; margin:0;
  border:var(--border-strong); border-radius:16px; background:var(--paper-deep); cursor:pointer; }
.switch::before { content:""; position:absolute; top:6px; left:6px; width:16px; height:16px;
  border-radius:50%; background:var(--ink); transition:all var(--base); }
.switch:checked { background:var(--teal); }
.switch:checked::before { top:2px; left:22px; width:24px; height:24px; background:var(--on-teal)
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='%23DA6039' stroke-width='3'/%3E%3C/svg%3E") center/16px no-repeat; }

@media (prefers-reduced-motion:reduce) { * { transition:none !important; animation:none !important; } }
```

## 19. Using Vellum in a new product

**Keep:** type, spacing, borders, radii, gapped underline, motion, accessibility rules.

**May change:** product name and logo, the accent (replace `teal` and `teal-strong`, then recheck contrast), which tints are used, navigation shape.

### Checklist

- [ ] Fonts self hosted
- [ ] Tokens imported, no loose hex values
- [ ] Light and dark checked
- [ ] Focus, disabled, loading, empty and error states done
- [ ] Tested at 360px and 1280px
- [ ] Keyboard only pass
