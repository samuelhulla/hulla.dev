export const componentGroups = [
  {
    title: 'Actions and forms',
    href: '/docs/ui/chapters/actions-and-forms',
    description:
      'Form controls collect input or trigger an action. Pair each input with a label and keep validation messages beside the field they describe.',
    entries: [
      {
        title: 'Button',
        description:
          'A button starts an action, such as saving a draft, submitting a form or opening a dialog.',
        href: '/docs/ui/components/button',
      },
      {
        title: 'Field',
        description:
          'Field groups a form control with its label, description and error message.',
        href: '/docs/ui/components/field',
      },
      {
        title: 'Input',
        description:
          'Input is a single-line text field for values such as names, addresses and search terms.',
        href: '/docs/ui/components/input',
      },
      {
        title: 'Textarea',
        description:
          'A textarea accepts multiple lines of plain text and preserves line breaks.',
        href: '/docs/ui/components/textarea',
      },
      {
        title: 'Checkbox',
        description:
          'A checkbox lets someone include or exclude an option independently of the others.',
        href: '/docs/ui/components/checkbox',
      },
      {
        title: 'Radio',
        description:
          'A radio group presents mutually exclusive options and keeps all of them visible.',
        href: '/docs/ui/components/radio',
      },
      {
        title: 'Switch',
        description: 'A switch turns a setting on or off immediately.',
        href: '/docs/ui/components/switch',
      },
      {
        title: 'Toggle',
        description:
          'A toggle is a button with a pressed state that stays active after the user releases it.',
        href: '/docs/ui/components/toggle',
      },
      {
        title: 'Slider',
        description:
          'A slider lets someone adjust a value by moving a handle along a track. Two handles can select a range.',
        href: '/docs/ui/components/slider',
      },
      {
        title: 'File upload',
        description:
          'File upload lets people select files with a picker or drop them into a designated area.',
        href: '/docs/ui/components/file-upload',
      },
      {
        title: 'Tag input',
        description:
          'Tag input turns typed text into a collection of labels that can be removed individually.',
        href: '/docs/ui/components/tag-input',
      },
    ],
  },
  {
    title: 'Choosing values',
    href: '/docs/ui/chapters/choosing-values',
    description:
      'The number of possible answers determines whether a menu, a searchable list or a dedicated date or time control works best.',
    entries: [
      {
        title: 'Select',
        description:
          'Select lets someone choose a value from a fixed list of options in a compact menu.',
        href: '/docs/ui/components/select',
      },
      {
        title: 'Combobox',
        description:
          'A combobox combines a text field with a list of choices. Typing narrows the available options.',
        href: '/docs/ui/components/combobox',
      },
      {
        title: 'Calendar',
        description:
          'A calendar displays a month of dates and lets people select a day or a range.',
        href: '/docs/ui/components/calendar',
      },
      {
        title: 'Date picker',
        description:
          'A date picker opens a calendar from a compact field and displays the selected date when closed.',
        href: '/docs/ui/components/date-picker',
      },
      {
        title: 'Time picker',
        description:
          'A time picker lets someone choose a time of day by setting the hour and minutes.',
        href: '/docs/ui/components/time-picker',
      },
    ],
  },
  {
    title: 'Navigation',
    href: '/docs/ui/chapters/navigation',
    description:
      'Some controls move between pages. Others help readers find a section of the current page or switch views without leaving it.',
    entries: [
      {
        title: 'Breadcrumbs',
        description:
          'Breadcrumbs show the current page’s place in the site and link to its parent sections.',
        href: '/docs/ui/components/breadcrumbs',
      },
      {
        title: 'Navigation menu',
        description:
          'A navigation menu groups links to the main sections of a site.',
        href: '/docs/ui/components/navigation-menu',
      },
      {
        title: 'Sidebar',
        description:
          'A sidebar keeps navigation for the current workspace or section beside the main content.',
        href: '/docs/ui/components/sidebar',
      },
      {
        title: 'Pagination',
        description:
          'Pagination divides a collection into pages and provides links between them.',
        href: '/docs/ui/components/pagination',
      },
      {
        title: 'Tabs',
        description:
          'Tabs let people switch between related views in the same part of a page.',
        href: '/docs/ui/components/tabs',
      },
      {
        title: 'Stepper',
        description:
          'A stepper shows the current stage of a task and the stages that come before and after it.',
        href: '/docs/ui/components/stepper',
      },
      {
        title: 'Table of contents',
        description:
          'A table of contents links to headings within a page and indicates which section is in view.',
        href: '/docs/ui/components/table-of-contents',
      },
      {
        title: 'Tree view',
        description:
          'A tree view displays items nested under parents that can expand and collapse.',
        href: '/docs/ui/components/tree-view',
      },
      {
        title: 'Link card',
        description:
          'A link card combines a destination with a title and a short description in one clickable area.',
        href: '/docs/ui/components/link-card',
      },
    ],
  },
  {
    title: 'Menus and overlays',
    href: '/docs/ui/chapters/menus-and-overlays',
    description:
      'Overlays display information or actions near the current task. Choose one based on whether people need to interact with it before returning to the page.',
    entries: [
      {
        title: 'Dialog',
        description:
          'A dialog opens a window over the page for a short task or decision.',
        href: '/docs/ui/components/dialog',
      },
      {
        title: 'Drawer',
        description:
          'A drawer slides in from the edge of the screen and displays content alongside the current view.',
        href: '/docs/ui/components/drawer',
      },
      {
        title: 'Backdrop',
        description: 'A backdrop dims the page behind an open overlay.',
        href: '/docs/ui/components/backdrop',
      },
      {
        title: 'Popover',
        description:
          'A popover opens a small panel next to the control that triggered it.',
        href: '/docs/ui/components/popover',
      },
      {
        title: 'Dropdown menu',
        description: 'A dropdown menu opens a list of actions from a button.',
        href: '/docs/ui/components/dropdown-menu',
      },
      {
        title: 'Command',
        description:
          'A command menu lets people find and run actions by typing part of a name.',
        href: '/docs/ui/components/command',
      },
      {
        title: 'Tooltip',
        description:
          'A tooltip displays a short hint when a control receives focus or the pointer rests on it.',
        href: '/docs/ui/components/tooltip',
      },
      {
        title: 'Hover card',
        description:
          'A hover card previews information about a link when someone points to it or moves focus to it.',
        href: '/docs/ui/components/hover-card',
      },
      {
        title: 'Toast',
        description:
          'A toast is a short notification that appears without interrupting the current task.',
        href: '/docs/ui/components/toast',
      },
    ],
  },
  {
    title: 'Layout and content',
    href: '/docs/ui/chapters/layout-and-content',
    description:
      'These components organize the content of a page, from a single status label to a table or a resizable view.',
    entries: [
      {
        title: 'Accordion',
        description:
          'An accordion groups related sections under headings that expand to reveal their content.',
        href: '/docs/ui/components/accordion',
      },
      {
        title: 'Collapsible',
        description:
          'A collapsible section puts optional content behind a control that expands or hides it.',
        href: '/docs/ui/components/collapsible',
      },
      {
        title: 'Avatar',
        description:
          'An avatar identifies a person or account with an image, initials or a fallback icon.',
        href: '/docs/ui/components/avatar',
      },
      {
        title: 'Badge',
        description:
          'A badge is a short label attached to another item, such as the publication status of a draft.',
        href: '/docs/ui/components/badge',
      },
      {
        title: 'Card',
        description:
          'A card groups the details and actions for a single item, such as a saved payment method.',
        href: '/docs/ui/components/card',
      },
      {
        title: 'Separator',
        description:
          'A separator marks a visual break between groups of related content or actions.',
        href: '/docs/ui/components/separator',
      },
      {
        title: 'Table',
        description:
          'A table organizes records into rows and labels the values in each column.',
        href: '/docs/ui/components/table',
      },
      {
        title: 'Typography',
        description:
          'Typography applies a shared set of text styles and spacing rules to a block of content.',
        href: '/docs/ui/components/typography',
      },
      {
        title: 'Kbd',
        description:
          'Kbd displays the keys for a keyboard shortcut alongside the action they trigger.',
        href: '/docs/ui/components/kbd',
      },
      {
        title: 'Code',
        description:
          'Code displays source text inline or as a block that readers can copy.',
        href: '/docs/ui/components/code',
      },
      {
        title: 'Shiki highlighter',
        description:
          'The Shiki highlighter converts source text into syntax-highlighted output for the Code component.',
        href: '/docs/ui/components/code-highlighter-shiki',
      },
      {
        title: 'TanStack highlighter',
        description:
          'The TanStack highlighter turns source text into tokens that the Code component can display with syntax colors.',
        href: '/docs/ui/components/code-highlighter-tanstack',
      },
      {
        title: 'Draggable',
        description:
          'Draggable gives a floating element a handle that people can use to move it around the page.',
        href: '/docs/ui/components/draggable',
      },
      {
        title: 'Resizable',
        description:
          'Resizable lets people adjust a panel’s width and height with a pointer or keyboard.',
        href: '/docs/ui/components/resizable',
      },
    ],
  },
  {
    title: 'Feedback',
    href: '/docs/ui/chapters/feedback',
    description:
      'Loading indicators show when work is in progress. A meter shows a measurement, and an alert calls attention to a message that needs to stay visible.',
    entries: [
      {
        title: 'Alert',
        description:
          'An alert displays an important message beside the part of the page it affects.',
        href: '/docs/ui/components/alert',
      },
      {
        title: 'Meter',
        description:
          'A meter displays a measurement within a known range, such as storage used out of a quota.',
        href: '/docs/ui/components/meter',
      },
      {
        title: 'Progress',
        description:
          'Progress shows how much of a task has finished relative to its total.',
        href: '/docs/ui/components/progress',
      },
      {
        title: 'Skeleton',
        description:
          'A skeleton reserves space for content while a page or component loads.',
        href: '/docs/ui/components/skeleton',
      },
      {
        title: 'Spinner',
        description:
          'A spinner indicates that an operation is still running when there’s no useful percentage to show.',
        href: '/docs/ui/components/spinner',
      },
    ],
  },
  {
    title: 'Native patterns',
    href: '/docs/ui/chapters/native-patterns',
    description:
      'These React Native components handle common mobile interactions. Try the previews here and check touch gestures and keyboard behavior on a device.',
    entries: [
      {
        title: 'Empty state',
        description:
          'An empty state explains why a view has no items and what someone can do next.',
        href: '/docs/ui/components/empty-state',
      },
      {
        title: 'Keyboard aware',
        description:
          'Keyboard aware adjusts a React Native layout when the onscreen keyboard opens.',
        href: '/docs/ui/components/keyboard-aware',
      },
      {
        title: 'List',
        description:
          'List arranges related rows in a React Native screen with space for icons, labels and actions.',
        href: '/docs/ui/components/list',
      },
      {
        title: 'Number field',
        description:
          'A number field lets people enter an exact number or adjust it one step at a time.',
        href: '/docs/ui/components/number-field',
      },
      {
        title: 'Swipe actions',
        description:
          'Swipe actions let someone reveal controls by swiping a row in a React Native list.',
        href: '/docs/ui/components/swipe-actions',
      },
    ],
  },
] as const
