// Run from the repository root with node -e 'require("./design-lab/astra/render.cjs")'
process.env.TMPDIR = __dirname
const { chromium } = require("playwright-core")
const { pathToFileURL } = require("node:url")
const { execFileSync } = require("node:child_process")
const { writeFileSync } = require("node:fs")

async function render() {
  const browser = await chromium.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true
  })
  const screens = new Map()
  try {
    const tab = await browser.newPage({ viewport: {width: 390, height: 844}, deviceScaleFactor: 2 })
    await tab.route("**/*", r => r.request().url().startsWith(pathToFileURL(__dirname + "/").href) ? r.continue() : r.abort())
    for (const concept of ["C1","C2","C3"]) {
      for (const page of ["home","army","result"]) {
        const base = __dirname + "/" + concept + "/" + page
        await tab.goto(pathToFileURL(base + ".html").href)
        const size = await tab.locator("svg").boundingBox()
        if (size.width !== 390 || size.height !== 844) throw Error("Unexpected size " + base)
        const image = await tab.screenshot({scale: "device"})
        if (image.readUInt32BE(16) !== 780 || image.readUInt32BE(20) !== 1688) throw Error("Unexpected PNG dimensions")
        screens.set(base + ".png",image)
      }
    }
  } finally {
    await browser.close()
  }
  for (const [file, image] of screens) writeFileSync(file, image)
  execFileSync("python3", ["-B", __dirname + "/studio.py", "sheet"], {stdio: "inherit"})
}
render().catch(error => {console.error(error.message.slice(0, 350)); process.exitCode = 1})
