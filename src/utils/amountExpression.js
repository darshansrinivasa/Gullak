/**
 * Safe arithmetic parsing for transaction amount fields.
 * Supports +, -, *, /, parentheses, and decimals without using eval().
 */

function tokenize(input) {
  const tokens = []
  let index = 0

  while (index < input.length) {
    const char = input[index]

    if (/\s/.test(char)) {
      index += 1
      continue
    }

    if ('+-*/()'.includes(char)) {
      tokens.push({ type: 'op', value: char })
      index += 1
      continue
    }

    if (/[0-9.]/.test(char)) {
      let raw = ''
      while (index < input.length && /[0-9.]/.test(input[index])) {
        raw += input[index]
        index += 1
      }

      if (!/^\d+(\.\d+)?$/.test(raw) && !/^\.\d+$/.test(raw)) {
        throw new Error('invalid number')
      }

      tokens.push({ type: 'num', value: Number(raw) })
      continue
    }

    throw new Error('invalid character')
  }

  return tokens
}

function createParser(tokens) {
  let position = 0

  const peek = () => tokens[position]
  const consume = (type, value) => {
    const token = tokens[position]
    if (
      !token ||
      token.type !== type ||
      (value !== undefined && token.value !== value)
    ) {
      throw new Error('unexpected token')
    }
    position += 1
    return token
  }

  const parseExpression = () => {
    let value = parseTerm()

    while (
      peek()?.type === 'op' &&
      (peek().value === '+' || peek().value === '-')
    ) {
      const operator = consume('op').value
      const right = parseTerm()
      value = operator === '+' ? value + right : value - right
    }

    return value
  }

  const parseTerm = () => {
    let value = parseFactor()

    while (
      peek()?.type === 'op' &&
      (peek().value === '*' || peek().value === '/')
    ) {
      const operator = consume('op').value
      const right = parseFactor()
      if (operator === '/' && right === 0) {
        throw new Error('division by zero')
      }
      value = operator === '*' ? value * right : value / right
    }

    return value
  }

  const parseFactor = () => {
    if (peek()?.type === 'op' && peek().value === '-') {
      consume('op')
      return -parseFactor()
    }

    if (peek()?.type === 'op' && peek().value === '+') {
      consume('op')
      return parseFactor()
    }

    if (peek()?.type === 'op' && peek().value === '(') {
      consume('op', '(')
      const value = parseExpression()
      consume('op', ')')
      return value
    }

    if (peek()?.type === 'num') {
      return consume('num').value
    }

    throw new Error('invalid expression')
  }

  const parse = () => {
    if (tokens.length === 0) {
      throw new Error('empty expression')
    }

    const value = parseExpression()

    if (position !== tokens.length) {
      throw new Error('unexpected trailing input')
    }

    return value
  }

  return { parse }
}

function roundToCents(value) {
  return Math.round(value * 100) / 100
}

export function isAmountExpression(input) {
  return /[+\-*/()]/.test(String(input ?? ''))
}

export function parseAmountExpression(input) {
  const trimmed = String(input ?? '').trim()

  if (!trimmed) {
    return { valid: false, value: null }
  }

  try {
    const tokens = tokenize(trimmed)
    const value = createParser(tokens).parse()

    if (!Number.isFinite(value)) {
      return {
        valid: false,
        value: null,
        error: 'Enter a valid amount or expression',
      }
    }

    return { valid: true, value: roundToCents(value) }
  } catch {
    return {
      valid: false,
      value: null,
      error: 'Enter a valid amount or expression (e.g. 18+27+190)',
    }
  }
}

export function parseAmountValue(input) {
  const result = parseAmountExpression(input)
  return result.valid ? result.value : null
}
