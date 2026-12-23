// Keeps class strings on the design scale (docs/design.md). Tailwind silently drops
// utilities outside the configured scale, so without this they'd just do nothing.

const RULES = [
  {
    // Half steps (2, 6, 10, 14 px) break the 4 px grid. w-0.5 / h-0.5 are 2 px strokes, allowed.
    pattern:
      /(?:^|[\s:])-?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y|size|top|left|right|bottom|inset|inset-x|inset-y)-\d+\.5(?=$|\s)/,
    message: 'Half-step spacing is off the 4 px grid. Use a whole step.',
  },
  {
    pattern: /(?:^|[\s:])text-(?:lg|4xl|5xl|6xl|7xl|8xl|9xl|\[\d+(?:px|rem)\])(?=$|\s)/,
    message: 'Type sizes are 12/14/16/20/24/32: text-xs, sm, base, xl, 2xl, 3xl.',
  },
  {
    pattern: /(?:^|[\s:])font-(?:thin|extralight|light|medium|bold|extrabold|black)(?=$|\s)/,
    message: 'Two weights only: font-normal and font-semibold.',
  },
]

function check(context, node, value) {
  for (const { pattern, message } of RULES) {
    if (pattern.test(value)) context.report({ node, message })
  }
}

export default {
  rules: {
    scale: {
      meta: { type: 'problem', schema: [] },
      create(context) {
        return {
          Literal(node) {
            if (typeof node.value === 'string') check(context, node, node.value)
          },
          TemplateElement(node) {
            check(context, node, node.value.cooked ?? '')
          },
        }
      },
    },
  },
}
