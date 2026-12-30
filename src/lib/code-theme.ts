// How CodeBlock colors code: VS Code's rules (Dark+) for what counts as a keyword, a string or a tag, with each color read
// from a --ds-color-code-* token.
import type { ThemeRegistrationRaw } from 'shiki';

const color = (name: string) => `var(--ds-color-code-${name})`;
const rule = (name: string, scope: string[]) => ({ scope, settings: { foreground: color(name) } });

export const codeTheme: ThemeRegistrationRaw = {
  name: 'ds',
  type: 'dark',
  colors: { 'editor.foreground': color('text'), 'editor.background': 'transparent' },
  settings: [
    { settings: { foreground: color('text'), background: 'transparent' } },
    rule('comment', ['comment', 'punctuation.definition.comment']),
    rule('punctuation', ['punctuation.definition.tag', 'punctuation.definition.list.begin.markdown', 'punctuation.definition.heading.markdown', 'punctuation.definition.bold.markdown', 'punctuation.definition.italic.markdown', 'markup.fenced_code punctuation.definition.markdown', 'fenced_code.block.language']),
    rule('keyword', ['keyword.control', 'keyword.operator.expression', 'keyword.operator.new', 'storage', 'constant.language', 'constant.character.entity', 'entity.name.tag', 'punctuation.section.embedded', 'punctuation.definition.template-expression', 'variable.language', 'markup.heading', 'markup.bold']),
    rule('control', ['keyword.control.import', 'keyword.control.from', 'keyword.control.export', 'keyword.control.as', 'keyword.control.flow', 'keyword.control.conditional', 'keyword.control.loop', 'keyword.control.at-rule', 'meta.link markup.underline.link']),
    rule('type', ['support.class', 'entity.name.type', 'entity.name.class', 'support.type.primitive']),
    rule('function', ['entity.name.function', 'support.function', 'entity.other.attribute-name.class.css', 'entity.other.attribute-name.id.css', 'entity.other.attribute-name.pseudo-class.css', 'entity.other.attribute-name.pseudo-element.css', 'entity.name.tag.css']),
    rule('name', ['variable', 'entity.other.attribute-name', 'support.type.property-name', 'meta.object-literal.key', 'support.variable', 'string.other.link.title.markdown']),
    rule('string', ['string', 'punctuation.definition.string', 'markup.inline.raw', 'support.constant.property-value.css', 'support.constant.color.css']),
    rule('number', ['constant.numeric', 'constant.other.color', 'keyword.other.unit']),
    rule('text', ['keyword.operator', 'punctuation.separator', 'punctuation.terminator', 'meta.brace']),
  ],
};
