import ExploreBtn from "@/components/ExploreBtn";
import EventCard from "@/components/EventCard";
import { events } from "@/lib/constants";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

const Home = async () => {
  const response = await fetch(`${BASE_URL}/api/events`);
  const event = await response.json();

  return (
    <section>
      <h1 className="text-center">
        The Hub for every Dev <br /> Event You Can't Miss
      </h1>
      <p className="text-center mt-10 font-medium text-[18px]">
        {" "}
        Hackathons, Meetups, and conferences, All in one Place
      </p>

      <ExploreBtn />

      <div className={"mt-20 space-y-20"}>
        <h3>Featured Events</h3>

        <ul className={"events"}>
          {events.map((event) => (
            <li key={event.title}>
              <EventCard {...event} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
export default Home;
