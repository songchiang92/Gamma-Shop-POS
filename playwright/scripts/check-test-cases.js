/** Checks that every test has a written test case, and every test case has a test. */
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const list = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '--list', '--reporter=json'], {
  cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
})
const report = JSON.parse(list.stdout)
const problems = report.errors.map((e) => e.message)
const posix = (file) => file.replace(/\\/g, '/')

const tests = new Set()
const ids = new Map()
const collect = (suite) => {
  for (const spec of suite.specs || []) {
    const id = /^TC-[A-Z]+-\d+/.exec(spec.title)?.[0]
    if (!id) problems.push(`No test case ID: "${spec.title}" in ${spec.file}`)
    else if (ids.has(id)) problems.push(`${id} is used twice: ${ids.get(id)} and ${spec.file}`)
    ids.set(id, spec.file)
    tests.add(`${posix(spec.file).replace(/\.spec\.js$/, '')}: ${spec.title}`)
  }
  for (const child of suite.suites || []) collect(child)
}
report.suites.forEach(collect)

const cases = new Set()
for (const file of fs.readdirSync(path.join(ROOT, 'test-cases'), { recursive: true }).map(posix)) {
  if (!file.endsWith('.test-case.md')) continue
  const text = fs.readFileSync(path.join(ROOT, 'test-cases', file), 'utf8')
  for (const [, title] of text.matchAll(/^## (TC-.*?)\r?$/gm)) cases.add(`${file.replace(/\.test-case\.md$/, '')}: ${title}`)
}

for (const t of tests) if (!cases.has(t)) problems.push(`Test without a matching test case: ${t}`)
for (const c of cases) if (!tests.has(c)) problems.push(`Test case without a matching test: ${c}`)

if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else {
  console.log(`${tests.size} tests and ${cases.size} test cases match.`)
}
