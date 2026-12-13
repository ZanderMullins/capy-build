import { useMemo, type ReactNode } from 'react'

type Block =
  | { kind: 'code'; lang: string; content: string }
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'list'; items: string[]; ordered: boolean }
  | { kind: 'paragraph'; text: string }

const FENCE = /^```(.*)$/

function parseBlocks(source: string): Block[] {
  const lines = source.split(/\r?\n/)
  const blocks: Block[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]
    const fence = line.match(FENCE)
    if (fence) {
      const lang = fence[1].trim()
      const body: string[] = []
      index += 1
      while (index < lines.length && !lines[index].startsWith('```')) {
        body.push(lines[index])
        index += 1
      }
      index += 1
      blocks.push({ kind: 'code', lang, content: body.join('\n') })
      continue
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2] })
      index += 1
      continue
    }
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const items: string[] = []
      while (index < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*([-*+]|\d+\.)\s+/, ''))
        index += 1
      }
      blocks.push({ kind: 'list', items, ordered })
      continue
    }
    if (!line.trim()) {
      index += 1
      continue
    }
    const paragraph: string[] = []
    while (index < lines.length && lines[index].trim() && !FENCE.test(lines[index]) && !/^#{1,6}\s/.test(lines[index])) {
      paragraph.push(lines[index])
      index += 1
    }
    blocks.push({ kind: 'paragraph', text: paragraph.join('\n') })
  }
  return blocks
}

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+)/g

function inline(text: string): ReactNode[] {
  return text.split(INLINE).filter(Boolean).map((chunk, position) => {
    if (chunk.startsWith('`') && chunk.endsWith('`') && chunk.length > 2) {
      return <code key={position}>{chunk.slice(1, -1)}</code>
    }
    if (chunk.startsWith('**') && chunk.endsWith('**')) {
      return <strong key={position}>{chunk.slice(2, -2)}</strong>
    }
    const link = chunk.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      return (
        <a
          key={position}
          href={link[2]}
          onClick={(event) => {
            event.preventDefault()
            window.capy?.app.openExternal(link[2]).catch(() => undefined)
          }}
        >
          {link[1]}
        </a>
      )
    }
    if (/^https?:\/\//.test(chunk)) {
      return (
        <a
          key={position}
          href={chunk}
          onClick={(event) => {
            event.preventDefault()
            window.capy?.app.openExternal(chunk).catch(() => undefined)
          }}
        >
          {chunk}
        </a>
      )
    }
    return <span key={position}>{chunk}</span>
  })
}

export function Markdown({ text }: { text: string }) {
  const blocks = useMemo(() => parseBlocks(text), [text])
  return (
    <div className="md">
      {blocks.map((block, index) => {
        if (block.kind === 'code') {
          return (
            <pre key={index} className="md-code">
              {block.lang ? <span className="md-lang">{block.lang}</span> : null}
              <code>{block.content}</code>
            </pre>
          )
        }
        if (block.kind === 'heading') {
          const Tag = (`h${Math.min(block.level + 2, 6)}`) as 'h3' | 'h4' | 'h5' | 'h6'
          return <Tag key={index}>{inline(block.text)}</Tag>
        }
        if (block.kind === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul'
          return (
            <ListTag key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{inline(item)}</li>
              ))}
            </ListTag>
          )
        }
        return (
          <p key={index}>
            {block.text.split('\n').map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {inline(line)}
              </span>
            ))}
          </p>
        )
      })}
    </div>
  )
}
