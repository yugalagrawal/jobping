export interface Job {
  id: string; // globally unique, e.g. "gh-gitlab-123"
  source: string; // source id from lib/sources
  company: string;
  title: string;
  location: string;
  url: string;
  remote: boolean;
  postedAt?: string; // ISO
  tags?: string[]; // technologies the ad mentions
  text?: string; // lowercased start of the ad text, kept in memory only so a required tech can be found in the description
  minYears?: number | null; // years of experience the ad asks for: number, null = none stated, undefined = not checked yet
}
