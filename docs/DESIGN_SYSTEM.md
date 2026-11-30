# MagentaPress Design System

## Direction

The interface is an editorial catalogue rather than a generic card dashboard. It combines a warm paper field, ink typography, hairline structure and a restrained magenta accent. Book covers provide most of the color. The signature composition is an asymmetric hero with layered publication covers and a dense, outlined catalogue grid. Motion is limited to short opacity/transform transitions, cover hover, menu/dropdown feedback and the cart drawer.

## Typography

- **Newsreader**: editorial headlines, book titles, large prices and expressive quotations.
- **Roboto**: navigation, body copy, forms, metadata and controls, preserving the original site’s neutral typographic character.
- UI labels use restrained uppercase and letter spacing; long-form copy stays at 65–75 characters per line.

## Color tokens

Primitive values derive from the original logo and the editorial references reviewed before implementation.

| Token | Value | Use |
|---|---|---|
| `paper` | `#FAFAF8` | Main background |
| `surface` | `#F2F1ED` | Secondary editorial bands |
| `ink` | `#141413` | Primary text |
| `ink-muted` | `#64645F` | Secondary text |
| `line` | `#D8D5CF` | Hairline borders |
| `magenta` | `#E72B75` | Brand mark, selection, small accents |
| `magenta-deep` | `#A80D4F` | Accessible primary action background |
| `success` | `#216A4B` | Available/success |
| `warning` | `#8A5414` | Pending/low stock |
| `error` | `#A32832` | Errors |

No decorative gradients, heavy shadows, nested cards or emoji icons. Accent coverage remains limited; images carry visual richness.

## Layout and spacing

- Four/eight-point spacing scale; content container up to 1440px.
- Mobile-first grids: two-up compact catalogue where content permits, one-up forms; four-up desktop product grids.
- Product cells use 1px dividers and deliberate whitespace rather than floating rounded cards.
- Header: concise primary navigation, expandable search and a mobile drawer. Sort/filter controls never cover content.
- Admin is desktop-primary but remains operable at 375px with a collapsible navigation drawer and horizontally contained data tables.

## Interaction and motion

- Every action has hover, focus-visible, active and disabled states.
- Touch targets are at least 44px; zoom remains enabled.
- Menus and dialogs close by button, Escape and backdrop where appropriate.
- UI transitions are 160–240ms and use transform/opacity. Reduced-motion removes nonessential transitions.
- Add-to-cart provides a persistent visible confirmation and updates the cart count. Empty, loading, error and success states are designed as part of each workflow.
