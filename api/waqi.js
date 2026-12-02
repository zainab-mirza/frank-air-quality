import { handleWaqi } from './_lib/handleWaqi.js'
import { toNodeHandler } from './_lib/nodeAdapter.js'

export default toNodeHandler(handleWaqi)
