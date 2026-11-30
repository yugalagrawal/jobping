export interface Opt { label: string; group: string }

/** Places people can pick. "India" and "Global" are special: all of India, or anywhere in the world. */
export const CITY_OPTIONS: Opt[] = [
  { label: "India", group: "All of India" },
  { label: "Global", group: "Anywhere in the world" },
  ...["Bangalore", "Mumbai", "Delhi NCR", "Hyderabad", "Pune", "Chennai", "Kolkata", "Ahmedabad", "Gurgaon", "Noida", "Jaipur", "Kochi", "Indore", "Chandigarh", "Lucknow", "Coimbatore", "Nagpur", "Vadodara", "Surat", "Bhubaneswar", "Thiruvananthapuram", "Mysore", "Visakhapatnam", "Bhopal", "Patna", "Ranchi", "Guwahati", "Dehradun", "Goa", "Mangalore"].map((label) => ({ label, group: "India" })),
  ...["Dubai", "Abu Dhabi", "Singapore", "London", "Berlin", "Amsterdam", "Dublin", "Paris", "Zurich", "Stockholm", "New York", "San Francisco", "Seattle", "Austin", "Toronto", "Vancouver", "Sydney", "Melbourne", "Tokyo", "Hong Kong", "Kuala Lumpur", "Riyadh", "Doha"].map((label) => ({ label, group: "Abroad" })),
];

export const CITY_HINT: Record<string, string> = { India: "Any city in India", Global: "Any place, any country" };
