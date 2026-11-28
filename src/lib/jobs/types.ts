export interface Job {
  id: string; // globally unique, e.g. "gh-gitlab-123"
  source: string; // source id from lib/sources
  company: string;
  title: string;
  location: string;
  url: string;
  remote: boolean;
  postedAt?: string; // ISO
}
