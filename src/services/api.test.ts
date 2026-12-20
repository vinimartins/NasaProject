import { backoffMsFor, fetchApproaches, fetchOrbitalDetail } from "./api";
import { dayKey } from "../domain/asteroids";

const mockedGet = jest.fn();
global.fetch = mockedGet as any;
const okJson = (data:any)=>({ok:true,status:200,headers:{get:()=>null},json:async()=>data});

const feed = {
  near_earth_objects: {
    "2026-12-21": [
      {
        id: "123",
        name: "(Teste)",
        nasa_jpl_url: "https://example.test",
        is_potentially_hazardous_asteroid: false,
        estimated_diameter: { kilometers: { estimated_diameter_min: 0.01, estimated_diameter_max: 0.02 } },
        close_approach_data: [
          {
            epoch_date_close_approach: Date.now() + 86400000,
            miss_distance: { kilometers: "384400" },
            relative_velocity: { kilometers_per_hour: "36000" },
          },
        ],
      },
    ],
  },
};

function seedFeedCache(ageMs: number) {
  localStorage.setItem(
    "near-earth-asteroids:feed-cache:v2",
    JSON.stringify({ at: Date.now() - ageMs, startDate: dayKey(new Date()), data: feed })
  );
}

beforeEach(() => {
  localStorage.clear();
  mockedGet.mockReset();
});

test("cache fresco: zero requisição à NASA", async () => {
  seedFeedCache(3600000);
  const items = await fetchApproaches();
  expect(items).toHaveLength(1);
  expect(mockedGet).not.toHaveBeenCalled();
});

test("cache velho: entrega na hora e atualiza em segundo plano (1 requisição)", async () => {
  seedFeedCache(13 * 3600000);
  mockedGet.mockResolvedValue(okJson(feed));
  const onUpdate = jest.fn();
  const items = await fetchApproaches(onUpdate);
  expect(items).toHaveLength(1);
  await new Promise((r) => setTimeout(r, 0));
  expect(mockedGet).toHaveBeenCalledTimes(1);
  expect(onUpdate).toHaveBeenCalled();
});

test("sem cache: chamadas simultâneas deduplicam numa requisição só", async () => {
  mockedGet.mockResolvedValue(okJson(feed));
  const [a, b] = await Promise.all([fetchApproaches(), fetchApproaches()]);
  expect(a).toHaveLength(1);
  expect(b).toHaveLength(1);
  expect(mockedGet).toHaveBeenCalledTimes(1);
});

test("429 grava backoff e a próxima visita nem tenta", async () => {
  mockedGet.mockResolvedValue({ok:false,status:429,headers:{get:()=>null},json:async()=>({})});
  await expect(fetchApproaches()).rejects.toThrow(/429/);
  mockedGet.mockClear();
  await expect(fetchApproaches()).rejects.toThrow(/429/);
  expect(mockedGet).not.toHaveBeenCalled();
});

test("backoff dobra a cada 429 e respeita Retry-After", () => {
  expect(backoffMsFor(1)).toBeGreaterThanOrEqual(30 * 60000);
  expect(backoffMsFor(2)).toBeGreaterThanOrEqual(60 * 60000);
  expect(backoffMsFor(9)).toBeLessThanOrEqual(2 * 3600000 + 60000);
  expect(backoffMsFor(1, 900)).toBe(900000);
});

test("orbital: cache persistente e destaque editorial não chama a NASA", async () => {
  mockedGet.mockResolvedValue(okJson({ orbital_data: { orbital_period: "365", observations_used: 10 } }));
  const first = await fetchOrbitalDetail("123-999");
  const second = await fetchOrbitalDetail("123-888");
  expect(first.periodDays).toBe("365");
  expect(second.periodDays).toBe("365");
  expect(mockedGet).toHaveBeenCalledTimes(1);
  await expect(fetchOrbitalDetail("featured-2026-yv")).resolves.toEqual({});
  expect(mockedGet).toHaveBeenCalledTimes(1);
});

test("cache corrompido não quebra: descarta e busca na NASA", async () => {
  localStorage.setItem("near-earth-asteroids:feed-cache:v2", JSON.stringify({ at: "x", data: { near_earth_objects: null } }));
  mockedGet.mockResolvedValue(okJson(feed));
  await expect(fetchApproaches()).resolves.toHaveLength(1);
  expect(mockedGet).toHaveBeenCalledTimes(1);
});

test("feed com itens incompletos ignora os inválidos sem quebrar", async () => {
  const broken = { near_earth_objects: { "2026-12-21": [
    { id: "9", name: "Sem diâmetro" },
    null,
    feed.near_earth_objects["2026-12-21"][0],
  ] } };
  mockedGet.mockResolvedValue(okJson(broken));
  await expect(fetchApproaches()).resolves.toHaveLength(1);
});

test("Retry-After absurdo é limitado a 2h", () => {
  expect(backoffMsFor(1, 999999)).toBe(2 * 3600000);
});
