import Event from "../models/Event.js";
import BandDirectory from "../models/BandDirectory.js";
import BandApplication from "../models/BandApplication.js";

// Get dashboard overview data
export const getDashboardOverview = async () => {
  const now = new Date();

  // Current date in Indian timezone (YYYY-MM-DD)
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  // Upcoming published gigs
  const upcomingGigsFilter = {
    type: "gig",
    status: "published",
    $or: [
      {
        startDateTime: { $gt: now },
      },
      {
        startDateTime: null,
        eventDate: { $gte: today },
      },
    ],
  };

  // Upcoming published tours
  const upcomingToursFilter = {
    type: "tour",
    status: "published",
    stops: {
      $elemMatch: {
        date: { $gte: today },
      },
    },
  };

  const [
    totalEvents,
    upcomingGigCount,
    upcomingTourCount,
    upcomingGigs,
    upcomingTours,
    bandsInDirectory,
    pendingApplications,
    recentApplications,
  ] = await Promise.all([
    // Count all events regardless of status
    Event.countDocuments(),

    // Count upcoming gigs
    Event.countDocuments(upcomingGigsFilter),

    // Count upcoming tours
    Event.countDocuments(upcomingToursFilter),

    // Fetch upcoming gigs
    Event.find(upcomingGigsFilter)
      .select("title slug type poster eventDate startDateTime timezone venue isFeatured")
      .lean(),

    // Fetch upcoming tours
    Event.find(upcomingToursFilter)
      .select("title slug type poster stops timezone isFeatured")
      .lean(),

    // Count all bands in the directory
    BandDirectory.countDocuments(),

    // Count new and reviewing applications
    BandApplication.countDocuments({
      status: { $in: ["new", "reviewing"] },
    }),

    // Fetch the five most recent applications
    BandApplication.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("bandName applicationType city country genres status createdAt")
      .lean(),
  ]);

  // Keep only future stops in each upcoming tour
const formattedTours = upcomingTours.map((tour) => ({
  ...tour,
  stops: tour.stops
    .filter((stop) => stop.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date)),
}));

  // Combine gigs and tours into one chronological list
  const upcomingEvents = [
    ...upcomingGigs.map((gig) => ({
      ...gig,
      upcomingDate: gig.startDateTime
        ? gig.startDateTime
        : new Date(`${gig.eventDate}T00:00:00+05:30`),
    })),
    ...formattedTours.map((tour) => ({
      ...tour,
      upcomingDate: new Date(`${tour.stops[0].date}T00:00:00+05:30`),
    })),
  ]
    .sort((a, b) => new Date(a.upcomingDate).getTime() - new Date(b.upcomingDate).getTime())
    .slice(0, 10);

  return {
    stats: {
      totalEvents,
      upcomingEvents: upcomingGigCount + upcomingTourCount,
      bandsInDirectory,
      pendingApplications,
    },
    upcomingEvents,
    recentApplications,
  };
};
