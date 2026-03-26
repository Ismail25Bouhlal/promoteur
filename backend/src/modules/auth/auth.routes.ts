import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticate } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import {
	forgotPasswordSchema,
	loginSchema,
	registerSchema,
	resetPasswordSchema,
	resendVerificationCodeSchema,
	updateProfileSchema,
	verifyRegistrationSchema,
} from './auth.schema';

const router = Router();

router.post('/login', validateBody(loginSchema), AuthController.login);
router.post('/register', validateBody(registerSchema), AuthController.register);
router.post('/register/verify', validateBody(verifyRegistrationSchema), AuthController.verifyRegistration);
router.post('/register/resend-code', validateBody(resendVerificationCodeSchema), AuthController.resendVerificationCode);
router.post('/forgot-password', validateBody(forgotPasswordSchema), AuthController.requestPasswordReset);
router.post('/reset-password', validateBody(resetPasswordSchema), AuthController.resetPassword);
router.get('/profile', authenticate, AuthController.getProfile);
router.patch('/profile', authenticate, validateBody(updateProfileSchema), AuthController.updateProfile);

export default router;
