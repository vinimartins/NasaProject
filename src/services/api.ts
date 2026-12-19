import axios from "axios";
import { Approach, dayKey } from "../domain/asteroids";

const apiKey = process.env.REACT_APP_NASA_API_KEY || "DEMO_KEY";

interface FeedNeo {
  id: string;
  name: string;
  nasa_jpl_url: string;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter: {
    kilometers: {
      estimated_diameter_min: number;
      estimated_diameter_max: number;
    };
  };
  close_approach_data: {
    epoch_date_close_approach: number;
    miss_distance: { kilometers: string };
    relative_velocity: { kilometers_per_hour: string };
  }[];
}

export interface OrbitalDetail {
  orbitClass?: string;
  periodDays?: string;
  perihelionAu?: string;
  aphelionAu?: string;
  observations?: number;
}

function datePlus(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

export async function fetchApproaches(): Promise<Approach[]> {
  const { data } = await axios.get<{
    near_earth_objects: Record<string, FeedNeo[]>;
  }>("https://api.nasa.gov/neo/rest/v1/feed", {
    params: { start_date: datePlus(0), end_date: datePlus(7), api_key: apiKey },
  });
  return Object.values(data.near_earth_objects)
    .flatMap((neos) =>
      neos.flatMap((neo) =>
        neo.close_approach_data.map((approach) => ({
          id: `${neo.id}-${approach.epoch_date_close_approach}`,
          name: neo.name,
          hazardous: neo.is_potentially_hazardous_asteroid,
          diameterMinKm: neo.estimated_diameter.kilometers.estimated_diameter_min,
          diameterMaxKm: neo.estimated_diameter.kilometers.estimated_diameter_max,
          approachAt: new Date(approach.epoch_date_close_approach),
          distanceKm: Number(approach.miss_distance.kilometers),
          velocityKmh: Number(approach.relative_velocity.kilometers_per_hour),
          jplUrl: neo.nasa_jpl_url,
        }))
      )
    )
    .sort((a, b) => a.approachAt.getTime() - b.approachAt.getTime());
}

export async function fetchOrbitalDetail(approachId: string): Promise<OrbitalDetail> {
  const neoId = approachId.split("-")[0];
  const { data } = await axios.get(`https://api.nasa.gov/neo/rest/v1/neo/${neoId}`, {
    params: { api_key: apiKey },
  });
  const orbit = data.orbital_data || {};
  return {
    orbitClass: orbit.orbit_class?.orbit_class_type,
    periodDays: orbit.orbital_period,
    perihelionAu: orbit.perihelion_distance,
    aphelionAu: orbit.aphelion_distance,
    observations: orbit.observations_used,
  };
}
