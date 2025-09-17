import { Router } from 'express'
import { UserController } from '../controllers/userController'
import { asyncHandler } from '../middleware/errorHandler'

const router = Router()
const userController = new UserController()

router.get('/:id', asyncHandler(userController.getUser.bind(userController)))
router.post('/', asyncHandler(userController.createUser.bind(userController)))
router.get('/', asyncHandler(userController.getAllUsers.bind(userController)))

export { router as userRouter }