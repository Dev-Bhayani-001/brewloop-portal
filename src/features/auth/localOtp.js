export const localOtp = import.meta.env.DEV && import.meta.env.VITE_MOCK_OTP === 'true'
export const otpEnabled = localOtp || import.meta.env.VITE_SMS_OTP === 'true'
export const otpPath = localOtp ? '/local-otp' : '/otp'
export const selfService = localOtp || (otpEnabled && import.meta.env.VITE_SELF_SERVICE === 'true')
