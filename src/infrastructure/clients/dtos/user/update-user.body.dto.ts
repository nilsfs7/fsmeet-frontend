import { Gender } from '@/domain/enums/gender';
import { UpdatePrivateUserInfoBodyDto } from './update-private-user-info.body.dto';

export const JOB_BIO_MAX_LENGTH = 800;

export class UpdateUserBodyDto {
  username: string;
  firstName: string;
  lastName: string;
  nickName: string;
  gender: Gender;
  countryCode: string;
  spokenLanguages: string[];
  freestyleSince: number;
  instagramHandle: string;
  tikTokHandle: string;
  youTubeHandle: string;
  website: string;
  jobOfferShows: boolean;
  jobOfferWalkActs: boolean;
  jobOfferWorkshops: boolean;
  jobBio: string | null;
  private: UpdatePrivateUserInfoBodyDto;

  constructor(
    username: string,
    firstName: string,
    lastName: string,
    nickName: string,
    gender: Gender,
    countryCode: string,
    spokenLanguages: string[],
    freestyleSince: number,
    instagramHandle: string,
    tikTokHandle: string,
    youTubeHandle: string,
    website: string,
    jobOfferShows: boolean,
    jobOfferWalkActs: boolean,
    jobOfferWorkshops: boolean,
    jobBio: string | null,
    privateUserInfo: UpdatePrivateUserInfoBodyDto,
  ) {
    this.username = username;
    this.firstName = firstName;
    this.lastName = lastName;
    this.nickName = nickName;
    this.gender = gender;
    this.countryCode = countryCode;
    this.spokenLanguages = spokenLanguages;
    this.freestyleSince = freestyleSince;
    this.instagramHandle = instagramHandle;
    this.tikTokHandle = tikTokHandle;
    this.youTubeHandle = youTubeHandle;
    this.website = website;
    this.jobOfferShows = jobOfferShows;
    this.jobOfferWalkActs = jobOfferWalkActs;
    this.jobOfferWorkshops = jobOfferWorkshops;
    this.jobBio = jobBio;
    this.private = privateUserInfo;
  }
}
