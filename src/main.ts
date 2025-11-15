import './style.css'

import { createRenderer } from './game-renderer'

const offCanvas = document.getElementById('off') as HTMLCanvasElement
const gameCanvas = document.getElementById('game') as HTMLCanvasElement

const renderer = createRenderer({ offCanvas, gameCanvas: gameCanvas })
renderer.render([[5, 5]])

renderer.start()
