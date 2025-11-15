import { CELL_SIZE, COLOR } from './config'

type SerializedCell = `${number}|${number}`
type Cell = [row: number, col: number]

export const createRenderer = ({
  offCanvas,
  gameCanvas,
}: {
  offCanvas: HTMLCanvasElement
  gameCanvas: HTMLCanvasElement
}) => {
  const controller = new AbortController()
  const { signal } = controller

  const offCtx = offCanvas.getContext('2d')!
  const gameCtx = gameCanvas.getContext('2d')!

  let running = false
  let dragging = false
  let spacePressed = false
  let offsetX = 0
  let offsetY = 0
  let lastClientX = 0
  let lastClientY = 0
  let currentState = new Set<SerializedCell>()

  function bindPanning(canvas: HTMLCanvasElement) {
    canvas.addEventListener(
      'mousedown',
      (event) => {
        if (!spacePressed) return
        dragging = true
        lastClientX = event.clientX
        lastClientY = event.clientY
      },
      { signal }
    )

    canvas.addEventListener(
      'mousemove',
      (event) => {
        if (!dragging) return

        offsetX += event.clientX - lastClientX
        offsetY += event.clientY - lastClientY

        lastClientX = event.clientX
        lastClientY = event.clientY

        renderOffCanvas()
        renderGameCanvas()
      },
      { signal }
    )

    canvas.addEventListener('mouseup', () => (dragging = false), { signal })
    canvas.addEventListener('mouseleave', () => (dragging = false), { signal })
  }

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Space') spacePressed = true
    },
    { signal }
  )

  window.addEventListener(
    'keyup',
    (e) => {
      if (e.code === 'Space') spacePressed = false
    },
    { signal }
  )

  bindPanning(offCanvas)
  bindPanning(gameCanvas)

  const pattern = offCtx.createPattern(
    createTile({
      size: CELL_SIZE,
      backgroundColor: COLOR.background,
      borderColor: COLOR.border,
    }),
    'repeat'
  )!

  function renderOffCanvas() {
    offCtx.clearRect(0, 0, offCanvas.width, offCanvas.height)
    offCtx.save()
    offCtx.translate(offsetX, offsetY)
    offCtx.fillStyle = pattern
    offCtx.fillRect(-offsetX, -offsetY, offCanvas.width, offCanvas.height)
    offCtx.restore()
  }

  function renderGameCanvas(state?: Cell[]) {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height)
    gameCtx.save()
    gameCtx.translate(offsetX, offsetY)
    gameCtx.fillStyle = COLOR.cell

    if (state) currentState.clear()

    for (const [row, col] of state ?? parseState(currentState)) {
      currentState.add(serializeCell([row, col]))
      gameCtx.fillRect(col * CELL_SIZE + 1, row * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2)
    }

    gameCtx.restore()
  }

  function onResize() {
    renderOffCanvas()
    renderGameCanvas()
  }

  window.addEventListener('resize', () => resizeCanvas({ canvas: offCanvas, onResize }), { signal })
  window.addEventListener('resize', () => resizeCanvas({ canvas: gameCanvas, onResize }), { signal })

  resizeCanvas({ canvas: offCanvas, onResize: renderOffCanvas })
  resizeCanvas({ canvas: gameCanvas, onResize: renderGameCanvas })

  gameCanvas.addEventListener(
    'mousedown',
    function toggleCell(e: MouseEvent) {
      if (dragging || running) return

      const { left, top } = gameCanvas.getBoundingClientRect()

      const row = Math.floor((e.clientY - top - offsetY) / CELL_SIZE)
      const col = Math.floor((e.clientX - left - offsetX) / CELL_SIZE)

      const serialized = serializeCell([row, col])

      if (currentState.has(serialized)) {
        currentState.delete(serialized)
      } else {
        currentState.add(serialized)
      }

      renderGameCanvas(parseState(currentState))
    },
    { signal }
  )

  const startGame = () => (running = true)
  const pauseGame = () => (running = false)
  const stopGame = () => {
    pauseGame()
    currentState.clear()
  }

  const disposeGame = () => {
    stopGame()
    clearCanvas(offCtx)
    clearCanvas(gameCtx)
    controller.abort()
  }

  return {
    start: startGame,
    pause: pauseGame,
    stop: stopGame,
    render: renderGameCanvas,
    reset: stopGame,
    dispose: disposeGame,
  }
}

function clearCanvas(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}

function serializeCell([row, col]: Cell): SerializedCell {
  return `${row}|${col}`
}

function parseState(state: Set<SerializedCell>): Cell[] {
  return Array.from(state).map((cell) => cell.split('|').map(Number) as Cell)
}

function resizeCanvas({ canvas, onResize }: { canvas: HTMLCanvasElement; onResize?: () => void }) {
  const { devicePixelRatio: dpr } = window
  const { width, height } = canvas.getBoundingClientRect()

  canvas.width = width * dpr
  canvas.height = height * dpr

  canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0)

  onResize?.()
}

function createTile({
  size,
  backgroundColor,
  borderColor,
}: {
  size: number
  backgroundColor: string
  borderColor: string
}) {
  const tile = document.createElement('canvas')
  tile.width = size
  tile.height = size

  const ctx = tile.getContext('2d')!

  // background
  ctx.fillStyle = backgroundColor
  ctx.fillRect(0, 0, size, size)

  // border
  ctx.strokeStyle = borderColor
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.rect(0.5, 0.5, size - 1, size - 1)
  ctx.stroke()

  return tile
}
