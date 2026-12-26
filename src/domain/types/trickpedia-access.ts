/** What the logged-in user may do in Trickpedia. */
export type TrickpediaAccess = {
  isLoggedIn: boolean;
  isAdmin: boolean;
  /** Admin and maintainers review proposals and edit tricks. */
  isReviewer: boolean;
  isFreestyler: boolean;
  isVerified: boolean;
  isVerificationPending: boolean;
  canPropose: boolean;
  canRate: boolean;
};
