/** The shortest password an account may have. The sign-up, reset and change forms all check it. */
export const PASSWORD_MIN_LENGTH = 10;

/** The words under a new password, from too short (1) to strong (4); 0 is an empty box. */
export const passwordStrengthLabels = ["", "Too short", "Weak", "Good", "Strong"] as const;
