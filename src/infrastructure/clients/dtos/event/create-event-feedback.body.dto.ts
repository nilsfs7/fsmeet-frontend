export const EVENT_FEEDBACK_MESSAGE_MAX_LENGTH = 8000;

export class CreateEventFeedbackBodyDto {
  /** Overall rating from 1 (worst) to 5 (best) stars */
  rating: number;
  /** Optional comment (max. 8000 characters); null when omitted */
  message: string | null;

  constructor(rating: number, message: string | null) {
    this.rating = rating;
    this.message = message;
  }
}
