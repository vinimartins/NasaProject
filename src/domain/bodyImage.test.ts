import {
  CURATED_PLANET_IMAGES,
  imagedAsteroidName,
  nasaImageByIdUrl,
  nasaImageSearchUrl,
  pickCuratedImage,
  pickNasaImage,
  pickRenditions,
  uniqueCredit,
} from "./bodyImage";

const item = (title: string, extra: object = {}, links?: object[]) => ({
  data: [{ title, center: "JPL", nasa_id: "PIA00001", ...extra }],
  links: links ?? [
    { href: "https://images-assets.nasa.gov/image/x/x~thumb.jpg", width: 320 },
    { href: "https://images-assets.nasa.gov/image/x/x~medium.jpg", width: 1280 },
    { href: "https://images-assets.nasa.gov/image/x/x~orig.jpg", width: 4000 },
  ],
});

describe("imagem realista do corpo (curadoria NASA)", () => {
  it("todos os planetas têm ID curado e missão recente", () => {
    const names = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
    for (const name of names) {
      expect(CURATED_PLANET_IMAGES[name].nasaId).toMatch(/^[A-Z0-9-]+$/);
      expect(CURATED_PLANET_IMAGES[name].mission.length).toBeGreaterThan(2);
    }
    expect(CURATED_PLANET_IMAGES.Neptune.nasaId).toBe("PIA01492");
    expect(CURATED_PLANET_IMAGES.Neptune.notePt).toContain("Voyager 2, 1989");
    expect(CURATED_PLANET_IMAGES.Earth.requiredTerms).toContain("dscovr");
    expect(nasaImageByIdUrl("PIA01492")).toContain("nasa_id=PIA01492");
    expect(nasaImageSearchUrl("Earth", "planet")).toContain("DSCOVR");
  });

  it("maior resolução razoável com srcset, sem thumbnail como principal", () => {
    const img = pickNasaImage({ collection: { items: [item("Jupiter from Juno")] } }, "Jupiter");
    expect(img?.src).toContain("~medium.jpg"); // 1280 <= 1920, orig 4000 fica no srcset
    expect(img?.srcSet).toContain("4000w");
    expect(img?.src).not.toContain("thumb");
    expect(pickRenditions([{ href: "https://x/y~orig.jpg" }, { href: "https://x/y~thumb.jpg" }])?.src).toContain("orig");
  });

  it("rejeita ilustração Kepler, comparação, colagem e © de terceiros", () => {
    const payload = {
      collection: {
        items: [
          item("Earth Kepler artist illustration"),
          item("Earth comparison with exoplanet"),
          item("Earth collage of views"),
          item("Earth", { description: "© Some Observatory" }),
          item("Earth DSCOVR EPIC full disk", { description: "DSCOVR EPIC" }),
        ],
      },
    };
    expect(pickNasaImage(payload, "Earth", ["dscovr", "epic"])?.title).toContain("DSCOVR");
    expect(pickNasaImage({ collection: { items: [item("Saturn rings")] } }, "Jupiter")).toBeNull();
    expect(pickNasaImage(null, "Jupiter")).toBeNull();
  });

  it("crédito único, sem duplicar NASA/centro", () => {
    expect(uniqueCredit(["NASA", "JPL", "NASA/JPL-Caltech", "JPL"])).toBe("NASA / JPL / JPL-Caltech");
    const img = pickCuratedImage(
      { collection: { items: [item("Neptune Full Disk View", { nasa_id: "PIA01492", secondary_creator: "NASA/JPL" })] } },
      "PIA01492"
    );
    expect(img?.credit).toBe("NASA / JPL");
    expect(img?.sourceUrl).toContain("PIA01492");
  });

  it("só asteroide visitado/fotografado tem foto; comum é ilustrativo", () => {
    expect(imagedAsteroidName("101955 Bennu (1999 RQ36)")).toBe("Bennu");
    expect(imagedAsteroidName("(2018 YA3)")).toBeNull();
  });
});
