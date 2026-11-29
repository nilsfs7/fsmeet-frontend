export class ReadEventFeedbackUserResponseDto {
  username: string;

  constructor(username: string) {
    this.username = username;
  }
}

export class ReadEventFeedbackResponseDto {
  id: string;
  /** Overall rating, 1 to 5 stars */
  rating: number;
  /** Optional comment */
  message: string | null;
  /** ISO 8601 timestamp */
  createdAt: string;
  user: ReadEventFeedbackUserResponseDto;

  constructor(id: string, rating: number, message: string | null, createdAt: string, user: ReadEventFeedbackUserResponseDto) {
    this.id = id;
    this.rating = rating;
    this.message = message;
    this.createdAt = createdAt;
    this.user = user;
  }
}

/** Share of ratings per star level, in percent (0-100). */
export class ReadEventFeedbackStarDistributionResponseDto {
  star1: number;
  star2: number;
  star3: number;
  star4: number;
  star5: number;

  constructor(star1: number, star2: number, star3: number, star4: number, star5: number) {
    this.star1 = star1;
    this.star2 = star2;
    this.star3 = star3;
    this.star4 = star4;
    this.star5 = star5;
  }
}

export class ReadEventFeedbackSummaryResponseDto {
  /** Average rating (1-5), rounded to one decimal place */
  average: number;
  /** Total number of ratings */
  count: number;
  distribution: ReadEventFeedbackStarDistributionResponseDto;

  constructor(average: number, count: number, distribution: ReadEventFeedbackStarDistributionResponseDto) {
    this.average = average;
    this.count = count;
    this.distribution = distribution;
  }
}

export class ReadEventFeedbackOverviewResponseDto {
  summary: ReadEventFeedbackSummaryResponseDto;
  /** Individual entries, newest first */
  items: ReadEventFeedbackResponseDto[];

  constructor(summary: ReadEventFeedbackSummaryResponseDto, items: ReadEventFeedbackResponseDto[]) {
    this.summary = summary;
    this.items = items;
  }
}
